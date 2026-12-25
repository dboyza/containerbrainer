## Keep jobs when you replace the container

Dispatch can now accept jobs.
It stores them in **SQLite**, a small database that keeps everything in one file, here `/data/jobs.db`.
You will submit a job, replace its container, and check that the job is still there.

Remember that a container’s changes normally go into its writable layer, and that removing the container deletes that layer.
A **mount** avoids this: it makes separate storage appear at a path inside the container.
Mount `/data`, so the database survives.
Leave `/app` alone, because the image keeps the application there.

There are two useful choices:

- A **bind mount** uses a folder you choose on your computer, as you did for the web page and `app.py`.
- A **named volume** uses storage that Docker manages for you, which you refer to by name.

Both can survive container replacement.
Neither protects you from deleting or damaging the data itself, so neither replaces a backup.

```figure
storage-choices
```

## Build and start the storage version

Prepare the lab; its terminal opens beside the lesson.
The supplied Dockerfile and application are complete.
Build the image, create a folder for the data, then start the API.
`$BRAINER_STORAGE` is the path reserved for that folder on your computer:

```sh
docker build --build-arg BASE_IMAGE="$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
mkdir -p "$BRAINER_STORAGE"
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  --user "$(id -u):$(id -g)" \
  --mount "type=bind,source=$BRAINER_STORAGE,target=/data" \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

`id -u` and `id -g` print your own user and group numbers.
`$(...)` runs a command first and puts what it prints in that place.
`--user` runs the container’s program with those numbers, so it may write to the folder you just created.
The next lesson uses a named volume and explains these numbers in detail.

The `--mount` option has three parts, separated by commas with no spaces:

- `type=bind` chooses a bind mount.
- `source=$BRAINER_STORAGE` is the folder on your computer.
- `target=/data` is where that folder appears inside the container.

It does the same job as the shorter `-v` option, with one difference that helps here.
If the folder is missing, `--mount` reports an error, while `-v` quietly creates an empty one.

## Write a job, then replace its container

Once the server has started, send it a job, then ask for the list of jobs:

```sh
curl --fail -H 'Content-Type: application/json' \
  -d '{"title":"keep this job"}' "http://127.0.0.1:$BRAINER_PORT/jobs"
curl --fail "http://127.0.0.1:$BRAINER_PORT/jobs"
```

The `-d` option sends data with the request, which makes it a **POST** request: one that asks the server to accept something new.
The `-H` option adds a **header**, extra information about the request; this one says that the data is JSON.
Keep the single quotes around the JSON, so your shell passes its double quotes through unchanged.

The first reply is your new job, and the second is the list that contains it:

```text
{"id": "3b8e7e88d2bd4156859eeb0987857334", "title": "keep this job"}
```

The `id` identifies this job, and yours will be different.
Write down its first few characters, then stop and remove the container:

```sh
docker stop "$BRAINER_CONTAINER"
docker rm "$BRAINER_CONTAINER"
```

Now repeat the same `docker run` command, including its mount.
You don’t need to build again.
Request `/jobs` once more: a job with the same `id` should still be there.

```figure
replace-with-mount
```

Check work adds a job of its own, reads it back from the storage, and then removes it.
It leaves your jobs alone.
It cannot see that you replaced the container, so comparing the two `id` values is your own proof.

## If something goes wrong

- **`bind source path does not exist`**: the folder is missing. Run the `mkdir -p` command above, then start the container again.
- **`Storage is unavailable`**: the application cannot write to `/data`. Check that your command includes both the `--user` line and the `--mount` line.
- **Your job is gone after the replacement**: the new container is not using the same folder. Run `docker inspect --format '{{json .Mounts}}' "$BRAINER_CONTAINER"`. Empty brackets, `[]`, mean it has no mount. Replace the container with the full command.
- **`can't open file '/app/app.py'` in the logs**: the mount’s target is `/app`, so it hides the application. The target must be `/data`.
- **`Expecting property name enclosed in double quotes`**: your shell removed the quotes inside the JSON. Put single quotes around the whole JSON text.
