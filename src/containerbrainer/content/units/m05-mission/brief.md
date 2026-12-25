## Start Dispatch and complete a job

Write a Compose project with `api`, `db`, `queue`, and at least two `worker` replicas.
Build the API and worker from the supplied Dockerfile, and use the same database and queue images as in this module’s lessons.
Name the API container `$BRAINER_CONTAINER`, the database `$BRAINER_PROJECT-db`, and the queue `$BRAINER_PROJECT-queue`.
Let Compose name the workers.

Name the network `$BRAINER_NETWORK` and the volume `$BRAINER_VOLUME`.
Give every service, the network, and the volume this lab’s `io.brainer.lab` label.
Mount the volume into PostgreSQL at `/var/lib/postgresql/data`.
Use the database and Redis settings taught in this module, and publish only the API at `127.0.0.1:${BRAINER_PORT}:8080`.

Give the API, PostgreSQL, and Redis health checks that test whether each one can do its job.
Make the API and worker wait until the database and queue are healthy.
Start the project, and confirm that a new job finishes and that its result is stored in PostgreSQL.

In your notes, write down how to start, inspect, stop, and resume this project without losing its data.
Leave it running for Check work.
