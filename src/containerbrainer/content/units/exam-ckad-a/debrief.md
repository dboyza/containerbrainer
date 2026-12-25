## Reviewing your attempt

Open each task in the results to see what ContainerBrainer checked and what it found.
A task can earn part of its marks when some of its checks pass.

Look for the gap between "it exists" and "it works":

- a new image does nothing until it is loaded into the cluster and the Pods restart on it;
- a ConfigMap change only reaches environment variables when the Pods restart;
- a Service with the wrong `targetPort` has no working endpoints, however healthy the Pods are;
- the release audit can only report the new release once the image and the Service both work;
- NetworkPolicies add up: one policy that allows everyone cancels a stricter one beside it;
- a NetworkPolicy is only proven when the allowed client connects *and* the other one is blocked.

For each task you missed, work through the lesson it links to, then try a fresh attempt without help.
