## Get the workers finishing jobs again

Users can submit jobs, but no results come back, because the workers keep restarting.
Find out why, and fix the cause in Deployment `worker`.
Everything in this incident is in namespace `dispatch`.

- Run two workers that stay up without restarting and finish new jobs. They must keep their 80 MiB of data in memory.
- The agreed budget for each worker is a memory limit between 128 and 256 MiB. It also needs a memory request above zero and no larger than the limit.
- Keep the application code, the worker’s command, the database’s storage, and the original job.
- Do not remove the limit or delete the workload.

In your notes, record the first observation that pointed at the cause, your fix, and a check you could run to catch this after future budget changes.
