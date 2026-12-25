## Deliver a portable Dispatch release

Change `VERSION` to `dispatch-release`, then package Dispatch as `$BRAINER_IMAGE`.
Use a first build stage to check the Python source and a separate final stage to run it as a non-root user.
The final image should contain the application files in `/app` and no `/source` directory.

Run it as `$BRAINER_CONTAINER`, with this lab’s `io.brainer.lab` label and the port mapping `127.0.0.1:$BRAINER_PORT:8080`.
It must answer `/healthz` from files inside its image, without mounting your workspace.
Leave the service running for Check work.

In your notes, write down how another person could build and run this release, including the `BASE_IMAGE` value.
Explain how you checked the release version, running user, and independence from your local files.
Check work does not read those explanations; they are for you to review.
