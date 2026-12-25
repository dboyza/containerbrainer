## Let new Pods pull the release again

The new release cannot start, because its API Pods never finish pulling their image.
Find out why, and fix the cause.
Everything in this incident is in namespace `dispatch`.

- The registry address is in the workspace file `registry.txt`, and the username is `learner`.
- The current password is in the variable `BRAINER_REGISTRY_PASSWORD`. Refer to the variable; do not type or copy the password itself.
- Keep the registry’s authentication on, and keep the published `dispatch:incident` release.
- Get two ready replicas of Deployment `dispatch` with `imagePullPolicy: Always`, and complete a new job.
- The Pods must log in with the pull Secret that the Deployment already names.
- Keep the namespace, the database’s storage, and its stored job.

Loading the image onto the nodes directly, turning off authentication, or switching to a non-registry image does not count.
In your notes, record how you told apart a missing image, an unreachable registry, and a rejected login.
