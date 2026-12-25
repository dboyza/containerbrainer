## Restore a backup into separate storage

A backup is useful only if you can get your data back from it.
This lab gives you two named volumes:

- `$BRAINER_VOLUME-source`, the **source**, holds a database with one known job.
- `$BRAINER_VOLUME`, the **target**, is empty. The API uses this one.

You will copy the source into a backup file, restore that file into the target, and find the original job through the API.

No program is using the source database, and that matters.
Copying a database file while a program writes to it can produce a broken backup, with only half of a change in it.
For a small SQLite database, it is enough to stop the program before copying.
A database that must stay online needs its own backup tool; you will use PostgreSQL’s in the next module.

Step through the whole recovery before running it.

```figure
backup-restore
```

## Create and inspect the archive

```sh
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  -v "$BRAINER_VOLUME-source:/data:ro" \
  -v "$BRAINER_WORKSPACE:/backup" "$BRAINER_PYTHON_IMAGE" \
  tar -cf /backup/backup.tar -C /data jobs.db
tar -tf backup.tar
```

This temporary container has two mounts.
The first gives it the source volume at `/data`, and the second gives it your workspace at `/backup`.
That lets one command read from the volume and write to a file on your computer.

The source is mounted read-only, with `:ro`, so this command cannot damage the original.

`tar` bundles files into one file, called an **archive**.
Here `-c` creates it, `-f` names it, and `-C /data` moves into that directory before adding `jobs.db`.
That way the archive holds just `jobs.db`, not the path `/data/jobs.db`.

The last command runs on your computer.
`tar -t` lists what an archive contains without unpacking it, and it should print exactly `jobs.db`.

## Restore and test the target

Stop the API, so that it cannot write while you replace its database.
Then unpack the archive into the target volume and set the restored file’s owner:

```sh
docker stop "$BRAINER_CONTAINER"
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  -v "$BRAINER_VOLUME:/data" \
  -v "$BRAINER_WORKSPACE:/backup:ro" "$BRAINER_PYTHON_IMAGE" \
  sh -c 'tar -xf /backup/backup.tar -C /data && chown 10001:10001 /data /data/jobs.db'
docker start "$BRAINER_CONTAINER"
```

`sh -c` runs the quoted text as commands inside the container.
There, `tar -x` unpacks the archive.
`&&` runs the next command only if that worked.
Then `chown` gives the directory and the restored file to user 10001, as in the previous lesson.

An archive also records who owned each file, and restoring as root brings that owner back.
This archive already records user 10001, but one made on your own computer records your user instead.
Setting the owner every time works in both cases.

Once the API has started, look for the original job and submit another one:

```sh
curl "http://127.0.0.1:$BRAINER_PORT/jobs"
curl -H 'Content-Type: application/json' -d '{"title":"after the restore"}' \
  "http://127.0.0.1:$BRAINER_PORT/jobs"
```

The first reply should include `recovery-` followed by your lab’s ID, which `echo "$BRAINER_LAB"` prints.
The second should return the new job, which shows that Dispatch can write to the restored database too.
Keep the source volume, so a failed restore never costs you the original.

## If the data is inside a container

The mission after this lesson starts with the database in a container’s writable layer, not in a volume.
You can copy a file out of a container, as long as you do it before removing the container.
Stop the API first, so that nothing is writing to the file:

```sh
docker cp "$BRAINER_CONTAINER:/data/jobs.db" ./jobs.db
```

`docker cp` works with stopped containers.
It copies one file to your workspace, where you can archive it and check the result.
Keep the original container until you have done that.

In this lesson the target volume already existed.
When you need a new one, create it with a label, just like a container or a network:

```sh
docker volume create --label "io.brainer.lab=$BRAINER_LAB" "$BRAINER_VOLUME"
```

## Measure what you recovered

Two questions describe how good a recovery was.

The **recovery point** is the moment your backup was made.
Changes made after that moment are missing from the recovered data.
The **recovery time** is how long it takes until people can use the service again.
In this lab, that is the time from `docker stop` until your two requests succeeded.

```figure
recovery-point-time
```

## If something goes wrong

- **`tar: jobs.db: No such file or directory`**: you mounted the target instead of the source. The first volume’s name must end in `-source`. This mistake still creates a `backup.tar`, but it is empty, so create the archive again.
- **The list shows `data/jobs.db`**: the archive holds the folder too. Use `-C /data jobs.db` rather than `/data/jobs.db`, and create it again.
- **`attempt to write a readonly database`**: the restored file belongs to another user, usually because the archive was made on your own computer. Run the restore command again, including its `chown` part.
- **`Failed to connect`**: the API is still stopped. Start it with `docker start "$BRAINER_CONTAINER"`.
- **The original job is missing**: you may have archived the target instead of the source. Once the API has answered a request for `/jobs`, the target holds an empty database, so `tar` reports no error. Make the archive again from the volume ending in `-source`, stop the API, and restore again.
