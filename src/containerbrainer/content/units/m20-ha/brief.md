## Route around the failed control plane

1. Run `kubectl get nodes` and read the error.
2. See which containers are still running on the first control-plane node. Then read HAProxy’s configuration and log on the worker.
3. Generate a correct configuration with `lb-config`, copy it to the worker, check it, and reload HAProxy.
4. Check that `kubectl get --raw=/readyz` prints `ok` again.
5. Choose **Check work**.

Leave the first node’s API server and etcd stopped, and keep all three etcd members in the member list.
Any configuration that sends traffic to one or both healthy API servers is fine.
In your notes, list the single points of failure that remain.
