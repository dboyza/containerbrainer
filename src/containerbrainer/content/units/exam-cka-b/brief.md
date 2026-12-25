# Native cluster maintenance assessment

Eight tasks, each with its weight, on this lab's two-node kubeadm cluster.
Do task 3, the scheduler, first: draining and upgrading need a working scheduler.
Do task 7, the disruption budget, after the upgrade.
Use the existing nodes; do not reset, rejoin, or rebuild them.
`$BRAINER_CONTROL_PLANE` and `$BRAINER_WORKER` hold the VM names for `limactl shell`; the Kubernetes node names add a `lima-` prefix.

## 1. Upgrade the cluster to 1.37.1 (25%)

Upgrade this kubeadm cluster from 1.36.5 to 1.37.1: kubeadm, the control plane, and the kubelet on both nodes.
Finish task 3 before you start, because a drain needs a working scheduler.
Create task 7's disruption budget only after the upgrade.

- Open a shell on a node with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"` or `"$BRAINER_WORKER"`. The Kubernetes node names add a `lima-` prefix.
- In the lab terminal, `python -m containerbrainer.native stage-upgrade` copies the 1.37.1 packages into each VM, in `/tmp/brainer-$BRAINER_LAB-upgrade`. It does not install them.
- Drain each node before upgrading its kubelet, and uncordon it afterwards.
- Keep the package holds on kubeadm, kubelet, and kubectl.
- Both original nodes must end up Ready and schedulable. Do not reset, rejoin, or rebuild them.

## 2. Renew the API server certificate (10%)

Renew the API server's serving certificate on the control-plane node, signed by the existing cluster CA.
Open a shell on that node with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.
The running API server must actually serve the new certificate; a renewed file on disk is not enough.
Do not replace the CA or turn off certificate checking.

## 3. Bring back the scheduler (10%)

The scheduler's static Pod manifest was moved out of `/etc/kubernetes/manifests` to `/var/lib/brainer/maintenance-exam/kube-scheduler.yaml`.
Both folders are on the control-plane node; open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.

- Put it back so the scheduler runs again.
- Keep the other control-plane components and the kubelet running.

A new Pod must be scheduled onto a node.
Do this before tasks 1 and 7.

## 4. Allow an automation account to scale Deployments (10%)

ServiceAccount `release-operator` exists in namespace `dispatch`.
In that namespace, give it:

- `get` and `list` on Deployments;
- `get`, `patch`, and `update` on the `deployments/scale` subresource.

It must not be able to read Secrets, create Pods, or delete, patch, or update Deployments themselves.
Check with `kubectl auth can-i`.

## 5. Fix the Service selector (10%)

Service `dispatch` in namespace `dispatch` has an extra selector, `release: retired`, that no Pod matches.

- Remove it, keeping the rest of the selector and port 8080.
- The Service must send traffic to exactly the two ready API Pods.
- `trusted-client` in namespace `frontend` must get the API's real `/healthz` response through the Service.
- Do not use `publishNotReadyAddresses` or bypass the Service.

## 6. Fix a NetworkPolicy without opening it up (15%)

In namespace `dispatch`, a NetworkPolicy change has cut the API off from its Redis queue, Service `queue` on TCP port 6379.

- Restore that connection.
- Keep every other rule working as it does now, as listed below.
- Do not remove the policies or replace them with an allow-all rule.

These must stay allowed:

- requests to the API from `trusted-client` in namespace `frontend`;
- database and worker traffic;
- DNS over both TCP and UDP.

These must stay blocked:

- requests to the API from `untrusted-client` and from other namespaces;
- outgoing traffic from the API to anything except its database, its queue, and DNS.

## 7. Protect the API during maintenance (10%)

Create PodDisruptionBudget `dispatch-maintenance` in namespace `dispatch` for the two API Pods of Deployment `dispatch`.

- Select both Pods with `matchLabels`.
- With two healthy replicas, it must allow exactly one voluntary disruption.
- Keep both API replicas running and available at the end.

Create it after the task 1 upgrade.
Both API Pods run on this cluster's only worker, so during a drain they have nowhere else to go.
The budget would then stop the drain from finishing.

## 8. Keep the application working (10%)

When the exam ends, these must still be the originals, not recreated copies:

- namespace `dispatch` and both Node objects;
- ConfigMap `maintenance-sentinel` in namespace `default`;
- the job already stored in the database.

A new Dispatch job sent from `trusted-client` in namespace `frontend` must complete and be saved in PostgreSQL.
