## Move existing jobs into a named volume

Dispatch is running, but its original job lives inside the container’s writable layer.
Removing that container now would lose the job.
Your task is to move the database into a named volume and prove that the replacement API can use it.

Use the backup and restore steps from the previous lesson.
Plan the order before you begin: stop the API, copy and inspect the database, restore it into separate storage, then replace the container.
Keep the old container until you have a backup you can use.
With a new, empty database the API would look healthy, but the user’s work would be gone.

The original job’s `id` is `recovery-` followed by your lab’s ID, which `echo "$BRAINER_LAB"` prints.
Finding that `id` is how you tell a real recovery from a fresh, empty start.
