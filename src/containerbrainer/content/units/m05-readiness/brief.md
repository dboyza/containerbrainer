## Make the startup wait meaningful

Use the settings in Understand as you work through these steps.

1. Add a health check to `db`, `queue`, and `api`.
   The API’s check must use `/readyz`.
2. Make both `api` and `worker` wait until `db` and `queue` are healthy.
3. Check the file with `docker compose config --quiet`.
4. Apply it with `docker compose up --wait --wait-timeout 90`.
5. Confirm that `docker compose ps` shows `(healthy)` beside all three services.
6. Submit a job, wait until it is `done`, and choose **Check work**.

A check that always succeeds, such as `echo ok`, would not show that a service is ready.
In your notes, explain why the API’s `/healthz` is not enough here.
