## Wait until a dependency can do its job

A container can be running while the database inside it is still starting.
You will add **health checks**: commands that Docker runs inside a container every few seconds, to test whether it is ready.

A health check passes when its command finishes with exit code 0, and fails with any other number.
So the command must test something useful, not just print a message.
It runs inside the service’s own container, so `127.0.0.1` there means that container.

This lab supplies a complete `compose.yaml` like the one you wrote.
It calls the network `internal` and the volume `postgres`.
It also has an extra service named `inspect`, which you can leave alone; the next lesson uses it.
Its `api` and `worker` already have a setting named `depends_on`, which tells Compose to start other services first.
Right now it waits only until those containers have started, not until they can answer.

## Check PostgreSQL and Redis

Add this under the `db` service, in line with its `image` setting:

```yaml
healthcheck:
  test: [CMD-SHELL, "pg_isready -U dispatch -d dispatch"]
  interval: 2s
  timeout: 3s
  retries: 20
  start_period: 5s
```

`test` is the command to run, and its first item says how to run it:

- `CMD-SHELL` passes one line of text to a shell inside the container.
- `CMD` starts a program directly, so each word is a separate item in the list.

`pg_isready` asks whether PostgreSQL accepts connections.
The other settings control the timing:

- `interval` is how long Docker waits between attempts.
- `timeout` is how long one attempt may take.
- `retries` is how many failures in a row make the container **unhealthy**.
- `start_period` is extra time at the start, when failures do not count.

Under `queue`, use the same timing settings with `test: [CMD, redis-cli, ping]`.
`redis-cli ping` asks Redis for a reply, and a working Redis answers `PONG`.

## Make startup depend on those checks

Add this under both `api` and `worker`, replacing their existing `depends_on` entries:

```yaml
depends_on:
  db:
    condition: service_healthy
  queue:
    condition: service_healthy
```

The old condition, `service_started`, waits only for a running container.
`service_healthy` waits until that container’s health check passes.
You need both parts: the health check on the dependency, and this condition on the service that waits.

```figure
health-wait
```

Give the API its own health check as well:

```yaml
healthcheck:
  test: [CMD, python, -c, "from urllib.request import urlopen; urlopen('http://127.0.0.1:8080/readyz', timeout=2)"]
  interval: 2s
  timeout: 3s
  retries: 20
```

Dispatch’s `/readyz` answers successfully only when it can use both the database and Redis.
Its `/healthz` only tells you that the API itself is running.
The check uses Python to send the request, because the image has Python but not `curl`.

## Apply, wait, and inspect

```sh
docker compose config --quiet
docker compose up --wait --wait-timeout 90
docker compose ps
```

`--wait` keeps the command running until every service is ready.
`--wait-timeout 90` makes it give up after 90 seconds.
Compose replaces the containers whose settings you changed, so expect a short wait.

`docker compose ps` shows `(healthy)` beside each service whose health check is passing.
The worker has no health check, so it shows only `Up`.
If the wait fails, look at the health output of the service it names, for example:

```sh
docker inspect --format '{{json .State.Health}}' "$BRAINER_PROJECT-db"
```

Each entry under `Log` is one run of the check.
Its `ExitCode` is 0 for a pass, and its `Output` shows what the command printed.

Then open the dashboard at `http://127.0.0.1:` followed by your assigned port, which `echo "$BRAINER_PORT"` prints.
Submit a job, and wait until its status is `done`.

`depends_on` controls only the start.
If the database stops later, Compose does not stop or restart the services that use it.
The application has to cope by itself: Dispatch’s worker keeps retrying, and unfinished jobs wait in PostgreSQL.

## If something goes wrong

- **`has no healthcheck configured`**: a service waits for `service_healthy`, but the one it depends on has no `healthcheck`. Add it under the service named in the message.
- **`is unhealthy`** or **`timeout waiting for dependencies`**: the check ran and kept failing. Read its `Output` with the `docker inspect` command above.
- **`executable file not found` in that output**: a whole command was given to `CMD` as one item. Use `CMD-SHELL`, or make each word its own item.
- **`mapping key "depends_on" already defined`**: the service has two `depends_on` entries. Delete the old one, which uses `service_started`.
- **The health output is `null`**: that container has no health check. Save the file, then run `docker compose up` again to apply it.
