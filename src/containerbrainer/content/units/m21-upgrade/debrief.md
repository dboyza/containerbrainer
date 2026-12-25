## One version, one node, one step at a time

You upgraded kubeadm and the control plane, then each node’s kubelet, draining each node first.
The same cluster came out on 1.37.1 with its data intact.

Check your understanding:
Why does the worker run `kubeadm upgrade node` rather than `kubeadm upgrade apply`?
What would you back up before doing this on a production cluster?
