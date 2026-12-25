## Restore the worker’s kubelet

The kubelet on the worker is not supervising the node, though existing containers still run.

1. In your lab terminal, run `kubectl get nodes`. Run it again a minute later and see whether the worker’s status changes.
2. Enter the worker with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`. Inspect the kubelet with `systemctl status`, `journalctl`, and `systemctl cat`, as shown in the table.
3. Decide whether the service only needs starting, or has a wrong setting to fix first. Then repair it.
4. Type `exit`. Check that both nodes are `Ready` and that both leases are being renewed.
5. Choose **Check work**.

Do not replace the VM or rebuild Dispatch; a new job must complete through the existing application.
In your notes, explain how a container can keep running while its node has lost supervision.
