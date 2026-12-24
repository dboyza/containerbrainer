## Publish a release and run it by digest

ContainerBrainer has built a working Dispatch image as `$BRAINER_IMAGE` and started this lab’s registry.

1. Tag the image as `127.0.0.1:$BRAINER_REGISTRY_PORT/dispatch:release` and push it.
2. Find the digest this registry reported for it.
3. Pull the image by digest, then run `$BRAINER_CONTAINER` from that digest reference, with the lab label and `127.0.0.1:$BRAINER_PORT:8080`.
4. Check that `/healthz` reports release `dispatch-1`.

Leave both the registry and the API running, then choose **Check work**.
