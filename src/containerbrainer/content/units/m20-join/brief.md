## Join the worker and bring up networking

1. Look at the nodes and the `kube-system` Pods before joining.
2. Join the worker with the settings that `join-config` writes, then delete the file.
3. Generate `calico.yaml`, find the Pod range in it, and apply it. Wait for the nodes, Calico, and CoreDNS.
4. Run `sh bootstrap.sh` to deploy Dispatch.
5. Choose **Check work**.

Both nodes must be `Ready`, Calico must be ready on both, CoreDNS must be available, and a new job from the frontend must complete.
In your notes, say which observation shows each of these: the worker joined, the network is ready, DNS works, and real traffic flows.
