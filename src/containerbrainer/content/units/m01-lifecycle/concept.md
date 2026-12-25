## Stop the program, keep the container

In the last lesson you stopped Dispatch and started it again.
Now let’s look more closely at what changed and what stayed the same.

A container moves through a few states:

- **created**: Docker has saved the container’s settings, but its program has not started.
- **running**: its main process is running.
- **exited**: its main process has finished, or was stopped.

Four commands move a container between those states:

- `docker create` makes a container with its settings but does not start it.
- `docker start` starts a container that already exists.
- `docker stop` asks its main process to finish.
- `docker rm` removes a stopped container completely.

`docker run`, which you used in the last lesson, is simply `create` and `start` in one command.

```figure
container-states
```

Remember that each container keeps its file changes in its own **writable layer**.
Stopping the container keeps that layer; removing the container deletes it.
The image the container was made from is not affected either way.

## Names and IDs

Every container gets a long, unique **ID** when it is created.
A **name** is a friendlier label that points at one container.
Starting and stopping the same container keeps its ID.
If you remove a container and run a new one with the same name, you get a new ID.
It is a different container that happens to reuse the name.
That difference matters later, when you wonder why old logs or files have disappeared.

```figure
container-identity
```

## Ask Docker what it has

In this lab, ContainerBrainer has created Dispatch’s container but not started it.
`docker ps` shows only running containers, so add `-a` to see this one:

```sh
docker ps -a --filter "name=$BRAINER_CONTAINER"
```

Its status is `Created`.

To see a container’s details, use `docker inspect`.
On its own it prints a very long document.
The `--format` option picks out one part, and the text in single quotes says which part:

```sh
docker inspect --format '{{.State.Status}}' "$BRAINER_CONTAINER"
docker inspect --format '{{.Id}}' "$BRAINER_CONTAINER"
docker inspect --format '{{.Config.Image}} {{json .Config.Cmd}}' "$BRAINER_CONTAINER"
docker inspect --format '{{json .HostConfig.PortBindings}}' "$BRAINER_CONTAINER"
```

`.State.Status` means “the Status value inside State”, and `json` prints a value as JSON.
Type the capital letters, dots, and double braces exactly as shown.
The four commands show, in order:

1. The state, which is `created`.
2. The ID, a long string of letters and numbers. Write down its first few characters.
3. The image, then the command: `["python","app.py"]`.
4. The port mapping, which looks like this:

```text
{"8080/tcp":[{"HostIp":"127.0.0.1","HostPort":"54321"}]}
```

Read it as “port 8080 in the container is published on 127.0.0.1, port 54321”.
Your second number will be different.

## Start it, then compare its ID

Start the container and check that Dispatch answers:

```sh
docker start "$BRAINER_CONTAINER"
docker ps --filter "name=$BRAINER_CONTAINER"
curl "http://127.0.0.1:$BRAINER_PORT/healthz"
```

If the request fails straight after starting, wait a second and try again; the application needs a moment to begin listening.

Now stop and start it once more, and print the ID again:

```sh
docker stop "$BRAINER_CONTAINER"
docker start "$BRAINER_CONTAINER"
docker inspect --format '{{.Id}}' "$BRAINER_CONTAINER"
```

It should be exactly the same as before, because it is still the same container.

Settings such as port mappings are fixed when a container is created.
Restarting keeps them.
To change one, you remove the container and create a replacement, as you did in the foundations mission.

## If something goes wrong

- **`is already in use by container`**: you typed `docker run`, which tries to create a second container with the same name. Use `docker start` instead.
- **`container is running: stop the container before removing`**: `docker rm` works only on a stopped container. You do not need `docker rm` in this lesson.
- **`template parsing error`**: a brace, dot, or capital letter in the `--format` text is wrong. Compare it with the command above.
- **`Failed to connect` from `curl`**: the container is not running. Start it, then check it with `docker ps`.
- **You removed the prepared container**: a new one will not pass this lesson’s checks. Choose **Reset lab** in the terminal’s menu to get the prepared container back.
