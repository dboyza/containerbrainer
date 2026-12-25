## When the build itself needs a secret

The previous lesson kept a private file out of the image by keeping it out of the build.
Sometimes that is not enough, because a build step really needs a secret.
For example, it might need a token to download from a private package server, or a key to sign the release.
The step must be able to read the secret, yet nothing it leaves behind may contain it.

In this lab, Dispatch’s release is **signed** during the build.
A signature is a short code calculated from a file and a private value, here a **token**.
`sign.py` reads a release token from its standard input and writes a signature for the `VERSION` file into `SIGNATURE`.
Someone with the same token can repeat the calculation later, to check that `VERSION` has not been changed.
Anyone who steals the token could sign a fake release, so it must stay private.

## Why a build argument leaks

A **build argument** passes a value into the build with `--build-arg NAME=value` and an `ARG NAME` line in the Dockerfile.
It looks convenient, and the supplied `release.sh` uses one:

```dockerfile
ARG RELEASE_TOKEN
RUN echo "$RELEASE_TOKEN" | python sign.py > SIGNATURE
```

The `|` sends the token from `echo` into `sign.py`, and `>` saves what the script prints in `SIGNATURE`.

Docker records how each layer was made in the image’s **history**.
For a `RUN` step that uses a build argument, it records the argument’s value too.
Prepare the lab, then see it for yourself:

```sh
docker image history --no-trunc --format '{{.CreatedBy}}' "$BRAINER_IMAGE"
```

The newest steps come first, and the long lines at the end belong to the Python image.
Two of the first lines show the token: `ARG RELEASE_TOKEN=dyk_practice_...` and `RUN |1 RELEASE_TOKEN=dyk_practice_... /bin/sh -c ...`.
This is a harmless practice value from `release-token.txt`, so seeing it printed is safe here.

The history travels with the image, so anyone you give it to can read the token.
BuildKit, the engine behind `docker build`, even prints a `SecretsUsedInArgOrEnv` warning for this pattern.
`ENV` is worse still: its value is also stored in the image’s configuration and set in every container.

```figure
build-secret
```

## Secret mounts

BuildKit has a safer way to do exactly this, the **build secret**.
It has two halves.
In the Dockerfile, one `RUN` step mounts the secret as a file:

```dockerfile
RUN --mount=type=secret,id=release_token,required=true python sign.py < /run/secrets/release_token > SIGNATURE
```

In the build command, one option supplies it, beside the options you already use:

```text
--secret id=release_token,src=release-token.txt
```

- `--secret id=release_token,src=release-token.txt` makes the workspace file available to the build under the name `release_token`.
- `--mount=type=secret,id=release_token` mounts it at `/run/secrets/release_token`, for this one step only.
- `required=true` makes the step fail with a clear message if the build command did not supply the secret.
- `< /run/secrets/release_token` sends the file’s contents to `sign.py` as its standard input.

The file exists only while that step runs.
It is not written into the layer, and the history records the command, not the secret’s contents.
If a tool expects an environment variable instead, `--mount=type=secret,id=release_token,env=RELEASE_TOKEN` sets one for that step only.

One thing to watch: the build cache ignores the contents of a secret.
If only the secret changes, Docker may reuse the cached step and keep the old signature.
Add `--no-cache` to `docker build` after changing it, so every step runs again.

## Fix it

1. In the `Dockerfile`, remove the `ARG RELEASE_TOKEN` line and change the signing step to read the token from a secret mount.
2. In `release.sh`, replace the `RELEASE_TOKEN` build argument with `--secret id=release_token,src=release-token.txt`.
3. Run `sh release.sh`, then replace the running container with one from the new image:

```sh
docker rm -f "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

Run the history command again; the token should be gone, and `docker exec "$BRAINER_CONTAINER" cat SIGNATURE` should still show a signature.

## If something goes wrong

- **`secret release_token: not found`**: the build command did not supply a secret with that `id`. Check that `release.sh` has the `--secret` option and that both `id` values match.
- **`failed to stat`**: the file after `src=` does not exist. The name is `release-token.txt`, with a hyphen, while the `id` has an underscore.
- **`did not complete successfully` at the signing step**: `sign.py` received no token. Send it the file with `< /run/secrets/release_token`. Deleting only the `ARG` line causes the same failure.
- **The token is still in the history**: `$BRAINER_IMAGE` still names the old image, usually because the last build failed. Read the end of the output from `sh release.sh`.
- **The check still finds the token, but the history looks clean**: the container is running the old image. Replace it.
