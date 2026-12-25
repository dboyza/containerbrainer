## When the node is full

Requests reserve room on a node, as you saw earlier in this module.
Once all of a node's room is reserved, a new Pod has nowhere to go.
It stays **Pending**, and its Events say why, for example `Insufficient cpu`.

Sometimes that is the right outcome: the Pod waits until something finishes.
But not all work is equally urgent.
If an overnight report has filled the node, the Dispatch API, which users are waiting on, should not be the one left waiting.

## Priority and preemption

A **PriorityClass** is a named number.
Pods choose one with `priorityClassName`, and Kubernetes copies its value into the Pod's `spec.priority` when the Pod is created.
Higher numbers mean more important, and a Pod with no class has priority 0.
A PriorityClass belongs to the whole cluster, not to one namespace.
This is the one the lab's batch work already uses:

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: batch-low
value: 1000
globalDefault: false
description: Work that can be displaced when something more important needs room.
```

Priority affects scheduling in two ways.
Pending Pods are considered in priority order, so important Pods are placed first.
If a high-priority Pod still cannot fit anywhere, the scheduler can **preempt**.
That means it removes enough lower-priority Pods from one node to make room.
Then it places the important Pod there.

Step through the figure to follow one preemption.

```figure
priority-preemption
```

The preempted Pods are not lost.
Their Deployment still wants them, so it creates replacements, which wait as Pending until room returns.
Nothing was scaled down; the cluster simply decided which work waits.

Two settings deserve care:

- `globalDefault: true` gives the class to every new Pod that does not name one, which quietly raises the priority of everything.
- `preemptionPolicy: Never` puts waiting Pods ahead of less important ones, but never removes running Pods for them.

Use high priorities sparingly: if everything is important, nothing is.
Kubernetes has two classes for its own components, `system-cluster-critical` and `system-node-critical`; leave those to the system.

## This lab's node

Computers differ in how much CPU and memory they have.
To make this lab behave the same on all of them, its node offers exactly four **slots**, counted under the name `brainer.io/slots`.
This is an **extended resource**, a real Kubernetes feature for counting anything else a node has, such as graphics cards.
Each batch Pod and each API Pod requests one slot.
Real clusters run out of CPU or memory, and priority works the same way there.

## See the shortage

Prepare the lab, then look at what is running and what is waiting:

```sh
kubectl get pods -o custom-columns=NAME:.metadata.name,PRIORITY:.spec.priority,STATUS:.status.phase
kubectl describe node | grep -A2 brainer.io/slots
```

Three `report-batch` Pods hold three slots with priority 1000, one API Pod holds the fourth, and the second API Pod is Pending.
Run `kubectl describe pod` on the Pending API Pod and read the last Events line, which reports `Insufficient brainer.io/slots`.
The API Pods have no priority of their own, so they cannot preempt anything.

## Fix it

1. Create `priority.yaml` with a PriorityClass for the API: a value higher than 1000 and `globalDefault: false`.
2. In `platform.yaml`, add `priorityClassName` with that class's name to the `dispatch` Deployment. It belongs in the Pod template's `spec`, at the same indentation as `containers`.
3. Run `sh run.sh`; it applies `priority.yaml` when the file exists.

You can write the class yourself, using `batch-low` above as a pattern.
Or generate it, replacing the words in capitals with your own values:

```sh
kubectl create priorityclass NAME --value=NUMBER --description="WHAT IT IS FOR" --dry-run=client -o yaml
```

Watch it happen with `kubectl get pods -w`, then press Control-C.
You should see one `report-batch` Pod terminate, a new API Pod start in its place, and a replacement batch Pod appear as Pending.
To list each Pod that was preempted, ask for that kind of event:

```sh
kubectl get events --field-selector reason=Preempted
```

You should see a `report-batch` Pod in the list.
An old API Pod may be there too: it still had priority 0, so a new API Pod could take its place.

Do not scale or delete `report-batch`, and do not lower the API's slot request.
Those would free room, but they would not show priority doing its job.

## If something goes wrong

- **The API Pod is still Pending**: check its `spec.priority` with the custom columns above. `0` means the Pod was created without the class. Check that `priorityClassName` is in the Pod template's `spec`, and run `sh run.sh` again.
- **No new API Pod appears**: run `kubectl get events --field-selector reason=FailedCreate`. `no PriorityClass with name … was found` means the names in your two files differ, or `priority.yaml` was not applied.
- **`value: Forbidden: may not be changed in an update`**: a PriorityClass keeps its first value. Delete yours with `kubectl delete priorityclass NAME`, and run `kubectl apply -f priority.yaml`. Then run `kubectl rollout restart deployment/dispatch`, because only new Pods get the new value.
- **`error: timed out waiting for the condition` when you run `sh run.sh` again**: the script waits for all three batch Pods, but one has already made way. Apply your files directly with `kubectl apply -f priority.yaml` and `python render.py platform.yaml | kubectl apply -f -`.
