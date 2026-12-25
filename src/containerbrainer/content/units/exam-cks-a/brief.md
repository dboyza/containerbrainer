# Cluster and system hardening assessment

Eight tasks, each with its weight, on this lab's two-node kubeadm cluster.
Use the existing nodes; do not reset, rejoin, or rebuild them.
`$BRAINER_CONTROL_PLANE` and `$BRAINER_WORKER` hold the VM names for `limactl shell`; the Kubernetes node names add a `lima-` prefix.
Keep the namespace `dispatch`, both Node objects, the `maintenance-sentinel` ConfigMap, and the stored job, and keep Dispatch processing jobs.

## 1. Fix the worker's kubelet benchmark findings (15%)

kube-bench reports checks 4.2.1 and 4.2.2 as failing on the worker.
It is installed there; run it with `--benchmark cis-1.12`.
Open a shell on the worker with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`.

- Make the worker's kubelet refuse anonymous requests.
- Make it authorize requests through the API server.
- Make sure the running kubelet uses the new settings.

## 2. Restrict anonymous access to the API server (10%)

Callers without credentials can read objects in the cluster.
The API server runs on the control-plane node; open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.

- Remove whatever grants anonymous callers access. Leave the built-in bindings whose names start with `system:` or `kubeadm:`.
- Configure the API server so requests without credentials are refused with 401, except for `/livez`, `/readyz`, and `/healthz`.

## 3. Trim the CI deployer's access (10%)

ServiceAccount `deployer` in namespace `ci` holds `cluster-admin`.
It needs only to `get`, `list`, `watch`, `patch`, and `update` Deployments in namespace `dispatch`.
Give it exactly that, and remove the cluster-wide grant.

## 4. Confine the document processor with AppArmor (15%)

Deployment `processor` in namespace `processing` runs as root with no AppArmor profile.
The profile `brainer-processor` is in your workspace, and so is the Deployment's manifest, `processing.yaml`.

- Install the profile as `/etc/apparmor.d/brainer-processor` on both nodes, so it also survives a reboot, and load it in enforce mode.
- Run the processor under it, still as root, and keep it processing documents.

`$BRAINER_CONTROL_PLANE` and `$BRAINER_WORKER` hold the VM names for `limactl shell`.
The manifest contains `${BRAINER_IMAGE}`; apply it with `python render.py processing.yaml | kubectl apply -f -`, which fills that in.

## 5. Encrypt Secrets at rest (15%)

The API server stores Secrets in etcd without encryption.
It runs on the control-plane node; open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.

- Configure it to encrypt Secrets with `aescbc`, `aesgcm`, or `secretbox`, keeping `identity` last.
- Make sure every existing Secret in namespaces `dispatch` and `frontend` is stored encrypted.

This task also checks that these are still the originals, so do not delete and recreate them:

- namespace `dispatch` and both Node objects;
- ConfigMap `maintenance-sentinel` in namespace `default`;
- the job already stored in the database.

## 6. Keep frontend Pods away from node endpoints (10%)

Pods in namespace `frontend` can reach the node metadata address `169.254.169.254` and port 10250 on both nodes.

- Allow every Pod in `frontend` only DNS and the Dispatch API on port 8080, using the workspace file `frontend-egress.yaml`.
- Leave the metadata service itself running on the nodes.

Dispatch must keep working: `trusted-client` in namespace `frontend` must still submit jobs that complete.

## 7. Verify the staged binaries (10%)

`/opt/brainer/staged` on the control-plane node holds `kubeadm`, `kubelet`, and `kubectl`.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.
Official SHA-512 checksums are in your workspace's `release-checksums` folder.

- Delete every staged binary that does not match, and keep those that do.
- Leave no other files in the staged folder.
- Do not change the installed binaries in `/usr/bin` on either node.

## 8. Turn on audit logging and find a Secret reader (15%)

Enable auditing in the API server on the control-plane node.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.

- Use a policy that records every request for Secrets at `Metadata` level, and never with request or response bodies. The workspace file `audit-policy.yaml` is a draft that records too much.
- Write the log to a file with `--audit-log-path`. Use the same path inside the API server's container and on the node.
- Set `--audit-log-maxage` and `--audit-log-maxbackup`. Write every flag as `--flag=value`.

Something reads the `dispatch-database` Secret in namespace `dispatch` every 20 seconds.
Write its full username, exactly as the audit log shows it, into `finding.txt` in your workspace.
Put nothing else in that file.
You only need to identify the reader; do not stop it.
