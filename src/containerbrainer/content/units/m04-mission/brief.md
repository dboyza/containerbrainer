## Preserve the job during the move

Create `backup.tar` in your workspace from the stopped API’s database.
When you list the archive, it must show exactly `jobs.db`.
Create the named volume `$BRAINER_VOLUME` with this lab’s `io.brainer.lab` label, and restore the original data into it.

Replace the API with a container that uses that volume at `/data`.
Keep the supplied image, `$BRAINER_IMAGE`, and this lab’s container name, label, and port.
The API must still run as its ordinary user, not as root.
The final service must return `recovery-$BRAINER_LAB` and accept new jobs.
Leave the archive in the workspace, because Check work opens it too.

In your notes, say when it became safe to remove the old container, and how you confirmed that the replacement used the new volume.
