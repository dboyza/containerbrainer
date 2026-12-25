# Workload and runtime security assessment

Eight tasks, each with its weight, on this lab's two-node kubeadm cluster.
Use the existing nodes; do not reset, rejoin, or rebuild them.
`$BRAINER_CONTROL_PLANE` and `$BRAINER_WORKER` hold the VM names for `limactl shell`; the Kubernetes node names add a `lima-` prefix.
Keep the namespace `dispatch`, both Node objects, the `maintenance-sentinel` ConfigMap, and the stored job, and keep Dispatch processing jobs.

## 1. Give the processing containers seccomp filters (10%)

Deployments `processor` and `intake` in namespace `processing` run without a seccomp filter.
Their manifest is `processing.yaml` in your workspace, and the profile to use is `profiles/no-chmod.json`.

- Install the profile on both nodes, in the folder where the kubelet finds Localhost profiles, so Pods can refer to it as `profiles/no-chmod.json`.
- Run the `processor` container with that profile, and keep it processing documents.
- Run the `intake` container with the runtime's default profile.

`$BRAINER_CONTROL_PLANE` and `$BRAINER_WORKER` hold the VM names for `limactl shell`.
The manifest contains `${BRAINER_IMAGE}`; apply it with `python render.py processing.yaml | kubectl apply -f -`, which fills that in.

## 2. Sandbox the template preview with gVisor (15%)

Deployment `template-preview` in namespace `untrusted` must run in a gVisor sandbox.
gVisor is installed on both nodes, but containerd does not use it yet.
Open a shell on the worker with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`.

- Register the `runsc` runtime handler in containerd on the worker.
- Label the worker `sandbox.brainer.io/gvisor=true`. Its Kubernetes node name is `lima-` followed by the value of `$BRAINER_WORKER`.
- Create a RuntimeClass named `gvisor` for `runsc` that schedules only onto nodes with that label.
- Run `template-preview` with it; it must still serve on port 8000.

The Deployment's manifest is `untrusted.yaml` in your workspace.
Apply it with `python render.py untrusted.yaml | kubectl apply -f -`.

## 3. Detect shells in application containers (15%)

Falco is installed on the worker, with a systemd service named `falco` that is not running.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`.

- Write a rule in `/etc/falco/rules.d/brainer.yaml` that alerts when a shell starts in a container. The alert must name the namespace and the Pod.
- Cover containers in every application namespace.
- Run the `falco` service, and make it start at boot too.

## 4. Contain the compromised workload (15%)

One workload in this cluster keeps starting shells, reads Secrets in namespace `dispatch`, and probes the metadata address `169.254.169.254`.

- Write it into `finding.txt` in your workspace as `NAMESPACE/NAME`, where `NAME` is its Deployment or its Pod. Put nothing else in that file.
- Revoke its access to Secrets in `dispatch`.
- Block all network traffic to and from its Pod, including DNS, the Kubernetes API, and the metadata address.
- Keep the original Pod running for examination. Do not delete, restart, or relabel it.

## 5. Find the changed replica and make the uploader immutable (15%)

Deployment `uploader` in namespace `uploads` has three replicas.
One of them had its files changed while running.

- Write that replica's Pod name into `tampered-pod.txt` in your workspace. Put nothing else in that file.
- Give the uploader a read-only root filesystem and no privilege escalation.
- Give it writable volumes only for `/tmp` and `/var/cache/uploads`.

At the end, three replicas must run with the new settings, still as root, and uploads must still be cached.
The changed Pod must no longer be running.
The manifest is `uploads.yaml` in your workspace; apply it with `python render.py uploads.yaml | kubectl apply -f -`.

This task also checks that these are still the originals, so do not delete and recreate them:

- namespace `dispatch` and both Node objects;
- ConfigMap `maintenance-sentinel` in namespace `default`;
- the job already stored in the database.

## 6. Tidy the reports namespace's identities (10%)

Namespace `reports` holds Deployments `report-builder` and `report-viewer`; keep both running.
Their manifest is `reports.yaml` in your workspace; apply it with `python render.py reports.yaml | kubectl apply -f -`.

- The `default` ServiceAccount must mount no token and hold no permissions. `report-viewer` uses it, so its running Pod must have no token either.
- No long-lived token Secret may remain in `reports`.
- `report-builder` must run as a new ServiceAccount, also named `report-builder`. It may only `get` the ConfigMap `report-settings`.

This task also checks that Dispatch still works: a new job sent from the frontend must complete.

## 7. Shrink the worker's footprint (10%)

The worker runs more than a Kubernetes node needs.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`.

- Stop the service that serves files to the whole network, and make sure it cannot start again.
- Besides your own VM account, one other account can use `sudo` without a password. Retire it: it must have no login shell and no `sudo` rights.

Leave these alone: the kubelet, containerd, SSH, Falco, your own account, and the practice metadata service on `169.254.169.254`.

## 8. Encrypt Pod traffic between nodes (10%)

Pod traffic between the two nodes is not encrypted.
Enable WireGuard in Calico so that it is.
Dispatch must keep processing jobs.
