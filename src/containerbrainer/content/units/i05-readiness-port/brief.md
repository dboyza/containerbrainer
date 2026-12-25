## Get the API Pods ready again

Nobody can submit jobs, because the `dispatch` Service has no ready Pods to send requests to.
Find out why, and make both Pods of Deployment `dispatch` Ready again.
Everything in this incident is in namespace `dispatch`.

- You may change Deployment `dispatch`. Keep two replicas.
- Keep startup on `/startupz`, liveness on `/healthz`, and readiness on `/readyz`.
- Keep the database’s storage and its original job.
- Do not remove the probes, or make the Service send traffic to unready Pods.
- Submit a new job through the Service and confirm a worker completes it.

In your notes, record the first observation that pointed at the cause, your fix, and a check you could run after future changes to catch it.
