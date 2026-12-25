## Get jobs finishing again

Users can submit jobs, but the jobs never finish.
Find out why the workers are not completing them, then fix the cause.

- The services are defined in `compose.yaml` in your workspace. Make your change there, not inside a running container.
- Keep the existing PostgreSQL volume and its data.
- Keep the database and queue private, and the API on `127.0.0.1:$BRAINER_PORT`.
- Finish with two workers running. The file does not set that number, so ask for it each time with `--scale worker=2`.
- Submit a new job and confirm a worker finishes it and its result is saved.

In your notes, record the symptom, the evidence that pointed to the cause, your fix, and how you confirmed it.
Explain why resetting the database would have been the wrong move.
