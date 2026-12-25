## Maintenance without an outage

Nodes need maintenance: operating system updates, restarts, replacement.
To work on a node safely you **drain** it, which evicts its Pods so they are rescheduled elsewhere, while disruption budgets keep enough copies serving.
This mission brings the whole module together: placement, resources, autoscaling, and a disruption budget, then a real drain under load.

Right now:

- the API’s placement rules stop it using the worker pool;
- the HPA targets the wrong Deployment;
- the disruption budget, at four replicas, allows no Pod to be removed at all.

Fix those before any maintenance.
There are no step-by-step commands.

## The drain rehearsal

`drain-proof.py` picks one application worker, notes the current API Pods, and drains the worker in the normal way, which respects disruption budgets.
Meanwhile it keeps asking Dispatch whether it is ready, through a NodePort.
Afterwards it lets the worker accept Pods again and waits for everything to settle.
It writes what it saw to `drain-evidence.json`.
Those are samples taken during one rehearsal, not proof that no request anywhere failed.

These are the commands behind it, which you will use again in cluster administration:

```sh
kubectl cordon NODE_NAME
kubectl drain NODE_NAME --ignore-daemonsets --delete-emptydir-data
kubectl uncordon NODE_NAME
```

- `cordon` stops new Pods being placed on a node.
- `drain` cordons the node, then evicts its Pods.
- `uncordon` lets the node accept Pods again.

`drain` refuses to start if it finds Pods that need a decision from you, so it has two extra options.
`--ignore-daemonsets` leaves DaemonSet Pods where they are, because their controller would only put them back.
`--delete-emptydir-data` accepts that evicted Pods lose their `emptyDir` contents.

## Working on your own

Try it without hints first.
Hints and the reference solution are available, but using them marks this attempt as practice with help.
