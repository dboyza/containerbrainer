# Native cluster operations assessment

Eight tasks, each with its weight, on this lab's two-node kubeadm cluster.
Use the existing nodes; do not reset, rejoin, or rebuild them.
`$BRAINER_CONTROL_PLANE` and `$BRAINER_WORKER` hold the VM names for `limactl shell`; the Kubernetes node names add a `lima-` prefix.

## 1. Back up etcd (15%)

On the control-plane node, save a snapshot of the running etcd to `/var/lib/etcd/operations-a.db`.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.
`etcdctl` and `etcdutl` are inside the etcd container, not on the node itself.

- Connect with TLS, using etcd's CA, certificate, and key from `/etc/kubernetes/pki/etcd`.
- Check the file with `etcdutl snapshot status`.
- Do not stop etcd or the API server.

## 2. Create a limited observer role (10%)

ServiceAccount `incident-observer` already exists in namespace `dispatch`.
In that namespace, give it:

- `get`, `list`, and `watch` on Pods;
- `get` on Pod logs (`pods/log`).

It must not be able to read Secrets, create or delete Pods, or update Deployments.
Check with `kubectl auth can-i`.

## 3. Fix DNS for the frontend (10%)

Deployment `trusted-client` in namespace `frontend` can no longer resolve `dispatch.dispatch.svc.cluster.local`.
Its DNS policy was changed.
Make it use the cluster's DNS again, keeping the same container and command.

## 4. Move the database back to its volume (15%)

StatefulSet `db` in namespace `dispatch` cannot start.
Its node selector names a node that does not exist, and its data lives on a local volume on the worker.

- Change the node selector so `db-0` runs on the worker. Its Kubernetes node name is `lima-` followed by the value of `$BRAINER_WORKER`.
- The worker has the taint `brainer.io/batch=true:NoSchedule`. Keep the taint, and add a toleration to the database instead.
- Keep the existing claim and volume.

This task also checks that these are still the originals, so do not delete and recreate them:

- namespace `dispatch` and both Node objects;
- ConfigMap `maintenance-sentinel` in namespace `default`;
- the job already stored in the database.

## 5. Run an agent on every node (10%)

Create DaemonSet `node-observer` in namespace `dispatch` with one ready Pod on each of the two nodes.

- Use the Dispatch image, `$BRAINER_IMAGE`, with `imagePullPolicy: Never`.
- Make a long-lived Python process the container's main process, for example `python -c "import time; time.sleep(86400)"`. Start it as `python`, not `python3`, and not through a shell.
- Add tolerations so it also runs on the control-plane node and the tainted worker. Do not remove any taints.
- Namespace `dispatch` enforces the `restricted` Pod Security level, so the Pod needs a matching security context. Check the DaemonSet's events if no Pods appear.

## 6. Place the batch audit on the batch worker (10%)

Fix Deployment `batch-audit` in namespace `dispatch` so it has one available replica on the worker.

- Use a node selector for the worker's label `brainer.io/pool=batch`, not `nodeName`.
- Add a toleration for the taint `brainer.io/batch=true:NoSchedule` that names both its key and its effect.
- Keep the worker's label and taint.

## 7. Install a Helm chart with a value override (10%)

Install the workspace chart `ops-chart` as release `operations-report` in namespace `dispatch`, setting its environment value to `production`.
The release must show as deployed, and the running app must return `production` from `/environment` on port 8080.

## 8. Restore traffic between the nodes (20%)

IP forwarding has been switched off on the worker, so Pods on the control plane cannot reach Pods on the worker.
Open a shell on the worker with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`.

- Turn it back on, without replacing the node or removing the network plugin.
- Keep the existing NetworkPolicies and application components.

Deployment `trusted-client` in namespace `frontend` runs on the control-plane node.
It must reach Service `dispatch` in namespace `dispatch` by name, and a new Dispatch job must complete and be saved.
That also needs working DNS and a running database, so finish tasks 3 and 4 as well.
