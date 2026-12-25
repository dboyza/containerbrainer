## Deciding which nodes a Pod may run on

By default, the scheduler can put a Pod on any node with enough room.
Often you want more control: set machines aside for one application, keep other work off them, and spread the copies out.
Kubernetes has a separate tool for each of these, and each does only its own job:

| Question | Tool | Where you set it |
| --- | --- | --- |
| Which nodes does this Pod need? | node affinity | on the Pod |
| Which Pods does this node accept? | taint and toleration | taint on the node, toleration on the Pod |
| How are the copies shared out? | topology spread constraint | on the Pod |

## Meet the nodes

This lab’s cluster has three nodes: one **control-plane** node, which runs Kubernetes’ own components, and two **workers** for applications.

```sh
kubectl get nodes -L brainer.pool
kubectl get nodes -o custom-columns=NAME:.metadata.name,TAINTS:.spec.taints
```

The first command shows that both workers carry the label `brainer.pool=apps`.
The second shows each node’s taints, which you’ll meet below.
The lab has set all of these up, so you change only the Pods.

## Node affinity: which nodes a Pod needs

Nodes have labels, just like Pods, and a Pod can ask for a node by label.
An administrator adds one with `kubectl label node NODE_NAME key=value`.

The short way to ask is `nodeSelector`, in the Pod’s `spec`:

```yaml
nodeSelector:
  brainer.pool: apps
```

**Node affinity** says the same thing with more options:

```yaml
affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
      - matchExpressions:
        - key: brainer.pool
          operator: In
          values: [apps]
```

Read the innermost part first: the node’s `brainer.pool` label must be *in* the list `[apps]`.
Other operators include `NotIn` and `Exists`.

The long name has two halves:

- `requiredDuringScheduling` makes this a hard rule. If no node matches, the Pod stays Pending. The other form, `preferredDuringScheduling`, is only a preference.
- `IgnoredDuringExecution` means the rule is not checked again later. Changing a node’s labels does not move Pods already running there.

## Taints and tolerations: which Pods a node accepts

Affinity says nothing about *other* applications, which could still fill your nodes.
A **taint** is a mark on a node that keeps Pods away:

```sh
kubectl taint nodes NODE_NAME brainer.pool=apps:NoSchedule
```

It has a key, a value, and an **effect** after the colon:

- `NoSchedule` places no new Pods here.
- `PreferNoSchedule` places new Pods here only if there is nowhere better.
- `NoExecute` places no new Pods, and evicts the ones already running.

Repeating the command with a `-` at the very end removes the taint.
The workers in this lab already have theirs, so do not run it here.

A **toleration** lets a Pod ignore one matching taint:

```yaml
tolerations:
- key: brainer.pool
  operator: Equal
  value: apps
  effect: NoSchedule
```

Its key, value, and effect must all match the taint.

Here is the part people get wrong: a toleration only *allows* a Pod onto a tainted node.
It does not *send* it there.
To set nodes aside for an application you need both: a taint to keep others off, and affinity to bring the application on.

```figure
taints-affinity
```

## Topology spread: how copies are shared out

Affinity and tolerations would still allow both API Pods to land on the same worker.
If that worker failed, Dispatch would be down.
A **topology spread constraint** keeps the copies apart:

```yaml
topologySpreadConstraints:
- maxSkew: 1
  topologyKey: kubernetes.io/hostname
  whenUnsatisfiable: DoNotSchedule
  labelSelector:
    matchLabels: {app: dispatch, track: stable}
  matchLabelKeys: [pod-template-hash]
```

- `topologyKey` names the node label that forms the groups. Every node has its own `kubernetes.io/hostname`, so each node is one group.
- `labelSelector` says which Pods to count in each group.
- `maxSkew: 1` allows a difference of at most one Pod between the fullest group and the emptiest.
- `DoNotSchedule` leaves a Pod Pending rather than break the rule. `ScheduleAnyway` would make it a preference.
- `matchLabelKeys` counts each rollout separately, so old Pods on their way out do not affect where new ones go.

With two workers and two Pods, the only balanced answer is one on each.

```figure
topology-spread
```

The rule acts only when a Pod is placed.
Kubernetes does not move running Pods later to rebalance them.

## Read the scheduler’s reasons

The API’s affinity and toleration are both wrong, and its spread rule is already correct.

```sh
kubectl get pods -l app=dispatch,track=stable -o wide
kubectl describe pods -l app=dispatch,track=stable --show-events
```

A Pending Pod’s `FailedScheduling` event counts the nodes and says why each was ruled out.
Each node appears under the first rule it failed, so fixing one problem can reveal the next.

The control-plane node is counted too.
It has a taint of its own, `node-role.kubernetes.io/control-plane:NoSchedule`, which keeps ordinary applications off it.
The database is an exception in this lab.
It runs there so that taking a worker out of service in this module’s mission does not cut it off from its storage.

After fixing `platform.yaml`, apply it and look at the NODE column:

```sh
python render.py platform.yaml | kubectl apply -f -
kubectl rollout status deployment/dispatch --timeout=120s
kubectl get pods -l app=dispatch,track=stable -o wide
```

You should see one API Pod on each worker.
All three nodes are containers on one computer, so this practices the rules without protecting you from a real hardware failure.

These rules decide *where* a Pod may go; a later lesson in this module, on priority, covers *which* Pod wins when there is no room.

## If something goes wrong

- **`3 node(s) had untolerated taint(s)`**: no node accepts the Pod. The toleration’s key, value, and effect must match the workers’ taint exactly.
- **`2 node(s) didn't match Pod's node affinity/selector`**: the toleration works, but the affinity asks for a label value the workers do not have. Compare it with the BRAINER.POOL column.
- **`1 node(s) had untolerated taint(s)`, beside another reason**: that one is the control-plane node, so it is not the problem.
- **The message does not change after your fix**: you may be reading an older Pod’s events. Run `kubectl get pods -l app=dispatch,track=stable`, and describe the Pod with the lowest AGE by name.
