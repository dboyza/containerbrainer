## Restore the ability to save jobs

Use the commands in Understand as you work through these steps.

1. Submit a job and read the error.
2. Compare the API’s user and group numbers with the owner and permissions of `/data`.
3. Change the owner of `/data` on the existing volume, `$BRAINER_VOLUME`, so that user 10001 can write there.
   Keep the volume, and do not run the API as root.
4. Submit another job, find it with `curl "http://127.0.0.1:$BRAINER_PORT/jobs"`, and choose **Check work**.

In your notes, explain why building the image again would not change the owner stored on the volume.
