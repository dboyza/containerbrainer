## Limit what a container can do

If an attacker ever took control of Dispatch, what could they do with it?
This lesson adds several independent restrictions, each closing a different door.
None of them replaces fixing bugs in the application, but together they limit the damage.

```figure
container-restrictions
```

**Who the process runs as.**
Dispatch already runs as user 10001, not root, so it cannot change most files.

**A read-only filesystem.**
`--read-only` makes the container’s own files unchangeable, even for root.
This version of Dispatch stores no data and only reads its files, so it works perfectly.
A database is different: it must write its data, so it needs a writable volume for that folder.

**Capabilities.**
Linux splits root’s special powers into separate **capabilities**.
One lets a process change file owners; another lets it listen on ports below 1024.
Dispatch needs none of them, so `--cap-drop ALL` removes them all.

**No new privileges.**
Some programs are marked to run with extra privileges whenever anyone starts them.
`--security-opt no-new-privileges` stops the container’s processes gaining privileges that way.

**Resource limits.**
A Linux feature called **cgroups**, short for control groups, limits how much of the computer a group of processes may use.

- `--memory 128m` allows at most 128 MiB of memory. A MiB, or mebibyte, is 1,048,576 bytes.
- `--cpus 0.5` allows at most half of one processor’s time.
- `--pids-limit 64` allows at most 64 processes and threads.

Limits that are too small make the app fail, so always check it still works.

## A worked example

This short-lived container runs one command with limits and is removed afterwards:

```sh
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  --memory 128m --cpus 0.5 --pids-limit 64 \
  "$BRAINER_PYTHON_IMAGE" python -c 'print("bounded job")'
```

It prints `bounded job`.

For the API, combine all of the options above with your usual `docker run` command, including `-d`, its name, label, and port mapping.
The options are fixed when a container is created, so remove the existing one first with `docker rm -f "$BRAINER_CONTAINER"`.
Put every option before the image name.

## Check the limits are really applied

`docker inspect` shows the settings a container was created with:

```sh
docker inspect --format '{{.HostConfig.ReadonlyRootfs}} {{.HostConfig.CapDrop}} {{.HostConfig.SecurityOpt}}' "$BRAINER_CONTAINER"
```

The answer should be `true [ALL] [no-new-privileges]`.
To see the resource limits Linux actually enforces, read the limit files inside the container:

```sh
docker exec "$BRAINER_CONTAINER" cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max /sys/fs/cgroup/pids.max
docker exec "$BRAINER_CONTAINER" id
```

`memory.max` is in bytes, so 128 MiB appears as `134217728`.
`cpu.max` shows two numbers, such as `50000 100000`, meaning 50,000 microseconds of processor time in every 100,000: half a CPU.
`max` in any of these files means there is no limit.

Now try to write a file as root, the user with the most access:

```sh
docker exec --user 0 "$BRAINER_CONTAINER" touch /app/test.txt
```

It should fail with `Read-only file system`.
`Permission denied` would mean something else: this user may not write there, but another user might.
Check work makes the same test.

## The same settings in Compose

The next activity, this module’s **capstone**, is a larger mission that combines everything so far.
There you will apply these restrictions in a Compose file instead.
Each option has a matching Compose setting under the service:

```yaml
    read_only: true
    cap_drop: [ALL]
    security_opt: [no-new-privileges:true]
    mem_limit: 128m
    cpus: 0.5
    pids_limit: 64
```

## If something goes wrong

If the app fails after you add restrictions, read its logs and work out which restriction it hit.
Relax only that one, and only as much as the evidence justifies.
Removing every limit, running as root, or using `--privileged`, which turns most protections off, would hide the problem by giving up the protection.

- **The container shows `Exited (137)`**: it was killed, most likely for using too much memory. Raise `--memory`.
- **`Minimum memory limit allowed is 6MB`**: the unit is missing. `128` means 128 bytes; write `128m`.
- **`can't start new thread` in the logs**: `--pids-limit` is too low for the app to handle a request.
- **`exec: "--read-only": executable file not found`**: an option came after the image name. Docker treated it as the command to run.
- **A limit file still shows `max`**: that option is missing from the container you are inspecting. Remove it and run the full command again.
