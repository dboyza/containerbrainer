## Keep build tools out of the running application

Building software can need tools and temporary files that the running application does not need.
For example, many languages need a **compiler**, a large tool that turns source code into a program.
Leaving such tools in the image makes it bigger and gives an attacker more to work with.

A **multi-stage Dockerfile** separates the two jobs.
Each `FROM` begins a new **stage**, which starts again from a clean image.
You choose which files to copy from an earlier stage into the final one.

```figure
multi-stage-build
```

For Dispatch, the first stage checks the Python file for syntax errors.
The final stage needs `app.py` and `VERSION`, but not the checking directory or the **bytecode**, the compiled copy that Python writes while checking.
This small example uses the same separation as applications with much larger build tools.

## Name a stage, then copy a selected file

Here is the first stage:

```dockerfile
FROM ${BASE_IMAGE} AS verify
WORKDIR /source
COPY app.py VERSION ./
RUN python -m py_compile app.py
```

Keep `ARG BASE_IMAGE` before the first `FROM`, as in the previous lesson.
`AS verify` gives this stage a name that a later stage can refer to.
`python -m py_compile app.py` checks whether Python can compile the file; it does not start the API or prove that it behaves correctly.

The second stage begins with another `FROM ${BASE_IMAGE}` and uses the folder `/app`.
There, `COPY` can take a file from the earlier stage:

```dockerfile
COPY --from=verify --chown=10001:10001 /source/app.py /app/app.py
```

`--from=verify` reads from that stage instead of from your folder.
`--chown=10001:10001` makes user 10001 and group 10001 the file’s owners; the next section explains why.
Your task also needs `VERSION`.
Copy it by name too, rather than bringing the whole `/source` directory into the final image.

## Run with a user that has only the access it needs

Every process runs as a user, and Linux identifies that user by a number.
The number is the **user ID**, or **UID**; groups of users have a **group ID**, or **GID**.
User 0 is **root**, the administrator, who may change almost anything inside the container.
Containers run as root unless you, or the image, choose another user.

Dispatch only needs to read its code and listen on port 8080, so it does not need root.
If someone found a way to misuse Dispatch, an ordinary user could do much less damage.
`USER 10001:10001` tells Docker to run the program as user 10001 and group 10001.
The number has no special meaning; it only needs to be something other than 0.

Put `USER` in the final stage, because settings from an earlier stage do not carry over.
It also explains `--chown`: in this lab only a file’s owner may read it, so user 10001 must own both files.

## Put the final stage together

Everything after the last `FROM` describes the image you will run.
Nothing carries over from the first stage unless you copy it.
Your final stage needs these parts, in this order:

1. A second `FROM`, which starts again from the clean Python image.
2. `WORKDIR`, to choose the application’s folder.
3. `COPY --from=verify`, for each file the application needs.
4. `USER`, to choose the non-root user.
5. `CMD`, to record the start command.

Then build and run with the same commands as in the previous lessons:

```sh
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

Do not mount your source folder into this container.

## Check the image you actually ran

```sh
docker exec "$BRAINER_CONTAINER" python -c 'import os; print(os.getuid())'
docker exec "$BRAINER_CONTAINER" python -c 'from pathlib import Path; print(Path("/source").exists())'
curl --fail "http://127.0.0.1:$BRAINER_PORT/healthz"
```

The first two commands each run one line of Python inside your container.
The first prints the user ID and should show `10001`.
The second asks whether `/source` exists and should print `False`.
The health request should report `dispatch-1`.

Test the running container, not just the Dockerfile, because an older container may still be running after your build.

## If something goes wrong

- **`pull access denied`, with a name you chose**: the name in `--from` does not match the name after `AS`. Docker finds no stage with that name, so it looks for an image to download instead.
- **`base name (${BASE_IMAGE}) should not be blank`**: `ARG BASE_IMAGE` must come before the first `FROM`, and the build command needs `--build-arg`.
- **`python -m py_compile app.py` did not complete successfully**: `app.py` has a syntax error, so the check did its job. Undo any change you made to that file; this lesson does not need one.
- **`circular dependency detected`**: the second `FROM` is missing, so the stage is trying to copy from itself.
- **`Permission denied` for `/app/app.py` in the logs**: user 10001 does not own the file. Add `--chown=10001:10001` to each `COPY --from`.
- **The user ID is `0`**: `USER` is missing from the final stage, or appears only in the first one.
- **The second command prints `True`**: the final stage uses `/source` too. Use `/app` for its `WORKDIR`, and copy only the two files.
- **`Empty reply from server` keeps coming back**: read `docker logs "$BRAINER_CONTAINER"`. An error naming `/app/VERSION` means the final stage did not copy that file.

After you change the Dockerfile, build again, remove the old container with `docker rm -f "$BRAINER_CONTAINER"`, and run a new one.
Otherwise you are still testing the earlier image.
