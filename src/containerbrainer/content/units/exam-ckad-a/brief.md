# Dispatch release assessment

Eight tasks, each with its weight.
Everything is in namespace `dispatch`, in the kind cluster named by `$BRAINER_CLUSTER`.
Keep the existing application code, the database and its claim, and the job already stored in it.

## 1. Build and run the release image (20%)

Deployment `dispatch` in namespace `dispatch` must run a new release of the API.
The workspace `VERSION` file already says `dispatch-exam-a`; keep it and the application code as they are.

- Fix the workspace `Dockerfile` so the image starts the API normally and runs it as a non-root user.
- Build the image. The `Dockerfile` takes its starting image from the build argument `BASE_IMAGE`; use `$BRAINER_PYTHON_IMAGE`.
- Load the image into this lab's kind cluster, `$BRAINER_CLUSTER`.
- Run two replicas of Deployment `dispatch` from it.

The Deployment uses the tag `$BRAINER_IMAGE` now.
You may use a new tag, or rebuild that tag and restart the Deployment.

## 2. Configure the release from a ConfigMap (10%)

Both API replicas of Deployment `dispatch` must report environment `assessment` and banner `Dispatch release accepted` from their `/config` endpoint on port 8080.

- The API reads the environment from an environment variable and the banner from a mounted file. Both come from ConfigMap `dispatch-settings` in namespace `dispatch`.
- Change the configuration, not the application code.

## 3. Configure health probes (15%)

Set these probes on the `api` container of Deployment `dispatch` in namespace `dispatch`, all on port 8080:

- a startup probe on `/startupz` that allows at least 30 seconds before failing (`failureThreshold` × `periodSeconds` ≥ 30);
- a liveness probe on `/healthz`;
- a readiness probe on `/readyz`.

Both replicas must finish starting up and report ready.

## 4. Schedule a release audit (10%)

Update CronJob `release-audit` in namespace `dispatch`:

- run at 02:17 every day, with `timeZone` set to UTC;
- never run two audits at the same time;
- not suspended.

Then create Job `release-audit-proof` from the CronJob.
It must complete successfully, and its log must show release `dispatch-exam-a`.
The audit asks Service `dispatch` which release is running, so create this Job after you finish tasks 1 and 5.

## 5. Fix the Service (15%)

Requests to Service `dispatch` in namespace `dispatch` do not reach the API.
The Service must keep port 8080 and send traffic to exactly the two ready API Pods.

- A new job submitted through the Service must be processed by a worker and saved in PostgreSQL.
- Do not bypass the Service or make it include Pods that are not ready.

## 6. Give the reporter persistent storage (10%)

Deployment `reporter` in namespace `dispatch` mounts an `emptyDir` at `/archive`.

- Mount the existing PersistentVolumeClaim `reports` at `/archive` instead.
- Keep one running reporter, and keep the same claim; do not create a new one.

A file written to `/archive` must be readable by another Pod that mounts the same claim.

This task also checks that the namespace, the database's claim, and the job stored in the database are still the originals.
Do not delete and recreate them.

## 7. Create a Pod with an init container and a log sidecar (10%)

In namespace `dispatch`, create Pod `audit-tail` with an `emptyDir` volume mounted at `/shared` in all three containers.
Use the Dispatch image, `$BRAINER_IMAGE`, with `imagePullPolicy: Never`.
It includes Python, which grading runs inside `producer`.

- init container `seed` writes the line `release audit ready` to `/shared/events`, then exits successfully;
- container `producer` appends the line `dispatch-exam-a` to `/shared/events` and keeps running;
- container `tailer` prints `/shared/events` to its log, including lines added later, and keeps running.

Grading appends a new line through `producer` and expects it to appear in the `tailer` log.

## 8. Restrict access with a NetworkPolicy (10%)

In namespace `dispatch`, only Pods labeled `role: audit-reader` may connect to the `audit-target` Pods on TCP port 8080.

- The existing `audit-reader` Pod must still connect, and the `audit-outsider` Pod must be blocked.
- Keep Deployments `audit-target`, `audit-reader`, and `audit-outsider` running, and do not change their labels or commands.
- You may change or replace the NetworkPolicy that covers `audit-target` now. Leave any other policies as they are.
