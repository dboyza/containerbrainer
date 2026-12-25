## Three health questions, three probes

Kubernetes can check on a container regularly and act on the answer.
Each check is called a **probe**, and there are three kinds, each asking a different question:

| Probe | Question | If it fails |
| --- | --- | --- |
| **startup** | Has the app finished starting? | Keep waiting, up to a limit; then restart the container. The other probes do not run until this one succeeds. |
| **liveness** | Is the process stuck beyond saving? | Restart the container. |
| **readiness** | Should this Pod get traffic right now? | Remove the Pod from its Services’ endpoints until it passes again. Nothing is restarted. |

You have relied on readiness since module 7: it decides the `1/1` in the READY column.

Dispatch offers one address for each question:

- `/startupz` succeeds once Dispatch has finished warming up. In this lab that takes twelve seconds.
- `/healthz` succeeds whenever the process can answer at all, without checking the database or queue.
- `/readyz` succeeds only when Dispatch has warmed up *and* can reach PostgreSQL and Redis.

The classic mistake is using a dependency check such as `/readyz` for liveness.
If the database goes down, every API Pod fails liveness and restarts over and over, and none of that fixes the database.
Readiness is the right place for dependency checks.
The Pods stop receiving traffic, then come back by themselves when the database recovers.

```figure
probe-roles
```

## Watch the restart loop

This lab’s starter makes that mistake.
Its liveness probe uses `/readyz`, which fails during the twelve-second warmup, so each container is restarted before it can finish starting.

```sh
kubectl get pods -l app=dispatch,track=stable -w
```

The label `track=stable` is new: it marks the main copies of the API, and a later lesson adds a second track.
Watch the RESTARTS number climb, then press Control-C.
READY may show `1/1` for a moment, because the starter’s readiness probe asks `/healthz`, which is too easy to pass.
Now look for the reason:

```sh
kubectl describe pods -l app=dispatch,track=stable --show-events
kubectl logs deployment/dispatch -c api --previous
```

The status may change to `CrashLoopBackOff`: after several restarts, Kubernetes waits longer before each new try.

`describe` leaves out events when it describes several Pods at once, so `--show-events` asks for them.
Look for `Liveness probe failed: HTTP probe failed with statuscode: 503`.
503 means “not available”, and it is what `/readyz` answers while Dispatch is warming up.

`--previous` shows the log of the container that ran before the last restart.
Its last line should be this one:

```text
{"event": "terminating", "signal": 15}
```

Signal 15 is SIGTERM.
So Dispatch did not crash: Kubernetes stopped it because the liveness check failed.

## Probe settings

Here are three probes for a different application, one that takes up to 40 seconds to start:

```yaml
startupProbe:
  httpGet:
    path: /started
    port: 9000
  periodSeconds: 5
  failureThreshold: 10
livenessProbe:
  httpGet:
    path: /alive
    port: 9000
  periodSeconds: 5
  failureThreshold: 3
readinessProbe:
  httpGet:
    path: /ready
    port: 9000
  periodSeconds: 2
```

- `periodSeconds` is how often the probe runs.
- `failureThreshold` is how many failures in a row count as failed.
- `timeoutSeconds` is how long one attempt may take. The default is one second.
- `initialDelaySeconds` waits before the first attempt. With a startup probe you rarely need it.

A startup probe’s **budget** is `periodSeconds × failureThreshold`: here 5 × 10 = 50 seconds to finish starting.
Set it from how long the app really takes, with some margin.

All three probes belong to the container, at the same indentation as its `image`.
The starter already has a `livenessProbe` and a `readinessProbe`: change those in place, and add only the `startupProbe`.
If a key appears twice in the same block of YAML, many tools silently keep only the last one.

Also raise the starter’s liveness `failureThreshold` from 1 to 3, so one slow answer does not restart a healthy container.

Besides `httpGet`, a probe can use `exec` to run a command in the container, where exit code 0 means success.
It can also use `tcpSocket`, which only checks that a port accepts connections.

After editing, apply the file and wait:

```sh
sh run.sh
kubectl rollout status deployment/dispatch --timeout=150s
kubectl get pods -l app=dispatch,track=stable
```

You should see two Pods with `1/1` and no restarts.
An old Pod may still be listed for a few seconds while it stops.

To see readiness do its job, take the database away for a moment:

```sh
kubectl scale statefulset db --replicas=0
kubectl get pods -l app=dispatch,track=stable -w
```

Within a few seconds both Pods change to `0/1`, but RESTARTS stays at 0.
Press Control-C, then bring the database back and watch them recover:

```sh
kubectl scale statefulset db --replicas=1
kubectl get pods -l app=dispatch,track=stable -w
```

## Stopping gracefully

When a Pod is deleted, Kubernetes sends its containers SIGTERM, the request to stop that you met in module 1.
It waits up to `terminationGracePeriodSeconds`, 30 by default and 20 in this lab, then kills whatever is still running.
A process that handles SIGTERM can finish its current work first.

The workspace’s `termination-proof.py` starts a separate, throwaway Dispatch Pod, stops it, and checks that it exited cleanly.
Your two real API Pods are not interrupted.

```sh
python termination-proof.py
kubectl logs termination-proof
kubectl get pod termination-proof
```

The Pod’s status should be `Completed`, which means its process ended with exit code 0.

## If something goes wrong

- **RESTARTS still climbs after your edit**: the startup probe runs out of budget before the twelve-second warmup ends, or liveness still uses `/readyz`. Compare each path and multiply `periodSeconds` by `failureThreshold`.
- **The Pods stay at `0/1` but do not restart**: readiness is failing. Check its path, then check that `kubectl get pods` shows `db-0` and the `queue` Pod running.
- **`rollout status` ends with `timed out waiting for the condition`**: the new Pods never became ready. Run `kubectl get pods`, and describe the newest Dispatch Pod by name.
- **`previous terminated container "api" in pod … not found`**: that container has never restarted, so it has no earlier log. After the repair, this is good news.
