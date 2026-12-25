## Get the worker Ready again

The worker node is `NotReady`, so Kubernetes can no longer look after the Pods on it.
Find out why, and repair the node in place.
Open a shell on it with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`.

- You may change the worker's kubelet settings and its kubelet service. The control-plane node needs no change.
- Bring the worker's kubelet back so the node reports `Ready`.
- Keep the same nodes: do not delete, reset, or rejoin the worker.
- Keep namespace `dispatch`, ConfigMap `maintenance-sentinel` in namespace `default`, and the database's data.
- After the node is Ready, show that a new Pod gets scheduled and a new Dispatch job completes. In the lab terminal, `python wait-control-plane.py` tests scheduling with a temporary Pod.

In your notes, record the log line that pointed at the cause, what you changed, and whether restarting the kubelet would have been enough on its own.
