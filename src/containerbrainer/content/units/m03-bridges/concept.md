## Let two containers find each other

Dispatch now has a **dependency**: another service that it needs to do its work.
Here the dependency is a second container that answers simple requests.
You’ll connect the two containers without publishing the dependency to your computer.

Dispatch’s API answers at two addresses in this lesson.
`/healthz` reports on the API itself, while `/dependency` asks the other service and reports what it answered.
Both containers are already running, so see what happens before you connect them:

```sh
curl "http://127.0.0.1:$BRAINER_PORT/dependency"
```

The reply is `{"connected": false, "reason": "URLError"}`.
`URLError` is Python’s name for a request that never got an answer.

Containers can talk to each other when they share a network.
A **bridge network** is such a network, like a switch that several computers plug into.
Docker connects new containers to a built-in bridge, but that one does not let containers find each other by name.

A **user-defined bridge network** is one you create for related containers.
Containers attached to it can communicate, and Docker provides name lookup between them.
Name lookup, also called **DNS**, turns a name such as `dependency` into the address of a container.
A **network alias** is an extra name for a container on that network.
The supplied API expects the name `dependency`.

```figure
bridge-network
```

## Connect both ends

Create a network and attach both containers.
`$BRAINER_NETWORK` is the name reserved for this lab’s network, and the second container’s name ends in `-dependency`:

```sh
docker network create --label "io.brainer.lab=$BRAINER_LAB" "$BRAINER_NETWORK"
docker network connect "$BRAINER_NETWORK" "$BRAINER_CONTAINER"
docker network connect --alias dependency "$BRAINER_NETWORK" "$BRAINER_CONTAINER-dependency"
docker network inspect "$BRAINER_NETWORK"
```

- `docker network create` makes an empty network with this lab’s label.
- `docker network connect` attaches one container. The network’s name comes first, then the container’s.
- `docker network inspect` describes the network. Find the `Containers` section, and look for a `Name` line for each container.

The `--alias` belongs on the dependency’s connection, because that is the name the API will look up.
Attaching only one container does not create a path between them.

## Test a name and a request

```sh
docker exec "$BRAINER_CONTAINER" python -c 'import socket; print(socket.gethostbyname("dependency"))'
curl --fail "http://127.0.0.1:$BRAINER_PORT/dependency"
```

The first command runs one line of Python inside the API container, which asks DNS for the dependency’s address.
It prints an address such as `172.19.0.3`.
Do not copy that address into any settings: it can change when the dependency is replaced, while the name stays the same.

The second command asks the API to make a real request to its dependency.
Name lookup alone would not tell us whether anything answers at that address.
A working reply contains `"connected": true` and details about the dependency, including its `hostname`.
That hostname is the start of the dependency’s container ID, so you can match it in `docker ps`.

## Keep internal services internal

The API has a published port because your computer needs to call it.
The dependency needs no published port because the API reaches it over their Docker network.
Publishing the dependency’s port would not have fixed the missing connection; it would only let more programs reach it.
Names also work only within one network, so a container attached to a different network cannot use them.

## If something goes wrong

- **`Name does not resolve`**: the lookup failed. Either one container is not on the network, or the dependency has no alias. Check the output of `docker network inspect "$BRAINER_NETWORK"` for both containers first.
- **`already exists in network`**: the container is already attached. If you attached the dependency without its alias, you cannot add one to that connection. Disconnect it, then connect it again with the alias:

```sh
docker network disconnect "$BRAINER_NETWORK" "$BRAINER_CONTAINER-dependency"
docker network connect --alias dependency "$BRAINER_NETWORK" "$BRAINER_CONTAINER-dependency"
```

- **`network with name … already exists`**: you created it earlier. Continue with the `connect` commands.
- **`No such container`**: check the order. The network’s name comes first, then the container’s.
- **`The requested URL returned error: 503`**: the API answered, but could not reach its dependency. Test the name lookup again to see which part is missing.
