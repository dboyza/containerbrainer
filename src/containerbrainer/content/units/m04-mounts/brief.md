## Replace the process and keep the job

Use the commands in Understand as you work through these steps.

1. Build the supplied application as `$BRAINER_IMAGE`.
2. Create the folder `$BRAINER_STORAGE`, and run the API with that folder mounted at `/data`.
   Use your own user and group numbers, and this lab’s container name, label, and port.
3. Submit a job and write down its `id`.
4. Replace the container using the same mount, then find that job through `/jobs` again.
5. Leave the replacement running and choose **Check work**.

In your notes, explain which data would disappear if you removed a container that had no mount.
