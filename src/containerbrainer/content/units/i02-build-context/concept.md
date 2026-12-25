## What you’re walking into

The team edited `VERSION` in the workspace to `incident-release-v2` and ran the release script, `release.sh`.
The build succeeded.
But a brand-new container from that image still reports `incident-release-v1`.

Your job is to find out where the old release comes from, fix the cause, and ship the new one.

## How to approach an incident

1. **Describe the symptom** in one sentence, in terms a user would notice.
2. **Collect evidence** before changing anything.
3. **Form a theory** that explains all of that evidence.
4. **Make the smallest fix** that addresses the cause.
5. **Check the result** the way a user would, with a fresh request.

Write each step in your notes as you go.
Hints and the reference solution are available, but using them marks this attempt as practice with help.

## Useful reminders

A release passes through several places: your files, the build, the image, and the container.
Check what each one holds before you rebuild anything.

- `ls -R` lists the workspace, including the files inside its folders.
- `cat release.sh` shows the commands the release script runs.
- The Dockerfile lesson explains each part of a `docker build` command.
