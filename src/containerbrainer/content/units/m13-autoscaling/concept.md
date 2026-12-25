## Let Kubernetes add copies when they are busy

When Dispatch gets busy, more API copies can share the work.
A **HorizontalPodAutoscaler (HPA)** adds and removes them for you.
Every few seconds it measures the Pods, compares the result with a target, and changes the Deployment’s replica count if needed.
“Horizontal” means more copies, rather than bigger ones.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: dispatch
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: dispatch
  minReplicas: 2
  maxReplicas: 4
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 50
```

- `scaleTargetRef` names what to scale.
- `minReplicas` and `maxReplicas` are the fewest and most copies it may choose.
- `averageUtilization: 50` is the target: average CPU use of 50 percent.

## 50 percent of what?

CPU utilization is a percentage of the container’s CPU **request**, not of the node.
Dispatch requests 50m, so a 50% target means an average of 25m of real use per Pod.
If two Pods average 100m each, that is 200% of the request, four times the target.
The HPA would like four times as many Pods, which is eight, but stops at its maximum of four.

Without a CPU request there is nothing to take a percentage of, so this kind of HPA cannot work.

```figure
hpa-math
```

The measurements come from the **Metrics Server**, an add-on that this lab has installed for you.
`kubectl top` shows the same numbers:

```sh
kubectl top nodes
kubectl top pods
```

If `kubectl top` fails, the HPA cannot measure anything either.

## Find out why it is not scaling

This lab runs a load generator that sends real requests to Dispatch’s `/work` address, which uses CPU on purpose.
Yet the API stays at two copies.

```sh
kubectl get hpa dispatch
kubectl describe hpa dispatch
```

`describe hpa` shows what the HPA is trying to scale, its measurements, and its conditions.
These three matter most:

- **AbleToScale**: it can find the target and change its replica count.
- **ScalingActive**: it is getting measurements and calculating with them.
- **ScalingLimited**: it wants more or fewer copies than its limits allow. Under heavy load this is expected, not a fault.

Here only `AbleToScale` appears, and it is `False`.
Read its message to see which Deployment the HPA cannot find.

Fix `autoscale.yaml`, apply it, and wait for the result:

```sh
kubectl apply -f autoscale.yaml
python wait-scale.py
kubectl get hpa dispatch
```

`wait-scale.py` waits up to five minutes for four available copies, each with a fresh measurement.
Scaling takes time, because the HPA needs new measurements before each decision.
It also waits before removing copies, so the count does not bounce up and down.

The last command should show something like this:

```text
NAME       REFERENCE             TARGETS         MINPODS   MAXPODS   REPLICAS   AGE
dispatch   Deployment/dispatch   cpu: 517%/50%   2         4         4          64s
```

In the TARGETS column, the first number is the current use and the second is the target.

You can also create an HPA from the command line:

```sh
kubectl autoscale deployment dispatch --min=2 --max=4 --cpu=50% --dry-run=client -o yaml
```

## Keep enough copies during maintenance

Sooner or later an administrator must empty a node, for example to update it.
This is called **draining** the node, and it evicts the node’s Pods so they start again elsewhere.
A **PodDisruptionBudget (PDB)** limits how many copies of an application such planned work may remove at once.
You have seen this one in `capacity.yaml`:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: dispatch
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: dispatch
      track: stable
```

`minAvailable: 2` means an eviction must wait if it would leave fewer than two ready Pods.
The ALLOWED DISRUPTIONS column of `kubectl get pdb dispatch` shows how many Pods could be evicted right now.

A PDB applies only to **voluntary** disruptions, such as a drain.
It cannot stop a node crashing, and it does not add copies.
If the minimum equals the number of copies, no eviction is ever allowed, and every drain is blocked.

```figure
pdb-drain
```

## Let requests finish before a Pod stops

The HPA and drains both remove Pods, so stopping cleanly matters.
When a Pod is removed, two things happen at the same time.
Services stop sending it new traffic, and its container receives SIGTERM.
If the process exits at once, requests still on their way can fail.

A **preStop hook** is something Kubernetes does before it sends SIGTERM.
Dispatch’s Deployment has a simple one that sleeps for five seconds:

```yaml
lifecycle:
  preStop:
    sleep:
      seconds: 5
```

That gives the Services time to stop sending traffic.
The pause counts toward the twenty-second grace period.

```figure
prestop-timeline
```

The Kubernetes tutorial on [Pod termination](https://kubernetes.io/docs/tutorials/services/pods-and-endpoint-termination-flow/) shows each step in detail.

When you have finished, stop the lab from the terminal’s options menu, so the load generator stops using your computer’s CPU.

## If something goes wrong

- **TARGETS shows `<unknown>`**: the HPA has no measurement yet. This is normal for about a minute after a change. If it lasts, check `kubectl top pods` and the HPA’s conditions.
- **`the HPA controller was unable to get the target's current scale`**: `scaleTargetRef` still names something that does not exist. Compare it with `kubectl get deployments`.
- **`Scale-up did not converge` from `wait-scale.py`**: five minutes passed without four measured copies. Check that the `practice-load` Pod is running, and describe any API Pod that is not ready.
- **ALLOWED DISRUPTIONS is 0**: only two copies are ready, so none may be evicted. It rises once the HPA adds more.
