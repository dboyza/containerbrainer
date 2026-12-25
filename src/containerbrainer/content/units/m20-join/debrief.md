## A real two-node cluster

The worker joined only after it checked the cluster, and the cluster checked its token.
Calico then connected the nodes, and a real job crossing both machines proved it.

Check your understanding:
What does the bootstrap token prove, and what does the CA hash prove?
Why were both nodes `NotReady` until Calico was installed?
