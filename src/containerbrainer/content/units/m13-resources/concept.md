## Tell Kubernetes what each container needs

When a Pod is created, a part of Kubernetes called the **scheduler** picks a node for it.
Every node has a limited amount of CPU and memory, so the scheduler needs to know how much each Pod will take.
Kubernetes also needs a way to stop one container starving the others.
Each container can therefore state two amounts:

```yaml
resources:
  requests:
    cpu: 50m
    memory: 64Mi
  limits:
    cpu: 300m
    memory: 192Mi
```

- A **request** is what the node sets aside for the container. The scheduler only places a Pod on a node with enough room left for all its requests.
- A **limit** is the most it may use. Going over the CPU limit slows the container down, which is called **throttling**. Going over the memory limit gets it killed, with the reason `OOMKilled` (out of memory).

Requests are about *reservation*, not actual use.
A container that does nothing but requests 99 CPUs can never be placed on a smaller node.

```figure
requests-limits
```

The units look odd at first:

| Written | Means |
| --- | --- |
| `1` or `1000m` CPU | one whole CPU core |
| `250m` CPU | a quarter of a core; `m` means thousandths |
| `64Mi` memory | 64 mebibytes (64 × 1024 × 1024 bytes) |
| `64M` memory | 64 megabytes (64 × 1000 × 1000 bytes), which is slightly less |

## See why the Pods are waiting

Both API Pods in this lab are `Pending`: they exist, but no node has been chosen for them.

```sh
kubectl get pods
kubectl describe pods -l app=dispatch,track=stable --show-events
kubectl describe node
```

At the end of `describe pods`, a `FailedScheduling` event gives the reason: `Insufficient cpu`.
In `describe node`, compare two sections with the Pods’ request:

- **Allocatable** is the total that Pods may reserve on this node.
- **Allocated resources** is how much is already reserved.

Fix the numbers in `platform.yaml`, then apply just that file:

```sh
python render.py platform.yaml | kubectl apply -f -
kubectl rollout status deployment/dispatch --timeout=120s
```

## Quality of service

From its requests and limits, Kubernetes puts each Pod in a **quality of service (QoS) class**:

- **Guaranteed**: every container has limits, and requests equal to them, for both CPU and memory.
- **Burstable**: at least one request or limit is set, but not in the Guaranteed way.
- **BestEffort**: no requests or limits at all.

The class matters when a node runs short of memory.
Kubernetes then **evicts** Pods, which means it stops them to protect the node.
Pods using more than they requested go first, so BestEffort Pods are the most exposed and Guaranteed Pods the least.
Dispatch’s API is Burstable, because its requests are lower than its limits.

```figure
qos-classes
```

## Rules for a whole namespace

An administrator can also set rules that Kubernetes applies as each Pod is created.
This checking step is called **admission**.

- A **LimitRange** gives default requests and limits to containers that do not set their own. It can also set minimums and maximums.
- A **ResourceQuota** caps the total that everything in a namespace may request. It can cap the number of objects too.

These are the two you’ll add:

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: dispatch-defaults
  namespace: dispatch
spec:
  limits:
  - type: Container
    defaultRequest: {cpu: 50m, memory: 64Mi}
    default: {cpu: 500m, memory: 256Mi}
---
apiVersion: v1
kind: ResourceQuota
metadata:
  name: dispatch-budget
  namespace: dispatch
spec:
  hard:
    requests.cpu: '2'
    requests.memory: 2Gi
    limits.cpu: '6'
    limits.memory: 6Gi
    pods: '24'
```

In the LimitRange, `defaultRequest` fills in a missing request, and `default` fills in a missing limit.
In the quota, `hard` lists the totals that the namespace may not go over.

`capacity.yaml` already holds a **PodDisruptionBudget**, which a later lesson in this module explains.
Leave it there, and put a line containing only `---` between each pair of objects.
Then apply the file and look at the result:

```sh
kubectl apply -f capacity.yaml
kubectl describe quota dispatch-budget
kubectl get pods -o custom-columns=NAME:.metadata.name,QOS:.status.qosClass
```

`describe quota` lists each total twice: what is used now, and the hard cap.

Order matters: fix the oversized Pods *before* adding the quota.
Otherwise their huge old requests count against it, and it blocks their replacements.

A Pod that would break the quota is refused when something tries to create it, so it never exists.
That is a different failure from a Pod that exists but cannot be scheduled.

The values here are a small practice budget.
Real values come from measuring the application under realistic load.

## If something goes wrong

- **The new API Pods are still Pending**: read their events again. `Insufficient cpu` means a `99` is left in `platform.yaml`; change both the request and the limit.
- **The rollout stops after you added the quota**: a Pod may be refused. Run `kubectl get events --field-selector reason=FailedCreate` and look for `exceeded quota`. If the old Pods still use up the budget, run `kubectl delete quota dispatch-budget`. Then fix the Pods, and apply `capacity.yaml` again once they are available.
- **`kubectl apply` succeeds, but the quota or LimitRange is missing**: a `---` line is probably missing. kubectl then reads two objects as one and silently keeps only the last. The output should name three objects.
- **`describe pods` shows no events**: add `--show-events`.
