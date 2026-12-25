## Taking a node out for maintenance

Before you update, reboot, or replace a node, you move its workloads elsewhere.
In module 13 a script drained a node for you.
Here you do it yourself, on a node that refuses to drain at first.

Four separate things happen, and it helps to know which one is stuck:

1. **Cordon**: the node is marked unschedulable, so no new Pods land on it. Running Pods stay.
2. **Evict**: each Pod on the node is asked to leave, through the API. **Draining** a node means cordoning it, then evicting its Pods.
3. **Replace**: the controller that owns each evicted Pod, such as its Deployment, creates a new one.
4. **Schedule**: the scheduler finds another node that has room and that the new Pod may run on.

A **PodDisruptionBudget (PDB)** can refuse an eviction that would leave too few Pods running.
It protects the application, but it cannot create spare room, or move storage that belongs to one node.

```figure
cordon-drain
```

## The commands

Replace `NODE` with a name from `kubectl get nodes`:

```sh
kubectl cordon NODE
kubectl drain NODE --ignore-daemonsets --delete-emptydir-data --timeout=180s
kubectl uncordon NODE
```

- `drain` cordons the node itself, so you need `cordon` alone only when running Pods should stay.
- `--ignore-daemonsets` leaves DaemonSet Pods where they are. Calico and other node helpers belong on every node, and would come straight back.
- `--delete-emptydir-data` allows evicting Pods that have an `emptyDir` volume, whose contents are then lost. Check that the data is disposable first.
- `--timeout` stops the command from waiting forever.
- `uncordon` lets the node receive new Pods again. Pods that moved away do not move back.

## This lab

There is one control-plane node and two workers.
Dispatch’s API has two copies, one on each worker.
PostgreSQL and its volume stay on the worker named in `$BRAINER_WORKER`.

You will drain the other worker.
Its node name is `lima-$BRAINER_NODE_PREFIX-worker2`: your lab terminal fills in the variable, and `lima-` starts every node’s name.

A PDB called `dispatch-maintenance` currently requires both API copies to stay available.
It therefore allows no eviction at all, and a drain would wait until its timeout.

## Worked example: look before you evict

```sh
kubectl get nodes
kubectl get pods -o wide
kubectl get pdb dispatch-maintenance
kubectl get pods -A --field-selector="spec.nodeName=lima-$BRAINER_NODE_PREFIX-worker2"
```

- `ALLOWED DISRUPTIONS` in the PDB’s output is the number of Pods that may be evicted right now. Here it is `0`.
- `--field-selector` filters by a field of the object instead of a label. Here it lists only the Pods on that node, in every namespace.

For each Pod on the node, ask who will replace it, and whether it has data that exists only there.
You should find an API Pod and two node helpers in `kube-system`, `calico-node` and `kube-proxy`.
Redis or a background worker may be there too, because the scheduler could place them on either worker.
Each of Dispatch’s Pods belongs to a Deployment, which will replace it.
The API keeps only temporary files in an `emptyDir`.
Redis keeps its queue in one, so evicting it loses any jobs still waiting; here there are none.

## Change the budget, then drain

With two ready copies, requiring only one lets one be evicted at a time.
Set `spec.minAvailable` to `1`:

```sh
kubectl patch pdb dispatch-maintenance --type=merge -p '{"spec":{"minAvailable":1}}'
kubectl get pdb dispatch-maintenance
```

`kubectl patch` changes only the fields you give it, written as JSON.
`kubectl edit pdb dispatch-maintenance` does the same job in an editor.
`ALLOWED DISRUPTIONS` should become `1`, and then you can drain the node.

Never add `--disable-eviction` to get past a refusal: it deletes Pods directly and ignores the budget.

The replacement Pod can start on the remaining worker because the API only *prefers* to keep its copies on separate nodes.
If that rule were *required*, the new Pod would stay `Pending`, with no other worker to go to.

## What “done” looks like

The drained worker shows `Ready,SchedulingDisabled` in `kubectl get nodes`.
Leave it that way so **Check work** can see it.
Only DaemonSet Pods should remain on it, and two API copies should be available elsewhere.

In real maintenance you would now do the work, then run `kubectl uncordon`.
Deleting the Node object, or rebuilding the cluster, is not the same as draining a node.

## If something goes wrong

- **`Cannot evict pod as it would violate the pod's disruption budget`**: the budget allows no eviction yet. `drain` tries again every five seconds until its timeout. Change the budget first.
- **`global timeout reached`**: the drain gave up, but the node stays cordoned and any Pods already moved stay moved. Fix the cause, then run the same command again.
- **`cannot delete DaemonSet-managed Pods` or `cannot delete Pods with local storage`**: an option is missing. The message names the one to add.
- **`nodes "worker2" not found`**: use the whole node name, `"lima-$BRAINER_NODE_PREFIX-worker2"`.
- **A replacement Pod stays `Pending`**: run `kubectl describe pod POD_NAME`, with its real name. The events say why no node could take it.
