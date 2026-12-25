## Ship a release you can vouch for

Dispatch 2.0 is ready to go to production.
This time the security team wants evidence at every step.
They want to know what is in the image, what the manifest allows, who released it, and what the cluster will accept.
Building that release is your job.

Use what this module taught: a minimal image, static analysis of the manifest that is actually deployed, signing by digest, and an admission rule for production.
As in module 2, this Dockerfile takes its base image from a build argument: `--build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE"`.
The registry address is in `registry.txt`; `docker push` publishes to it an image whose name starts with that address.
Afterwards, `docker inspect --format '{{index .RepoDigests 0}}' IMAGE` prints that image's address and digest; replace `IMAGE` with the name you pushed.

## Working on your own

Try it without hints first.
Hints and the reference solution are available, but using them marks this attempt as practice with help.
Check work tests the live cluster; your report is for your own review against `report-rubric.md`.
