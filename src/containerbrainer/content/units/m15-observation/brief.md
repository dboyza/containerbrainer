## Get Prometheus scraping both API Pods again

Prometheus is running, but `prometheus.yaml` keeps only a container port name that does not exist, so it scrapes nothing.

1. Find the API container’s port name, and compare it with the relabel rules.
2. Fix the port-name `keep` rule to match the real port. Keep the `app=dispatch` rule and the `pod` label.
3. Run `sh monitoring.sh` and wait for both API targets to be up.
4. In Prometheus’s web page, query `up` and `dispatch_http_requests_total`. Each should list both API Pods.
5. Make a request and find its `http_request` log line. Then run `kubectl get events` and notice what it does not tell you about that request.
6. Choose **Check work**.

Do not replace real scraping with a rule that always reports `up`.
