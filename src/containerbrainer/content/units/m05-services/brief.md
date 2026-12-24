## Assemble Dispatch

Write compose.yaml for services `api`, `worker`, `db`, and `queue` using the supplied Dockerfile and application sources.
Build API and worker as `$BRAINER_IMAGE`, passing the pinned Python BASE_IMAGE argument.
Use `$BRAINER_POSTGRES_IMAGE` and `$BRAINER_REDIS_IMAGE` for the dependencies.
Configure the database and queue addresses described in the lesson.

Name the API container `$BRAINER_CONTAINER`, the database `$BRAINER_PROJECT-db`, and the queue `$BRAINER_PROJECT-queue`.
Label every service, network, and volume with `io.brainer.lab: ${BRAINER_LAB}`.
Use the network name `$BRAINER_NETWORK` and a PostgreSQL volume named `$BRAINER_VOLUME`, mounted at `/var/lib/postgresql/data`.
Only the API should publish `127.0.0.1:${BRAINER_PORT}:8080`.
Do not assign a fixed container_name to worker, because the next exercise scales it.

Start the stack, open the API dashboard at the assigned host port, and submit a job.
A complete result requires a worker to finish that job and store its real result in PostgreSQL.
The next lesson adds health checks so startup waits for the database and queue to become ready.
