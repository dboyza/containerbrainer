## Everything in an image is something an attacker can use

A container image usually carries much more than the application: a shell, a package manager, network tools, and programs with special privileges.
The application never uses them, but an attacker who gets code running in the container will.
A shell lets them run commands.
A package manager lets them install tools.
A **setuid** program runs with its owner's privileges, often root, whoever starts it.
An ordinary user who finds a flaw in one can become root.
A **setgid** program does the same with its group's privileges.
Every extra package is also another source of vulnerabilities for scanners to report and for you to patch.

**Minimizing the base image footprint** means shipping only what the application needs to run.

```figure
image-footprint
```

## Ways to get there

- **Choose a smaller base.** `slim` and `alpine` variants leave out most tools. **Distroless** images go further: they contain the language runtime and its libraries, but no shell or package manager at all.
- **Build in one stage, run in another.**
  A multi-stage build compiles and downloads in a full builder image.
  It then copies only the results into a small final image.
- **Remove what remains.** When you cannot change the base, delete what the application does not need in the final stage, and run as a non-root user.

Removing has a limit.
A deleted file is hidden from the running container, but the earlier layer that holds it is still in the image.
So the attacker loses the tool, but the download does not get smaller.

This lab's Dispatch image is built from the pinned Python image, which is based on **Alpine Linux**.
Alpine is already small, but it still includes a shell, the `apk` package manager, and Python's `pip`.
The work here is the third approach, and the ideas carry over directly to choosing a distroless base.

## Finding what is there

Look inside the image you are running:

```sh
docker exec "$BRAINER_CONTAINER" id
docker exec "$BRAINER_CONTAINER" ls -l /bin/sh /bin/ls /sbin/apk
docker exec "$BRAINER_CONTAINER" find / -xdev -type f -perm /6000
```

`id` prints `uid=0(root)`, so the container runs as root.
The `ls -l` output shows that `/bin/sh` and `/bin/ls` are links, marked with an arrow, to `/bin/busybox`.
**BusyBox** is a single program that provides about 300 small commands, including the `sh` and `ash` shells, depending on the name it is started by.
Deleting `/bin/sh` alone would leave `/bin/ash` and `busybox sh` working, so the shell only goes away when BusyBox itself does.

`find / -xdev -type f -perm /6000` lists files with the setuid or setgid bit set.
`-xdev` keeps the search inside the container's own filesystem, and `-type f` lists only regular files.
Here it prints nothing, because this Alpine image has no such files.
Many base images do: Debian-based images, for example, include setuid copies of `su`, `passwd`, and `mount`.
Check every image you minimize, and keep a step that clears the bits, so a later change of base image cannot quietly bring them back.

## Removing it in the Dockerfile

A final `RUN` step can clear setuid bits and delete tools:

```dockerfile
RUN find / -xdev -type f -perm /6000 -exec chmod a-s {} + \
 && rm -rf /sbin/apk /etc/apk /lib/apk \
 && rm -rf /usr/local/bin/pip* /usr/local/lib/python3*/site-packages/pip* \
 && rm -rf /usr/local/lib/python3*/ensurepip \
 && rm /bin/busybox
USER 10001:10001
```

- `-exec chmod a-s {} +` runs `chmod a-s` on every file found, which removes the setuid and setgid bits.
- `/etc/apk` and `/lib/apk` hold `apk`'s settings and its record of installed packages.
- `pip` is in two places: the `pip` commands, and a Python module that `python -m pip` runs. Delete both.
- `ensurepip` is a Python module that can install `pip` again, so it goes too.
- Deleting `/bin/busybox` removes every command linked to it at once. The links stay, but they point at nothing and cannot run.
- `USER 10001:10001` runs everything after it, and the finished container, as that user and group.

The shell that runs this step is BusyBox too.
It keeps working until the step ends, even after its own file is deleted, so it can be the last thing removed.
Any later `RUN` instruction needs a shell and would fail, so make this the last one.
Keep it above `USER`, because only root may delete these files.

## Starting without a shell

`CMD python app.py`, the **shell form**, asks Docker to run `/bin/sh -c "python app.py"`.
Without a shell, that container cannot start.
The **exec form**, a JSON list, starts the program directly:

```dockerfile
CMD ["python", "app.py"]
```

```figure
exec-form
```

The application files must stay readable by the new user; `COPY --chown=10001:10001` makes that user their owner.

## Fix it

1. Inspect the running container: its user, its setuid files, and its tools.
2. Change the `Dockerfile` to clear any setuid bits, remove `apk`, `pip`, and BusyBox, run as user `10001`, and start with the exec form.
3. Build with `sh release.sh`, then replace the container with one from the new image:

```sh
docker rm -f "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
```

4. Check the result with the commands below.

```sh
docker exec "$BRAINER_CONTAINER" sh
docker inspect --format '{{.Config.User}}' "$BRAINER_CONTAINER"
curl "http://127.0.0.1:$BRAINER_PORT/healthz"
```

The first should fail with `exec: "sh": executable file not found in $PATH`.
The second reads the user from Docker, because `id` was part of BusyBox and is gone; it should print `10001:10001`.
The last should still answer with `"status": "ok"`.

## If something goes wrong

- **`exec: "/bin/sh": stat /bin/sh: no such file or directory`** from `docker run`: the `CMD` is still in shell form. Use the JSON list, rebuild, and remove the failed container before you run again.
- **`process "/bin/sh -c ..." did not complete successfully`** during the build: read the instruction it names. If it comes after the removal step, it has no shell; move it up.
- **`Permission denied`** in the removal step: it runs after `USER`, so it is not root. Move `USER` below it.
- **Check work still finds a shell after you deleted `/bin/sh`**: `/bin/ash` is another link to the same program. Delete `/bin/busybox`.
- **`can't open file '/app/app.py': [Errno 13] Permission denied`** in `docker logs`: user `10001` cannot read the application's files. Use `COPY --chown`.
