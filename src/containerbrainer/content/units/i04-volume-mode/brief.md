## Let Dispatch save jobs again

Users can list existing jobs, but every new job they submit is refused.
Find out why, then fix the cause.

Dispatch keeps its jobs in the file `jobs.db`, on the named volume `$BRAINER_VOLUME`, mounted at `/data` in the API’s container.

- Keep the original named volume and the original job.
- Keep the API running as user 10001.
- Keep `jobs.db` owned by user 10001, and do not let its group or everyone else write to it.
- Do not replace the database with a new empty one.
- You may use a short-lived maintenance container on the same volume, as in the permissions lesson.
- Confirm that a new job saves and the original job is still listed.

In your notes, record the symptom, the evidence that pointed to the cause, your fix, and how you confirmed it.
