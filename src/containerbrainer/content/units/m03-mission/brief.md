## Connect Dispatch to an internal dependency

Build the supplied files as `$BRAINER_IMAGE`.
The Dockerfile declares `ARG BASE_IMAGE`, so supply it as you did in the image lessons.
Read the end of the build output: if the build fails, an older image with the same tag can hide the mistake.
Create `$BRAINER_NETWORK` with this lab’s `io.brainer.lab` label.
Run the API as `$BRAINER_CONTAINER` and its dependency as `$BRAINER_CONTAINER-dependency`, with the same label on both.

Attach both to that network and give the dependency the alias `dependency`.
Set the API’s `UPSTREAM_URL` to `http://dependency:8080/healthz`.
Publish only the API, using `127.0.0.1:$BRAINER_PORT:8080`.
Leave both containers running.

Before checking, test three things: a request from your computer to the API, the API’s lookup of the name, and a `/dependency` reply that describes the dependency.
In your notes, explain where you would look if your assigned port were already in use, and where you would look if a name lookup failed.
