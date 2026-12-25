## Deliver Dispatch on Kubernetes

The supplied manifests have already been applied, but no request to Dispatch gets an answer.
Deliver a working two-copy Dispatch in the `dispatch` namespace using the supplied image.

- Keep the Deployment named `dispatch`, with two available copies and the Pod label `app=dispatch`.
- Keep the Service named `dispatch`, reaching those copies on port 8080.
- Keep your fixed manifests in the workspace.
- Write `OPERATIONS.md` explaining how to check the current context, how to see which Pods the Service reaches, and how to watch a Pod being replaced.
- Make a successful request through the Service before checking.

Any approach that leaves the live cluster and your files in that state is accepted.
Do not create a standalone Pod instead of fixing the Deployment.
