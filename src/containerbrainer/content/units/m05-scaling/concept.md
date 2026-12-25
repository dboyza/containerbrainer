## Run two workers for the same queue

The whole of Dispatch is already running in this lab, with one worker.
If jobs arrive faster than one worker can finish them, they wait in the queue.
Adding a second worker shares the work.

Each running copy of a service is called a **replica**.
Every replica uses the same image and the same settings, so both workers use the same database and queue:

```sh
docker compose up -d --scale worker=2
docker compose ps worker
docker compose logs --tail 20 worker
```

There should now be two running worker containers.
Keep `--scale worker=2` whenever you run `docker compose up` in this lab.
Without it, Compose goes back to the number in the file, which is one worker.

A fixed `container_name` would prevent this because two containers cannot have the same name.
Let Compose choose their names and keep the lab label on both.

What stops both workers taking the same job?
A worker **locks** a job in the database before it starts, and the other worker skips any job that is locked.

```figure
worker-replicas
```

This protects the jobs table, but nothing outside the database.
Suppose a job charged a customer’s card, and its worker crashed before recording the result.
Another worker would run the job again, and the card would be charged twice.
Applications like that need extra protection of their own.

## Follow the workers’ results

Print the dashboard’s address with `echo "http://127.0.0.1:$BRAINER_PORT/"`, open it, and submit several jobs.
When a job is `done`, a short ID appears after the job’s own ID.
It is the container ID of the worker that finished the job, so you can match it in `docker ps`.

One worker may finish several jobs in a row; Dispatch does not promise to share them equally.

## Run an occasional tool

The prepared file also describes a small tool named `inspect`, which did not start with the others:

```sh
docker compose --profile tools run --rm inspect
```

A **profile** is a label for services that start only when you ask for them.
`--profile tools` selects the ones labeled `tools`, `run` starts one service once, and `--rm` removes its container afterward.
This tool looks up the name `db` on Dispatch’s network and prints the address it finds.

## Practice a database backup

In the last module you stopped Dispatch before copying its SQLite file.
PostgreSQL can make a safe backup while it runs, using its own tool, `pg_dump`.
The result is a **logical backup**: a file of instructions that build the same tables and data again.
The instructions are written in **SQL**, the language databases understand.

First submit a job with a title you will recognize and wait until it is `done`, then run:

```sh
docker compose exec -T db pg_dump -U dispatch -d dispatch > backup.sql
docker compose exec -T db createdb -U dispatch restored
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U dispatch -d restored < backup.sql
docker compose exec -T db psql -U dispatch -d restored -c 'SELECT id, title, status FROM jobs;'
```

`docker compose exec` works like `docker exec`, but takes a service name, here `db`.
`-T` turns off its terminal features, so that files pass through unchanged.
In all four commands, `-U dispatch` is the database user and `-d` names a database.

1. `pg_dump` writes the backup, and `>` saves it as `backup.sql` in your workspace.
2. `createdb` creates a new, empty database named `restored`, beside the live one, `dispatch`.
3. `psql` runs SQL, and `<` gives it your backup file as input. `ON_ERROR_STOP=1` makes it stop at the first error. The line `COPY 1` means that one job was restored; your number may be higher.
4. The last command lists the jobs in the restored copy. Find the one you submitted.

```figure
pg-dump-restore
```

Dispatch keeps using `dispatch`; `restored` exists only to test the backup.
Never remove `dispatch` to make a restore command work.
Check work does not test this backup, but the next module’s mission asks you to make one on your own.

Scale only the worker in this lab.
Two database servers cannot simply share one set of files, so running several needs a different design.

## If something goes wrong

- **Only one worker is running**: a later `docker compose up` left out `--scale worker=2`. Run the first command in this lesson again.
- **`Docker requires each container to have a unique name`**: the worker has a `container_name`. Remove that line from the file.
- **`database "restored" does not exist`**: run the `createdb` command before the restore.
- **`relation "jobs" already exists`**: you restored into a database that already has the data. Remove only the practice copy, then create and restore it again:

```sh
docker compose exec -T db dropdb -U dispatch restored
docker compose exec -T db createdb -U dispatch restored
```

- **Your job is missing from the restored copy**: the backup holds only what existed when `pg_dump` ran. Submit the job, wait for it to finish, then make a new backup.
