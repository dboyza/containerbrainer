## Assemble Dispatch

Work through Understand first; it explains each part of the file.
The Dockerfile and application are supplied, so `compose.yaml` is the only file you write.

1. Describe four services in `compose.yaml`: `api`, `worker`, `db`, and `queue`.
2. Build the API and worker as `$BRAINER_IMAGE`, and pass `BASE_IMAGE` to the build.
   Use `$BRAINER_POSTGRES_IMAGE` for `db` and `$BRAINER_REDIS_IMAGE` for `queue`.
3. Name three of the containers: `$BRAINER_CONTAINER` for the API, `$BRAINER_PROJECT-db`, and `$BRAINER_PROJECT-queue`.
   Leave the worker without a `container_name`, because a later lesson runs several workers.
4. Name the network `$BRAINER_NETWORK`.
   Name the volume `$BRAINER_VOLUME`, and mount it into `db` at `/var/lib/postgresql/data`.
5. Give every service, the network, and the volume the label `io.brainer.lab: ${BRAINER_LAB}`.
6. Publish only the API, with `127.0.0.1:${BRAINER_PORT}:8080`.
7. Start everything, open the dashboard, and submit a job.

You’re ready to check when your job’s status is `done`.
Leave all four services running and choose **Check work**.
