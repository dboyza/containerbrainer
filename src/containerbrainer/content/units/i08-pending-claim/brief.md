## Get the archiver running on its claim

Nothing can be archived, because the `archiver` Pod never starts.
Find out why the Pod and its `archive` claim are both stuck, and fix the cause.
Everything in this incident is in namespace `dispatch`.

- Keep the `archive` claim, its `standard` StorageClass, and its wait-for-consumer behavior.
- You may change Deployment `archiver`, but not the nodes or their labels.
- Run one `archiver` replica with the claim mounted at `/archive`. The approved storage tier for archives in this cluster is `warm`.
- Keep Dispatch’s namespace, database claim, and stored job.
- A new file written through the archiver’s mount must be readable by a separate Pod using the same claim.
- Do not replace the claim with an `emptyDir` or a folder on the node.

In your notes, record which event told you what the Pod was waiting for, and how you ruled out the storage provisioner.
