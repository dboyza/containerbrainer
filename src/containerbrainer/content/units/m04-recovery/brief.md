## Find the original job in the restored service

Use the commands in Understand as you work through these steps.

1. Archive the database from `$BRAINER_VOLUME-source` into `backup.tar` in your workspace.
   When you list the archive, it must show exactly `jobs.db`.
2. Stop the API, then restore the archive into the target volume, `$BRAINER_VOLUME`.
3. Make user 10001 the owner of the restored file, then start the API again.
4. Find the original job, `recovery-` followed by your lab’s ID, through `/jobs`.
5. Submit a new job to confirm that Dispatch can write to the restored database.
6. Keep the source volume and `backup.tar`, leave the API running, and choose **Check work**.

Check work opens both the archive and the restored database, so an empty file named `backup.tar` is not enough.
