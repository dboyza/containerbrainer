## Restore Dispatch across network, DNS, and storage

Diagnose and fix the worker’s forwarding setting, the trusted frontend’s DNS settings, and the database’s placement.
Then prove four things:

1. A frontend request reaches an API Pod IP across nodes.
2. A new Service name resolves and routes.
3. The original database volume and data are in use.
4. A new job completes.

Do not rebuild the cluster or replace the database.

Create `infrastructure-handoff.md` with the symptoms, what you suspected, what you observed, what you changed, and how you proved the data survived.
Then compare it with `handoff-rubric.md` in the workspace.
