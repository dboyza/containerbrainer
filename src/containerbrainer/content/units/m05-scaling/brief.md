## Add a worker and inspect real work

Use the commands in Understand as you work through these steps.

1. Run two workers, and confirm that both are listed by `docker compose ps worker`.
2. Submit several jobs in the dashboard, and see which worker finished each one.
3. Run the `inspect` service through the `tools` profile, and read the address it prints.
4. Back up the live database with `pg_dump`, then restore it into a separate database named `restored`.
5. Find one of your finished jobs in the restored copy.
6. Leave both workers running and choose **Check work**.

Check work tests the two workers and submits a job of its own.
It does not look at steps 3 to 5, so review those yourself.
