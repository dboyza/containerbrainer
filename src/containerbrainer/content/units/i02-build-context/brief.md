## Ship the current release

Users still get the old release, `incident-release-v1`, even from a container created after a successful build.
Find out why, then fix the cause.

- Build `$BRAINER_IMAGE` so it contains `app.py` and `VERSION` as they are now at the top of your workspace. Do not edit those two files; you may change anything else.
- Replace the running container with one from the new image, keeping this lab’s name, label, and port mapping on `127.0.0.1:$BRAINER_PORT`.
- Do not mount the workspace into the container; the image must carry the files.
- Leave Dispatch running with `/healthz` reporting `incident-release-v2`.

In your notes, record the symptom, the evidence that pointed to the cause, your fix, and how you confirmed it.
Explain why clearing Docker’s build cache would not have fixed this on its own.
