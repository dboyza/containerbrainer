## Keep two copies of Dispatch running

Dispatch’s supplied image is already built and loaded into this cluster.
The Deployment currently asks for zero copies.
Your goal is to run two copies and see Kubernetes replace one after you remove it.

1. Inspect the Deployment, ReplicaSet, and Pods before editing anything.
2. Change `deployment.yaml` to request two replicas, leaving the supplied image and selector intact.
3. Run `sh run.sh`, then `kubectl rollout status deployment/dispatch --timeout=90s`.
4. Write down one Pod’s name and UID, delete that Pod, then watch for its replacement.
   Understand shows how to select a Pod and stop the watch.
5. Check the lab after both replicas are available again.

The check needs two available replicas owned by the Deployment, a real Dispatch response from each one, and a working request through the Service.
It also looks for a Pod that you removed and the ReplicaSet replaced.
It finds that in **events**, the short records Kubernetes keeps of what it did.
Those events expire after about an hour, so check soon after the experiment or repeat the deletion.
Before checking, explain why the replacement appeared even though you did not run `kubectl apply` again.
Record the old and new Pod names in your notes; the checker does not grade your explanation.
