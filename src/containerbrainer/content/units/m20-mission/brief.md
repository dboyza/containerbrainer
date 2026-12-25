## Build a cluster and deploy Dispatch

From the two prepared VMs, build a Kubernetes 1.37.1 cluster and deploy Dispatch:

- the Pod subnet is `10.244.0.0/16`;
- the worker joins with a CA hash, so that it checks which cluster it is joining;
- the Pod network is the supplied Calico manifest;
- your lab terminal’s `kubectl` is connected to the new cluster.

Both nodes must be `Ready`, Calico must be ready on both, DNS must be available, and a new job from the frontend must complete and be saved.

Your workspace has a `handoff.md` with headings to fill in.
Write the evidence for each stage, where the private credentials are kept (without copying them), and the single points of failure that remain.
