## Two questions about what you ship

Before you send an image to someone else, it is worth checking two things:

1. Will it run on their computer’s kind of processor?
2. Does it contain anything that should have stayed private?

## Processor architecture

Container images are built for a particular kind of processor.
Apple Silicon Macs and many cloud servers use **ARM64**; most Windows PCs and older Macs use **x86-64**, which Docker calls `amd64`.
Docker combines the operating system and processor into a **platform** name, such as `linux/arm64` or `linux/amd64`.
All containers here are Linux containers, even on macOS and Windows.

An image built for a different processor may still run through **emulation**, where software imitates the other processor.
That is slow, and some programs fail.
ContainerBrainer sets `DOCKER_DEFAULT_PLATFORM` in your lab terminal to your computer’s own platform.
Check what an image was built for rather than guessing from its name:

```sh
echo "$DOCKER_DEFAULT_PLATFORM"
docker image inspect --format '{{.Os}}/{{.Architecture}}' "$BRAINER_IMAGE"
```

Both lines should match, for example `linux/arm64` on an Apple Silicon Mac.

Many public images are published for several platforms under one name, and Docker automatically downloads the one that matches your computer.

```figure
image-platforms
```

## Secrets in images

This lab’s Dockerfile uses `COPY . .`, which copies everything in the build folder into the image.
The folder contains a file called `.env`, a common place for passwords.
Here it is a harmless fake, but in real projects this is a classic way to leak secrets.

Look inside the running container:

```sh
docker exec "$BRAINER_CONTAINER" ls -a /app
```

`-a` includes files whose names start with a dot, which `ls` normally hides.
`.env` is in the list, so it is in the image too.

Remember that an image is a stack of layers.
If one step copies `.env` in and a later step deletes it, the file is hidden from the running container but still stored in the earlier layer.
Anyone who has the image can extract it.

```figure
secret-in-layers
```

The fix is to stop the file entering the build at all.
Either copy only the files the app needs, or list the file in a `.dockerignore` file next to the Dockerfile:

```dockerignore
.env
*.key
.git
__pycache__
```

Each line is a pattern for files the build should never see.
`*.key` means every file whose name ends in `.key`.
`.git` holds a project’s Git history, and `__pycache__` holds files Python generates.
This lab needs only the `.env` line; the others are common in real projects.
Leave the fake `.env` in your workspace; the point is that the build ignores it.

## Build for your platform and check

```sh
docker build --platform "$DOCKER_DEFAULT_PLATFORM" --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
```

`--platform` states the target platform explicitly.
The running container still uses the old image, so replace it:

```sh
docker rm -f "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

Run the `ls -a /app` command again.
`.env` should be gone, while `app.py` and `VERSION` are still there.
`curl --fail "http://127.0.0.1:$BRAINER_PORT/healthz"` should still report `dispatch-1`.

Check work examines every layer of the running image for `.env`, so deleting it in a later step will not pass.

## What this does not prove

Knowing an image’s platform and inputs is useful, but it does not tell you whether the software inside has known security problems or who built it.
Later, the security modules cover scanning images and recording what they contain.

## If something goes wrong

- **`.env` is still listed in `/app`**: check the file’s name with `ls -a`. It must be `.dockerignore`, with the dot, in the same folder as the `Dockerfile`. Then rebuild and replace the container.
- **`.env` is not listed, but the check still finds it**: a later step such as `RUN rm .env` only hides the file. Remove that step and keep the file out of the build.
- **`no match for platform in manifest`**: the platform name is wrong. Use `"$DOCKER_DEFAULT_PLATFORM"` exactly as shown.
- **`The container name … is already in use`**: remove the old container with `docker rm -f "$BRAINER_CONTAINER"`, then run the new one.
