## Layer by layer

There were three faults, each at a different layer:

- **Packets**: `net.ipv4.ip_forward` was `0` on the worker, so Linux there refused to pass packets on to its Pods.
- **DNS**: the frontend’s `dnsPolicy` was `Default`, so it asked the node’s resolver, which knows nothing about Services.
- **Storage**: the database was placed on the control plane, away from its driver and its data.

Each one needed its own evidence before you changed anything.
The final job, using the original data, showed all the layers work together.

Check your understanding:
Which test passed, and so told you to leave that layer alone?
Why did the Ready nodes not reveal any of these faults?
