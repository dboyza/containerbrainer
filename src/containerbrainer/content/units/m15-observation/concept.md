## Three kinds of evidence

When something goes wrong in a cluster, there are three main places to look, and each answers a different question:

- **Events**: what did Kubernetes decide or notice? Scheduling failures, image pull errors, probe failures, restarts.
- **Logs**: what did the application say? Whatever the program writes to its output.
- **Metrics**: how is it behaving over time? Numbers such as request counts, error rates, and response times.

None of them replaces the others.
A Pod can be Running with healthy logs while serving every request slowly, and a broken metrics collector can make a healthy app look silent.

```figure
evidence-types
```

## Kubernetes’ own tools

These are what the CKA and CKAD exams expect you to use quickly:

```sh
kubectl get events --sort-by=.metadata.creationTimestamp
kubectl events --for deployment/dispatch
kubectl logs deployment/dispatch -c api --tail=30
kubectl logs -l app=dispatch --all-containers --prefix --tail=50
kubectl logs POD_NAME --previous
kubectl logs -f deployment/dispatch
```

- `--sort-by` puts events in time order; `kubectl events --for` shows only one object’s events.
- `-c` picks a container, and `--all-containers` shows them all.
  `--prefix` labels each line with its Pod and container.
  `-l` selects Pods by label.
- `--tail` sets how many lines to show. With `-l` you get only ten lines from each container unless you set it; `--tail=-1` means all. `--since=10m` limits how far back to look.
- `--previous` shows the logs from before the container last restarted, which is often where the crash message is.
- `-f` keeps following new lines; Control-C stops following.

Replace `POD_NAME` with a name from `kubectl get pods`.
Kubernetes keeps events for only an hour by default, so an old problem may have none left.

`kubectl top pods` and `kubectl top nodes` show current CPU and memory use.
They need the Metrics Server, which the capacity module’s labs install and this lab does not.
A later lesson in this module covers `kubectl debug`, for containers you cannot look inside.

## Dispatch’s own signals

Dispatch writes one `http_request` log line, in JSON, for each `GET /jobs`.
It records a request ID, the status, how long the request took, and which Pod served it.

Dispatch also publishes numbers at its `/metrics` address, in the format read by **Prometheus**.
Prometheus is a widely used monitoring system.
It collects numbers from each **target**, here each API Pod, on a schedule; this is called **scraping**.

Three kinds of number are worth knowing:

- A **counter** only goes up, such as the total number of requests. It resets to zero when the process restarts.
- A **gauge** goes up and down, such as the number of jobs waiting.
- A **histogram** counts observations into buckets, such as “requests faster than 0.1 s, faster than 0.25 s, faster than 0.5 s…”.

Because counters reset, you look at how fast they grow rather than their raw value.
**PromQL**, Prometheus’s query language, does this with `rate`.
`rate(dispatch_http_requests_total[2m])` is requests per second averaged over two minutes, and it copes with resets.

```figure
counter-rate
```

## Finding every Pod to scrape

Prometheus asks the Kubernetes API for Pods.
For each container port it finds, it notes facts in temporary labels whose names start with `__meta_kubernetes_`.
**Relabel rules** then decide which of them to scrape:

```yaml
relabel_configs:
- source_labels: [__meta_kubernetes_pod_label_app]
  regex: dispatch
  action: keep
- source_labels: [__meta_kubernetes_pod_container_port_name]
  regex: http
  action: keep
- source_labels: [__meta_kubernetes_pod_name]
  target_label: pod
```

- A `keep` rule drops every candidate whose `source_labels` value does not match `regex`, a text pattern. A plain word matches only itself.
- The first rule keeps Pods labeled `app=dispatch`.
- The second keeps only the container port *named* `http`, so it must match the port name in the Deployment.
- The last rule copies the Pod’s name into a `pod` label, so each Pod’s numbers stay separate.

Scraping through a Service instead would hit a different Pod each time and mix their counters together.

`up` is a special series Prometheus records for every target: 1 if the last scrape worked, 0 if it failed.
It tells you the target could be scraped, not that users are happy.

```figure
prometheus-scrape
```

## Look at Prometheus itself

Compare the port name in the Deployment with the one in `prometheus.yaml`:

```sh
kubectl get deployment dispatch -o jsonpath='{.spec.template.spec.containers[0].ports}'
cat prometheus.yaml
```

Prometheus has its own web page.
Open a tunnel to it, as you did for Dispatch in the workloads lesson:

```sh
kubectl port-forward service/prometheus 19090:9090 &
```

In your browser, `http://127.0.0.1:19090/targets` lists the targets, and `http://127.0.0.1:19090/query` runs a query.
Before your fix there are no targets, and a query for `up` returns nothing.

After editing `prometheus.yaml`, run `sh monitoring.sh`.
It loads your files into ConfigMaps and restarts Prometheus so it reads them.
The restart breaks your tunnel, so start it again with the same command.
If it reports that the port is in use, the old one is still running: stop it with `kill %1` first.
You should then see two targets marked UP, one for each API Pod.

## Follow one request

Send a request through a tunnel to Dispatch, then find its log line:

```sh
kubectl port-forward service/dispatch 18080:8080 &
curl -i http://127.0.0.1:18080/jobs
kubectl logs -l app=dispatch -c api --prefix --tail=-1 | grep REQUEST_ID
```

`curl -i` also prints the response’s headers.
Replace `REQUEST_ID` with the value of the `X-Request-ID` header.
The search matters, because the lab runs a client that requests `/jobs` several times a second.
`--prefix` shows which Pod wrote the line.
When you finish, `jobs` lists the tunnels still running, each with a number.
Stop one with `kill %` and its number, such as `kill %1`.

## If something goes wrong

- **`error: Metrics API not available`** from `kubectl top`: expected in this lab, which has no Metrics Server.
- **`previous terminated container … not found`**: the container has not restarted, so there are no earlier logs to show.
- **`monitoring.sh` ends with `timed out waiting for the condition`**: Prometheus could not start, usually because of a mistake in your file. Run `kubectl logs -l app=prometheus --tail=5`. The `Error loading config` line names the line number.
- **There are still no targets**: check that the `regex` is exactly the port’s name, then run `sh monitoring.sh` again. Prometheus does not read your workspace file directly.
- **The browser cannot open port 19090**, or the terminal says **`lost connection to pod`**: the tunnel has ended. Start `kubectl port-forward` again.
