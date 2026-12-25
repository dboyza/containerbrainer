## What can the logs tell you?

A program running in a container still prints messages, even though you cannot see its screen.
Programs have two output channels: **standard output** for ordinary messages and **standard error** for errors and warnings.
Docker collects both, and `docker logs` shows them to you.

```figure
log-streams
```

ContainerBrainer has already started Dispatch for this lesson, so you can read its logs now:

```sh
docker logs --tail 20 --timestamps "$BRAINER_CONTAINER"
```

`--tail 20` shows only the last 20 lines, and `--timestamps` adds the time each line was written.
Adding `--follow` keeps showing new lines as they arrive.
Press Control-C to leave it; that stops the log viewer in your terminal, not Dispatch.

Remember that logs describe the past.
A line saying Dispatch is “listening” tells you it started; it does not prove it is still answering now.
To know that, make a fresh request.

## Match a request to its log line

```sh
curl --fail "http://127.0.0.1:$BRAINER_PORT/healthz"
docker logs --tail 5 "$BRAINER_CONTAINER"
```

`--fail` makes `curl` report an error if the server answers with an error code.
In the logs, look for a line like this one:

```text
172.17.0.1 - - [25/Dec/2026 03:37:51] "GET /healthz HTTP/1.1" 200 -
```

It shows where the request came from, when it arrived, and what it asked for.
The `200` near the end is the HTTP code for success.

## How a container stops

When you run `docker stop`, Docker sends the main process a **signal**, a short message that Linux delivers to a process.
The usual one is **SIGTERM**, which means “please finish up and exit.”
A well-written program notices it, closes its connections, and exits.
If the program ignores it, Docker waits a short time, normally no more than ten seconds.
It then sends **SIGKILL**, which ends the process immediately with no chance to clean up.

```figure
stop-signals
```

## Read the exit code

You have already met the **exit code**, the number a process reports when it ends.
The code and the last log lines together tell you how a program ended:

| What happened | Status | Last log lines |
| --- | --- | --- |
| It finished its work | `Exited (0)` | Its normal output |
| It was asked to stop, and did | `Exited (0)` | Its normal output |
| It crashed | Another number, often `Exited (1)` | An error message |
| It was killed by SIGKILL | `Exited (137)` | They simply end |

Be careful what you conclude from exit code 0.
It means the program finished without an error.
For a one-off task, such as the greeting you printed in your first lesson, finishing is the goal.
For a web service like Dispatch, finishing means it is no longer answering requests, even though nothing “failed.”

## See it for yourself

Dispatch handles SIGTERM, so predict which row of the table you will see.
Then stop the container and read its final state:

```sh
docker stop "$BRAINER_CONTAINER"
docker ps -a --filter "name=$BRAINER_CONTAINER"
docker inspect --format '{{.State.Running}} {{.State.ExitCode}}' "$BRAINER_CONTAINER"
docker logs --tail 5 "$BRAINER_CONTAINER"
```

`docker ps -a` should show `Exited (0)`, and `docker inspect` should print `false 0`: not running, exit code 0.
The logs are still there after the container stops.
They disappear only when the container is removed.

## Looking ahead

Inside a container, the main process has process number 1, and it is the one that receives Docker’s stop signal.
Suppose a script starts the real server in the background and then finishes.
The script was the main process, so the container stops, even though the server had started.
Keep that in mind when you choose a container’s start command in the next module.

## If something goes wrong

- **The status is `Exited (137)`**: the program was killed instead of stopped, for example by `docker kill`. Start the container, wait a second, then use `docker stop`.
- **There is no `GET /healthz` line in the logs**: the request never reached Dispatch. Check that the container is running, send the request again, and look before you stop it.
- **The line ends in `404` instead of `200`**: the address was wrong. It must end in `/healthz`.
- **`Failed to connect` from `curl`**: the container is already stopped. Run `docker start "$BRAINER_CONTAINER"`, wait a second, and try again.
- **You removed the container**: its logs went with it. Choose **Reset lab** in the terminal’s menu to begin again.
