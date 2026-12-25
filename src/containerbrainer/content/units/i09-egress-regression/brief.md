## Restore Dispatch without opening up the network

Requests to Dispatch fail, and jobs do not finish.
Find out which connections are blocked by mistake, and allow them again without weakening the network boundary.
The policies to repair are in namespace `dispatch`.

- The Understand section lists which paths must work and which must stay blocked. All of them are checked.
- Keep the default-deny policy, the namespace, the database’s storage, and its stored job.
- Change only NetworkPolicies. The permissions, Pod security settings, and workloads are not part of the problem.
- A new job from `trusted-client` in namespace `frontend` must complete and be saved in PostgreSQL.

In your notes, record the observation that revealed each blocked path, and why one successful connection was not enough evidence.
