## Reconnect the Service to its Pods

Requests to the `dispatch` Service fail, although both API Pods are ready.
Find out why, and make the Service reach exactly those two Pods again.
Everything in this incident is in namespace `dispatch`.

- Keep the Service’s name and port, the database’s storage, and the original job.
- Keep the API’s startup, liveness, and readiness probes as they are.
- Do not write EndpointSlices by hand, and do not point clients at a Pod IP instead of the Service.
- Submit a new job through the Service and confirm a worker completes it.

In your notes, record the first observation that pointed at the cause, your fix, and a check you could run to catch this after future releases.
