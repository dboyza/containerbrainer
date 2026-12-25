## Upgrade the cluster from 1.36 to 1.37

Upgrade this cluster in place from 1.36.5 to 1.37.1, following the order in Understand.

1. Record the versions you start with, and copy the packages with `python -m containerbrainer.native stage-upgrade`.
2. Upgrade the control-plane node: kubeadm, then the control-plane components, then its kubelet and kubectl.
3. Wait for the node to settle, uncordon it, and check that it is `Ready`.
4. Upgrade the worker in the same careful way, using `kubeadm upgrade node`.
5. Run `python -m containerbrainer.native refresh-client`, then `sh bootstrap.sh`.
6. Choose **Check work**.

The control plane and both kubelets must reach 1.37.1, and both nodes must end `Ready` and uncordoned.
Do not delete or recreate the namespace, the nodes, or the database: the original data must survive, and a new job must complete.
In your notes, describe when the API was unavailable and when the database was offline, and why.
