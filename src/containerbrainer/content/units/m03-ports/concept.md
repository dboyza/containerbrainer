## Follow a request from your computer to Dispatch

Dispatch can be running correctly while Docker forwards requests to the wrong port.
In this lesson you’ll find that mismatch and repair only the mapping.
Dispatch listens on port 8080 inside its container.

Read a mapping such as `127.0.0.1:49152:8080` from left to right:

- `127.0.0.1` is the address on your computer where Docker accepts requests.
- `49152` is the port on your computer.
- `8080` is the destination port inside the container.

The mapping forwards traffic; it does not change the port the application listens on.
For example, forwarding to 8081 would be wrong for this application even if the port on your computer were correct.

```figure
port-mapping-mismatch
```

## Inspect before replacing

Prepare the lab, then run this in its terminal:

```sh
docker ps --filter "name=$BRAINER_CONTAINER"
docker logs --tail 20 "$BRAINER_CONTAINER"
docker port "$BRAINER_CONTAINER"
curl --max-time 3 "http://127.0.0.1:$BRAINER_PORT/healthz"
```

The logs should include `"address": "0.0.0.0:8080"`, the address Dispatch listens on.
`docker port` shows the mapping from the container’s side, so `8081/tcp -> 127.0.0.1:49152` means container port 8081.
Compare the two container ports: the one Dispatch listens on, and the one Docker forwards to.
A request can fail here even though the container is running, because the forwarding rule sends it somewhere the app is not listening.
`--max-time 3` stops curl waiting after three seconds.

The message from `curl` is a clue about how far your request traveled:

- **`Failed to connect`** or **`Connection refused`** means nothing accepted the request on your computer. The container may be stopped, or published on a different port.
- **`Empty reply from server`** or **`Connection reset by peer`** means Docker accepted the request, but no program answered inside the container.

Here you should see the second kind.

## Replace the container

You cannot change an existing container’s published port mapping in place.
Write down the wrong mapping, stop and remove the container, then create its replacement:

```sh
docker stop "$BRAINER_CONTAINER"
docker rm "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

The image is already built, so you do not need to rebuild it or mount any files.
Repeat the `docker port` and `curl` commands.
The mapping should now start with `8080/tcp`, and the reply should report `dispatch-1`.

## Localhost depends on where you stand

`127.0.0.1` always means “the place making this request”.
In your lab terminal, that is your computer.
Inside a container, it is that container, not your computer and not a neighboring container.

This is why the two sides of a mapping use different addresses:

- Inside the container, Dispatch listens on `0.0.0.0`, which means every network the container has. If it listened only on the container’s own `127.0.0.1`, Docker could not forward requests to it.
- On your computer, we publish only on `127.0.0.1`, so that no other device can connect.

```figure
localhost-perspective
```

Use the published port for every request from your computer.
A container also has a private address of its own, but on macOS and Windows your computer cannot reach it directly.
The next lesson uses a Docker network for requests between containers.

## If something goes wrong

- **`is already in use by container`**: the old container still exists. Run `docker stop` and `docker rm` again, then repeat `docker run`.
- **`port is already allocated`**: another container is using your assigned port. Find it with `docker ps`. This failed attempt can also leave behind a container that never started, so remove that with `docker rm "$BRAINER_CONTAINER"`.
- **`Empty reply from server` just after starting**: Dispatch is still starting. Wait a moment and try again.
- **`Failed to connect` after the replacement**: compare your `-p` option with the one above. If the two port numbers are swapped, `docker port` shows your assigned port on the left.
