## From numbers to decisions

A graph is only useful if it answers a question you care about.
An **alert** goes further: it watches a question continuously and tells someone when the answer is bad.
This lesson builds both for one question: “what fraction of Dispatch’s `/jobs` reads are slower than 250 ms?”

## Reading the dashboard

The supplied dashboard queries Prometheus and graphs the last three minutes.
Open it in your browser at the address printed by:

```sh
printf 'http://127.0.0.1:%s\n' "$BRAINER_PORT"
```

It has three panels: requests per second, the fraction of slow reads, and an estimated 95th percentile.
The slow-read panel is empty, because its query names a metric that does not exist.
The queries live in `dashboard.json`, which you can read and edit.

Two things to keep in mind when reading any dashboard:

- **No data is not the same as zero.** A missing line can mean nothing is being measured at all.
- **Averages hide slow requests.** A few very slow requests barely move the average, so look at the share of slow requests or at a high percentile.

## Measuring “slow” from a histogram

Dispatch publishes a latency histogram called `dispatch_http_request_duration_seconds`, which counts requests into buckets by upper limit.
It only counts `GET /jobs` reads, not health checks.
The series ending in `_bucket` with `le="0.25"` counts requests that took 0.25 s or less, and the series ending in `_count` counts all of them.
So the fraction that were **fast enough** is:

```promql
sum(rate(dispatch_http_request_duration_seconds_bucket{le="0.25"}[1m]))
/
sum(rate(dispatch_http_request_duration_seconds_count[1m]))
```

The fraction that were **too slow** is one minus that; PromQL lets you write `1 - (...)` around any expression.

- The part in braces, `{le="0.25"}`, selects one bucket. `le` stands for “less than or equal to”.
- `rate(...[1m])` looks at the last minute.
- `sum` adds the numbers from both API Pods together.

A **percentile** such as `histogram_quantile(0.95, ...)` estimates the time under which 95% of requests finished, but it is only as precise as the bucket boundaries.
When your target is an exact boundary like 250 ms, the bucket fraction above is clearer.

```figure
histogram-buckets
```

## Putting a query into dashboard.json

`dashboard.json` is a JSON file, so each query sits inside double quotes.
A double quote *within* the query must be written as `\"`, or the JSON ends early:

```json
"query": "sum(rate(example_seconds_bucket{le=\"0.5\"}[1m]))"
```

Keep the whole query on one line.
`python -m json.tool dashboard.json` prints the file if it is valid JSON, and names the line of the mistake if not.
`rules.yaml` is YAML, so the same query needs no `\` there.

## Writing the alert

```yaml
- alert: DispatchLatencyBudgetBurn
  expr: YOUR_SLOW_FRACTION > 0.1
  for: 15s
  labels:
    severity: warning
  annotations:
    summary: More than 10% of Dispatch reads exceed 250ms
    runbook: What to check first.
```

- `expr` is the condition. A comparison such as `> 0.1` returns a value only while it is true, and the alert is active while there is a value.
- `for: 15s` means the condition must hold for fifteen seconds before the alert **fires**. Until then it is **pending**. This avoids alerting on one brief spike, at the cost of noticing a little later.
- `annotations` tell whoever receives the alert what it means and where to start.

```figure
alert-states
```

This lab does not send notifications anywhere; you watch the alert’s state instead.

## Proving an alert works

An alert that has never fired has not been tested.
Load your files first, then run the rehearsal:

```sh
sh monitoring.sh
python alert-proof.py
```

`monitoring.sh` puts both files into the cluster and restarts Prometheus.
The dashboard receives its file through a mounted ConfigMap, so your panel can take up to two minutes to change.

`alert-proof.py` makes Dispatch deliberately slow (600 ms per request) and waits for your alert to really fire.
Then it restores normal speed and waits for the alert to clear.
It prints nothing until it finishes, which takes two to three minutes.
Watch the slow-read panel rise and fall in your browser meanwhile.
It restores the fast setting even if something goes wrong halfway, and saves what it saw in `alert-evidence.json`.

In that file, `failure` should show `"firing": true` with a low `good_ratio`, and `recovery` should show `"firing": false` with a ratio above 0.9.

## If something goes wrong

- **`Expecting ',' delimiter`** from `python -m json.tool`: a double quote inside the query needs a `\` before it.
- **The whole dashboard stops loading a minute or two after your edit**: `dashboard.json` is not valid JSON. Check it with `python -m json.tool dashboard.json`, fix it, and run `sh monitoring.sh` again.
- **`monitoring.sh` ends with `timed out waiting for the condition`**: Prometheus refused your files. Run `kubectl logs -l app=prometheus --tail=5` and look for `Error loading rule file patterns`. In `rules.yaml`, write `le="0.25"` with its quotation marks.
- **The slow-read panel is still empty**: wait two minutes, then compare the metric’s name with the one above, letter by letter.
- **`alert-proof.py` gives up before the alert fires**: check that `expr` measures the *slow* fraction, not the fast one, and that you ran `sh monitoring.sh` after editing.
