## Share an image through a registry

So far your images have lived only on your own computer.
A **registry** is a server that stores images so other computers can download them.
Docker Hub is a public registry; companies usually run private ones.
Uploading an image is called **pushing** it, and downloading is **pulling**.

This lab runs a small practice registry for you, on its own port at `127.0.0.1:$BRAINER_REGISTRY_PORT`.
It is reachable only from your computer and uses no password, which is fine for practice but not for real use.

## Tags can move; digests cannot

An image name has three parts: where it lives, what it is called, and which version.
Take `127.0.0.1:49804/dispatch:release` as an example:

- `127.0.0.1:49804` is the registry’s address.
- `dispatch` is the **repository**, the registry’s collection of related images.
- `release` is the tag.

```figure
image-reference
```

A **tag** is a label someone can move to a different image at any time.
If you deploy `dispatch:release` today and someone pushes a new build under the same tag tomorrow, the same name now means different content.

A **digest** is a fingerprint calculated from the image’s content, written like `sha256:3f1a...`.
The full value is `sha256:` followed by 64 characters.
If the content changes, the digest changes.
Deploying `dispatch@sha256:3f1a...` always gets exactly the same image, which is why careful teams deploy by digest.

```figure
tags-vs-digests
```

## Push an image

```sh
registry="127.0.0.1:$BRAINER_REGISTRY_PORT"
docker tag "$BRAINER_IMAGE" "$registry/dispatch:release"
docker push "$registry/dispatch:release"
```

The first line saves the registry address in a shell variable to keep the commands short.
`docker tag` gives your existing image an extra name that includes the registry; it does not copy or rebuild anything.
`docker push` uploads it, one layer at a time.
Its last line tells you the digest:

```text
release: digest: sha256:3fca640a4095b484b81a3e97c9eb7b65a2597caeff4d3b84600ce61a1fef636a size: 856
```

Your digest will be different.

## Find the digest and run by it

Docker also records the digest on the image after a push:

```sh
docker image inspect --format '{{json .RepoDigests}}' "$registry/dispatch:release"
```

The output is a list of names like `127.0.0.1:49804/dispatch@sha256:...`.
The list can hold more than one name for the same image, including its local name.
Use the one that starts with this lab’s registry address.

Now save the digest in a variable and pull exactly that image.
Replace `YOUR_DIGEST` with the 64 characters after `sha256:`:

```sh
release="$registry/dispatch@sha256:YOUR_DIGEST"
docker pull "$release"
```

The pull may say `Image is up to date`, because Docker already has this content.
It still shows that the registry can supply the image by its digest.

Next, run the container.
Use the same `docker run` options as before: `-d`, `--name`, `--label`, and `-p`.
End the command with `"$release"` instead of `"$BRAINER_IMAGE"`.
Then check which reference the container was created from:

```sh
docker inspect --format '{{.Config.Image}}' "$BRAINER_CONTAINER"
```

It should contain `@sha256:`.

You may also see an image ID in `docker image ls`.
Some Docker versions use the start of the digest as the ID, and others calculate a separate number.
Deploy by the digest, because that is what the registry understands.

## A successful push is not a working release

A push only shows the registry accepted the upload.
You still need to run the image and make a request to know it works.

## If something goes wrong

- **`tag does not exist`**: the image has no name for this registry yet. Run the `docker tag` command first, and use exactly the same name in `docker push`.
- **`connect: connection refused` during the push**: the address is not the registry’s. Use `$BRAINER_REGISTRY_PORT`, not `$BRAINER_PORT`.
- **`invalid reference format`**: the image name is empty or incomplete. In a new terminal, set `registry` and `release` again. Check that `sha256:` appears once, followed by all 64 characters.
- **`not found` during the pull**: this registry has no image with that digest. Compare it with the last line of `docker push`.
- **The container’s image ends in `:release`**: it was created from the tag. Remove it with `docker rm -f "$BRAINER_CONTAINER"`, then run it again with `"$release"`.
