## Why is the old version still running?

You changed a file, rebuilt the image, and still see the old application response.
That can be correct: the file, image, and running container are three separate things.
In this lesson you’ll change one at a time and observe the difference.

Your workspace contains the files you are editing.
An image is the package produced by a build.
A container uses the image selected when that container was created.
An **image tag** is a name that can be moved to a newer image; it does not update existing containers.
Even stopping and starting an existing container keeps its original image.

```figure
file-image-container
```

## Watch the release through three changes

Prepare the lab; its terminal opens beside the lesson.
The supplied Dockerfile already works, and a container is serving release `dispatch-1`.
Read `VERSION`, then request the running release:

```sh
cat VERSION
curl --fail "http://127.0.0.1:$BRAINER_PORT/healthz"
```

Edit `VERSION` to contain `dispatch-2` and save it.
Before rebuilding, repeat the request.
It should still return `dispatch-1`: saving a local file did not change the image or container.

Now build the image with the same command as in the previous lesson, then compare two image IDs:

```sh
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
docker image inspect --format '{{.Id}}' "$BRAINER_IMAGE"
docker inspect --format '{{.Image}}' "$BRAINER_CONTAINER"
```

`docker image inspect` and `docker inspect` normally print a long description; `--format` picks out one value.
The first ID belongs to the image your tag now selects.
The second belongs to the image your container was created from.

The two image IDs should differ after this change.
The tag now selects the rebuilt image, but the running container still uses the earlier one.
A new ID tells you there is a new build, not what is inside it.
Some Docker versions give a new ID even when no file changed, so the release you read from `/healthz` is the real test.
Repeat the health request and predict its release before reading the response.

Finally, stop and remove this lab’s container, then create a new one from the rebuilt image:

```sh
docker stop "$BRAINER_CONTAINER"
docker rm "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

The next successful health request should report `dispatch-2`.
If you send it immediately after startup, give the application a moment and try again.
We do not mount your workspace here because the point is to test the files packaged in the image.

## What the build cache saves

Docker can reuse a build step when its instruction and relevant inputs have not changed.
This reuse is the **build cache**.
To see it, run the build command again without changing any file.
Lines marked `CACHED` are steps Docker did not need to repeat:

```text
=> CACHED [2/3] WORKDIR /app
=> CACHED [3/3] COPY app.py VERSION ./
```

When the contents of a copied file change, Docker repeats that `COPY` step and every step after it.
So the order of your instructions matters: put slow steps that rarely change before files that change often.

Most Python applications also need **packages**, code written by other people.
A tool called `pip` downloads and installs them, which can be slow.
This order avoids repeating that work:

```dockerfile
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY service/ ./service/
```

`requirements.txt` lists the packages, and `-r` tells `pip` to read that list.
`--no-cache-dir` stops `pip` leaving its downloaded files in the image.
`service/` contains the application’s own code.

If you edit only the code, Docker reuses the installed packages.
If you edit `requirements.txt`, Docker installs them again.

```figure
build-cache
```

This small Dispatch version has no third-party packages yet, so you do not need to add that example to its Dockerfile.

When the wrong release appears, the cache is rarely the cause.
Compare the file, the image, and the container first, because no build can update a container that you have not replaced.

## If something goes wrong

- **The new container still reports `dispatch-1`**: check that your edit was saved with `cat VERSION`. Then rebuild and read the last lines for an error. A failed build leaves the old image under the same tag.
- **`docker restart` did not change the release**: that is expected. A restart reuses the image the container was created from, so you need to remove the container and create a new one.
- **`is already in use by container`**: the old container still exists. Run the `docker stop` and `docker rm` commands above, then run `docker run` again.
- **`Empty reply from server`** or **`Connection reset by peer`**: the new container is still starting. Wait a moment and repeat the request.
