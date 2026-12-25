# Dispatch delivery assessment

Eight tasks, each with its weight.
Everything is in namespace `dispatch`.
Keep the stable application, its database and claim, and the job already stored in it.

## 1. Deploy the approved image by digest (15%)

Deployment `dispatch` in namespace `dispatch` must run an approved image from a private registry.
The registry and the pull Secret in the cluster already work, so leave both as they are.
The registry address is in the workspace file `registry.txt`.
The username is `learner`, and the password is in the variable `BRAINER_REGISTRY_PASSWORD`.

- Find the digest of image `dispatch:incident` in that registry.
- Set both replicas of Deployment `dispatch` to that image by digest (`REGISTRY/dispatch@sha256:...`), keeping `imagePullPolicy: Always`.

Replace `REGISTRY` with the address from `registry.txt`.
Use the password only through the variable, for example with `docker login --password-stdin`.
Never write it into files, manifests, or notes.
Leave the workspace `VERSION` file unchanged.

## 2. Fix the database password path and remove the API token (15%)

In Deployment `dispatch`, namespace `dispatch`, the API reads its database password from a file.
The environment variable `DB_PASSWORD_FILE` names that file.
The correct Secret is already mounted at `/var/run/dispatch`, with the password under key `password`.

- Point the API at the right file so its `/readyz` reports ready.
- The API never calls the Kubernetes API, so stop Kubernetes mounting a ServiceAccount token into its Pods. Set this in the Deployment's Pod template, not only on the ServiceAccount.

A new job sent through Service `dispatch` must complete and be saved.

## 3. Set worker resources (10%)

Deployment `worker` in namespace `dispatch` must run two available replicas of the existing worker, each with:

- a CPU request greater than zero, a CPU limit of at most `500m`, and the request no larger than the limit;
- a memory request of at least `32Mi`, a memory limit of at most `256Mi`, and the request no larger than the limit.

## 4. Finish a Kustomize overlay (10%)

Complete `release/overlays/production` in the workspace.

- Use a `configMapGenerator` in the overlay that merges into the base's generated ConfigMap, setting `environment` to `production` and `release` to `dispatch-approved-b`.
- Leave `release/base` unchanged so other overlays can reuse it.
- Apply the overlay with `kubectl apply -k`.

Deployment `metadata-reader` in namespace `dispatch` must use the generated ConfigMap and serve both values.

## 5. Fix the preview Deployment (15%)

Deployment `preview-api` in namespace `dispatch` must run the local image `$BRAINER_IMAGE-preview`.
That image is already loaded into the cluster.

- Run two ready replicas serving release `dispatch-preview-b`.
- Use a rolling update with `maxUnavailable: 0` and `maxSurge: 1`.
- Do not change Deployment `dispatch` for this task.

## 6. Fix the report listener (10%)

Deployment `report-listener` in namespace `dispatch` runs a Python web server that reads its port from the `PORT` environment variable.

- Set `PORT` to `8090`, keeping the same server.
- Keep Service `reports` on port 8080, with the number `8090` as its `targetPort`.

An HTTP request to `http://reports:8080/` from another Pod in the namespace must succeed.

## 7. Restore a report into its volume (10%)

Deployment `report-cache` in namespace `dispatch` mounts PersistentVolumeClaim `report-cache` at `/archive`.

- Copy the workspace file `report-backup.json`, byte for byte, to `/archive/report.json` in that volume.
- Keep the same claim, and leave `report-backup.json` unchanged.

This task also checks that the namespace, the database's claim, and the job stored in the database are still the originals.
Do not delete and recreate them.

## 8. Separate stable and preview traffic (15%)

Services `dispatch` and `preview` in namespace `dispatch` both keep port 8080.
The stable API is Deployment `dispatch`, and the preview is Deployment `preview-api` from task 5.

- Service `preview` must send traffic to exactly the ready `preview-api` Pods.
- Service `dispatch` must send traffic to exactly the ready stable API Pods.

Requests through each Service must return its own release.
