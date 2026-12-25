## The API is alive, but cannot save a job

This lab’s API can answer `/healthz`, yet saving a job fails.
This time its database directory, `/data`, is on a **named volume**: storage that Docker manages and you refer to by name.
Here the name is in `$BRAINER_VOLUME`.

The directory belongs to a different user than the one the application runs as.
You will correct its owner while the API keeps running as an ordinary user.

## Compare the process with the directory

First try to save a job, then look at the program’s user, the directory’s owner, and the logs:

```sh
curl -H 'Content-Type: application/json' -d '{"title":"permission check"}' \
  "http://127.0.0.1:$BRAINER_PORT/jobs"
docker exec "$BRAINER_CONTAINER" id
docker exec "$BRAINER_CONTAINER" ls -ldn /data
docker logs --tail 20 "$BRAINER_CONTAINER"
```

The job request fails with `Storage is unavailable` and `unable to open database file`.
The next two commands explain why.
The logs only repeat that the request failed: the `503` on that line is the HTTP code for a service that cannot do its work.

## How Linux decides who can write

Every process runs as a user.
Linux identifies that user by a number, the **user ID** or **UID**, and its group by a **group ID** or **GID**.
UID 0 is **root**, the administrator.
`id` shows that the API’s process has UID 10001 and GID 10001.

Every file and directory has an owner and a group too, stored as the same kind of numbers.
It also has a **mode**, which says what each kind of user may do.
`ls -ldn` shows both: `-l` asks for details, `-d` inspects the directory itself, and `-n` shows numbers instead of names.
You should see a line that starts like this:

```text
drwx------    2 0        0
```

Read it from left to right:

- `d` means this is a directory.
- `rwx` is what the owner may do: read, write, and enter it.
- `---` is what the group may do: nothing.
- The last `---` is what everyone else may do: nothing.
- `0` and `0` are the owner’s UID and the group’s GID. Both are root. The `2` before them is a count you can ignore.

You may also see this mode written as `0700`.
The last three digits are the owner, the group, and everyone else: 7 allows everything, and 0 allows nothing.

Now compare the two.
The API runs as 10001, the directory belongs to 0, and only the owner may write there.
So Linux refuses.

These numbers decide access; matching friendly user names is not enough.
Rebuilding the image does not change the owner already stored on a separate volume.

```figure
ownership-mismatch
```

## Repair the identified directory

Use a temporary container to change the owner of just this directory:

```sh
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  -v "$BRAINER_VOLUME:/data" "$BRAINER_PYTHON_IMAGE" \
  chown 10001:10001 /data
```

In `-v`, a plain name before the colon means a named volume, while a path means a folder on your computer.
`chown 10001:10001 /data` changes the owner to UID 10001 and the group to GID 10001.
Only root can give a directory to another user.
This temporary container runs as root, because the plain Python image does not choose another user.
`--rm` removes it when the command finishes; the named volume remains.
The ordinary API continues to run as user 10001.

Repeat the `ls -ldn` command and the job request.
The line should now show `10001` and `10001`, matching the API.
The job request should return the new job with an `id`.

Two shortcuts would also make the error go away.
`chmod 777` would let every user write to the directory, and running the API as root would skip the check altogether.
Both give far more access than this job needs.

`/healthz` worked before the repair too, so it cannot show that you fixed anything.
Always repeat the operation that was failing.

## If something goes wrong

- **`chown: /data: Operation not permitted`**: you ran `chown` inside the API’s container, where the process is not root. Use the temporary container above instead.
- **`chown: /data: No such file or directory`**: the volume is mounted at a different path. The part after the colon in `-v` must be `/data`.
- **The job still fails after the repair**: run the `ls -ldn` command again. If it still shows `0`, the change went to a different volume, so check that you used `$BRAINER_VOLUME`.
