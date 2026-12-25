## Restore the backup onto separate storage

The original database has been stopped, with its storage kept.

1. Look at the stopped database with the commands in Understand, and read `restore.py`.
2. Run `python restore.py`. It prints nothing until it finishes, usually within a minute.
3. Check the new StatefulSet and claim, and that the `db` Service now selects the restored database.
4. Choose **Check work**.

Keep the original claim untouched.
Check work decrypts the real backup, confirms a tampered copy is rejected, checks the two databases use different storage, and reads the known record through the frontend.
