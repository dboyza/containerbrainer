## Restore the cluster

Get the existing environment to a state where:

- on the worker, `sudo crictl info` works using `/etc/crictl.yaml`, and a running API process is under `kubepods.slice`;
- both kubelets are active, both nodes are Ready, and their leases are being renewed;
- the operator client, `$HOME/.kube/operator.conf` in the control-plane VM, lists both nodes with certificate checks on, and its file has mode `600`;
- all four control-plane static Pods are running, and a new job completes through the frontend and database.

Keep the current VMs, workloads, and database storage.
Your workspace has a `handoff.md` with headings to fill in.
For each part you found broken, write what was wrong and the evidence that your fix worked.
Add one observation that would have shown your diagnosis was wrong, and any risks that remain.
