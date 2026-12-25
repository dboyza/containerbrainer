## Saying how reliable “reliable enough” is

Teams need a shared, measurable answer to “is the service good enough right now?”.
Three terms give it a precise shape:

- A **service level indicator (SLI)** is a measurement: the fraction of eligible events that were good.
- A **service level objective (SLO)** is the target for that measurement over a time window, such as “at least 95% good”.
- The **error budget** is what the target leaves over: with a 95% target, 5% of events may be bad.

Every SLI needs three decisions written down:

1. **Which events count?** Here: `GET /jobs` reads.
2. **What makes one good?** Here: a valid successful response within 250 ms.
3. **Over what window?** Here: one short measured sample.

With a 95% objective, 200 eligible reads may include at most ten bad ones.

```figure
error-budget
```

## Honest measurement

It is easy to make an SLI look better than reality:

- Counting only successful responses in the total hides failures.
- Dropping slow requests from the total hides slowness.
- Using health checks as the measure hides everything users actually do.

A request can succeed with HTTP 200 and still be bad because it was slow.
Readiness probes can stay green through a slowdown, because they check that the process and its dependencies respond, not how quickly users are served.

## This lab

Dispatch has been configured to wait 600 ms before answering each `GET /jobs` read.
The delay is `delay_ms` in the `dispatch-settings` ConfigMap, which `settings.yaml` defines.

The supplied `measure-slo.py` makes twenty real reads from inside the cluster, so the tunnel from your computer adds no extra time.
It records the time, status, and request ID of each read, then calculates the good fraction.
`slo.json` holds the two numbers it judges by: `objective`, 0.95, and `latency_seconds`, 0.25.

Make sure the API is ready first; otherwise the reads fail to connect and you measure an outage instead of the slowdown:

```sh
kubectl rollout status deployment/dispatch --timeout=120s
python measure-slo.py before
kubectl get configmap dispatch-settings -o yaml
kubectl logs deployment/dispatch -c api --tail=40
```

The word `before` names the measurement: this run saves `slo-before.json`, and `after` saves `slo-after.json`.
The script prints a one-line summary, which ends like this before the fix:

```text
"good": 0, "total": 20, "ratio": 0.0, "objective": 0.95, "latency_seconds": 0.25
```

None of the twenty reads was good enough, so the ratio is 0 against an objective of 0.95.

Open `slo-before.json` to see each read: `seconds` should be a little over 0.6, although every `status` is 200.
Match one `request_id` with its line in the logs.

## Fix it and measure again

The delay is read from a mounted file, which updates on its own within a minute or two.
To measure from a definite point, change the value in `settings.yaml`, apply it, restart the API, and wait for the rollout before measuring again:

```sh
python render.py settings.yaml | kubectl apply -f -
kubectl rollout restart deployment/dispatch
kubectl rollout status deployment/dispatch --timeout=120s
python measure-slo.py after
```

This time `good` should be close to 20, and `ratio` at least 0.95.

## What twenty requests can and cannot show

Twenty reads are enough to see the calculation work and a clear before-and-after difference.
They are far too few to promise a monthly reliability level.
Whenever you report an SLO result, include the sample size, the time window, where it was measured, what was excluded, and the threshold.

Real teams also alert on the **burn rate**, which is how fast the error budget is being used up.
They watch it over both a short and a long window, so a sudden outage and a slow leak are both noticed.

## If something goes wrong

- **`ratio` is still 0 after the fix**: the old Pods answered. Wait until `kubectl rollout status` says `successfully rolled out`, then measure again.
- **`ratio` is still 0 after waiting**: check the live value with `kubectl get configmap dispatch-settings -o yaml`. If `delay_ms` is still `"600"`, save `settings.yaml` and apply it again.
- **The script fails instead of printing a summary**: it could not reach the API. Check that both API Pods are `1/1` with `kubectl get pods -l app=dispatch`.
- **You cannot find a `request_id` in the logs**: each API Pod has its own log. Search both with `kubectl logs -l app=dispatch -c api --tail=-1 | grep REQUEST_ID`.
