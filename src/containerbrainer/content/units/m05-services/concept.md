## Describe all of Dispatch in one file

So far you have started containers one at a time.
**Docker Compose** reads one file that describes several related containers, their networks, and their storage, then starts them together.
In that file, a **service** is a role, such as API or worker.
A container is one running copy of that role.

Dispatch now has four roles:

- `api` accepts jobs and serves the dashboard you open in your browser.
- `db` runs PostgreSQL, a database server that keeps the jobs and their results. It replaces the single SQLite file.
- `queue` runs Redis, which sends notifications that work is available.
- `worker` takes queued jobs, processes their titles, and stores the results in PostgreSQL.

PostgreSQL keeps the actual list of unfinished jobs.
Workers also check that list regularly, so a lost Redis notification does not lose the job itself.
The Python code is supplied; your job is to connect and run these roles.

```figure
compose-project
```

## Begin with the API

Open `compose.yaml` in the workspace.
It contains only `services: {}`, an empty list of services.
Replace that line with this starting fragment, then add the other roles before starting anything:

```yaml
services:
  api:
    build:
      context: .
      args:
        BASE_IMAGE: ${BRAINER_PYTHON_IMAGE}
    image: ${BRAINER_IMAGE}
    container_name: ${BRAINER_CONTAINER}
    labels:
      io.brainer.lab: ${BRAINER_LAB}
    environment:
      DB_HOST: db
      DB_NAME: dispatch
      DB_USER: dispatch
      DB_PASSWORD: ${BRAINER_DB_PASSWORD}
      REDIS_URL: redis://queue:6379/0
    ports:
      - "127.0.0.1:${BRAINER_PORT}:8080"
    networks: [app]
```

This file format is **YAML**.
Indentation groups each setting under its parent; use spaces, not tabs.
A line that starts with a dash is one item in a list, and square brackets are a shorter way to write a list: `[app]` has one item.

Most of these settings are `docker` options you already know, written down instead of typed:

| On the command line | In Compose |
| --- | --- |
| the final `.` of `docker build` | `context` |
| `--build-arg` | `args` |
| `-t` | `image` |
| `--name` | `container_name` |
| `--label` | `labels` |
| `-e` | `environment` |
| `-p` | `ports` |
| `-v` | `volumes` |
| `--network` | `networks` |
| the command after the image | `command` |

The `environment` values tell Dispatch where to find the other services.
Compose gives each service its own name on the network, so `DB_HOST: db` means the `db` service.
In the same way, `redis://queue:6379/0` means the `queue` service, on Redis’s usual port, 6379.
`BRAINER_DB_PASSWORD` is a practice password that ContainerBrainer made for this lab.
A **project** is Compose’s word for everything one file starts, and `BRAINER_PROJECT` is this lab’s project name.

The image’s own start command is `python app.py`, which runs the API.
The worker uses the same build, image, labels, environment, and network, with `command: [python, worker.py]`.
Give the worker no published port and no `container_name`, so Compose can create several copies later.

## Add the database, queue, and shared resources

For `db`, use the image `${BRAINER_POSTGRES_IMAGE}`, the container name `${BRAINER_PROJECT}-db`, and these settings:

```yaml
environment:
  POSTGRES_DB: dispatch
  POSTGRES_USER: dispatch
  POSTGRES_PASSWORD: ${BRAINER_DB_PASSWORD}
volumes:
  - jobs:/var/lib/postgresql/data
```

Indent them under `db:`, in line with its `image` setting.
`/var/lib/postgresql/data` is the directory where PostgreSQL keeps its files.

For `queue`, use the image `${BRAINER_REDIS_IMAGE}` and the container name `${BRAINER_PROJECT}-queue`.
Attach both services to `app`, and give each the same lab label as the API.
They need no published ports, because only the API and worker use them.

Then describe the network and the volume themselves.
These lines start at the left edge, like `services`:

