## The address is valid, but it points to the wrong place

In this lab both containers are already connected correctly.
The mistake is in `UPSTREAM_URL`, the setting that tells the API which dependency to call.
Its address starts with `127.0.0.1`, so the API looks inside its own container rather than at its neighbor.

```figure
wrong-upstream
```

Linux gives each container its own **network namespace**: a separate set of addresses and ports that belongs to that container.
That is why `127.0.0.1` means something different in every container.
To diagnose the API’s problem, you therefore need to test from inside the API container, not from your computer.

## Compare configuration, lookup, and response

Start with the request that fails:

```sh
curl "http://127.0.0.1:$BRAINER_PORT/dependency"
```

The reply contains `"connected": false`.
That could mean a wrong setting, a missing name, or a dependency that is not answering, so test each one:

```sh
docker inspect --format '{{json .Config.Env}}' "$BRAINER_CONTAINER"
docker exec "$BRAINER_CONTAINER" python -c 'import socket; print(socket.gethostbyname("dependency"))'
docker exec "$BRAINER_CONTAINER" python -c 'from urllib.request import urlopen; print(urlopen("http://dependency:8080/healthz", timeout=2).read().decode())'
```

The first command lists the **environment variables** the container was started with: named settings a program reads when it starts.
Find `UPSTREAM_URL` in that output; the others come from the Python image.
On a real system this output can include passwords, so do not copy it into public notes.

The second command looks up the dependency’s name, as in the last lesson.
The third sends a request to the dependency from inside the API container and prints the reply.

Both should work, even though the API itself still fails.
So the network is fine, and the setting is wrong.
When a request fails, the kind of error tells you where it stopped:

- **`Name does not resolve`**: the name is unknown on this container’s networks. The request never left.
- **`Connection refused`**: the name or address was found, but no program is listening on that port.
- **An HTTP error, such as 503**: a program answered and reported a problem of its own.

## Read the correct address

The setting you need is `http://dependency:8080/healthz`.
After `http://` it has three parts: the dependency’s name, the port it listens on, and the page to request.
The port is 8080, the one inside the dependency’s container.
Published ports matter only for requests from your computer; containers on the same network reach each other directly.

## Change the container’s setting

Changing an environment variable in your terminal does not update an existing container.
Create a replacement with the corrected setting:

```sh
docker stop "$BRAINER_CONTAINER"
docker rm "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  --network "$BRAINER_NETWORK" \
  -e UPSTREAM_URL=http://dependency:8080/healthz \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

`-e` passes the setting into the new container.
`--network` attaches it to the existing lab network when it is created, so you do not need `docker network connect`.
A new container can also receive its alias this way, with `--network-alias` followed by the name.
The API does not need an alias, because nothing calls it by name.

Once the replacement has started, make the failing request again:

```sh
curl "http://127.0.0.1:$BRAINER_PORT/dependency"
```

The reply should contain `"connected": true` and the dependency’s own details.

## If something goes wrong

- **`"connected": false` after the replacement**: check the new container’s settings with the first command in this lesson. Then check that you included `--network`, and that the address uses port 8080.
- **`exec: "-e": executable file not found`**: the option came after the image name. Docker treats everything after the image as the command to run, so put every option before it.
- **`is already in use by container`**: remove the earlier container with `docker rm -f "$BRAINER_CONTAINER"`, then run the command again.
- **You removed the dependency by mistake**: choose **Reset lab** in the terminal’s menu to restore both containers.