```yaml
networks:
  app:
    name: ${BRAINER_NETWORK}
    labels:
      io.brainer.lab: ${BRAINER_LAB}
volumes:
  jobs:
    name: ${BRAINER_VOLUME}
    labels:
      io.brainer.lab: ${BRAINER_LAB}
```

`app` and `jobs` are short names used inside this file.
Each `name` setting is the real name Docker gives the network or volume.
Mount the volume only into `db`, not into the API or worker.

When you finish, your file should have this outline, with the settings filled in under each name:

```text
services:
  api:
  worker:
  db:
  queue:
networks:
  app:
volumes:
  jobs:
```

`services`, `networks`, and `volumes` all start at the left edge.

## Understand where settings go

Compose replaces `${VARIABLE}` with a value from your terminal while reading the file.
This is called **interpolation**.
Only values listed under a service’s `environment` are then passed into that container.
A variable in your terminal is not automatically given to every service.

```figure
compose-interpolation
```

## Check the file and start everything

Run these commands in the lab’s terminal, from its workspace folder:

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail 30
```

- `config --quiet` checks the file and prints nothing if it is valid. Without `--quiet` it prints every setting, including the password.
- `up` creates and starts everything. `-d` runs it in the background, and `--build` builds the image first, which can take a few minutes.
- `ps` lists this project’s containers. You should see four, all `Up`.
- `logs` shows the last lines from every service, with the service’s name in front.

PostgreSQL needs a few seconds to set itself up.
Until then the worker logs `dependency_retry`, which means it could not connect and will try again.
The next lesson teaches Compose to wait instead.

## Follow a real job

Print the address of Dispatch’s dashboard, then open it in your browser:

```sh
echo "http://127.0.0.1:$BRAINER_PORT/"
```

The top right corner should say `Dependencies ready`.
Submit a job.
Its status should change from `queued` to `done` within a few seconds.
See the stored result, and the worker’s own record of it:

```sh
curl "http://127.0.0.1:$BRAINER_PORT/jobs"
docker compose logs --tail 5 worker
```

The job’s `normalized` result is your text in uppercase, and the worker logged `job_completed`.
Only a finished job shows that all four services work together; a running API does not.

## Stop the project without losing data

- `docker compose stop` stops the containers and keeps them. `docker compose start` starts them again.
- `docker compose down` removes the containers and the network, but keeps named volumes. `docker compose up -d` creates new containers that use the same data.
- `docker compose down --volumes` deletes the volumes too, including every job.

## If something goes wrong

Messages from `docker compose config`:

- **`found character that cannot start any token`**: the file contains a tab. Replace it with spaces.
- **`did not find expected key`** or **`mapping values are not allowed`**: a line is indented by the wrong amount, or a colon has no space after it. Look near the line number in the message, where `L8` means line 8.
- **`refers to undefined network app`** or **`undefined volume jobs`**: the declaration at the bottom of the file is missing or has a different name.
- **`additional properties 'app' not allowed`**: `networks` or `volumes` is indented under `services`. Move it to the left edge. With any other name in the quotes, that setting is misspelled.
- **`variable is not set`**: a name inside `${…}` is misspelled, or this is not the lab terminal.

Problems after the stack starts:

- **The dashboard says `Connection interrupted` or `Dependencies unavailable`**: the database may still be starting, so wait a few seconds and reload the page. If it continues, run `docker compose ps -a` and look for a service that has exited.
- **`db` has exited**: read `docker compose logs db`. `superuser password is not specified` means that `POSTGRES_PASSWORD` is missing from the `db` service.
- **Every service is running, but that message stays**: check that all four services list `networks: [app]`.
- **A job stays `queued`**: no worker is processing it. If `docker compose logs worker` shows `"event": "listening"`, that container is running the API, because the worker’s `command` is missing.

After you change the file, run `docker compose up -d` again.
Compose replaces only the containers whose settings changed.
