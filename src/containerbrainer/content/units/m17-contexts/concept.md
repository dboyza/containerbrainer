## Two layers of container security

This lesson connects two separate controls:

- **Pod Security Admission** decides whether a Pod is *allowed to be created* at all, based on rules set for its namespace.
- **Security contexts** are the settings on the Pod and its containers that actually *restrict the running process*.

```figure
admission-vs-context
```

## Pod Security Admission

Kubernetes has three built-in **Pod Security Standards**:

- **Privileged**: no restrictions.
- **Baseline**: blocks the most dangerous settings, such as privileged containers and using the host’s network.
- **Restricted**: also requires running as non-root, dropping all capabilities, a seccomp profile, and no privilege escalation.

You choose a standard per namespace with labels:

```yaml
metadata:
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: v1.37
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/warn-version: v1.37
```

- `enforce` rejects Pods that break the standard.
- `warn` accepts them but shows a warning to whoever created them.
- `audit` records them in the cluster’s audit log, if one is set up (this lab does not collect one).
- The `-version` labels pin the rules to a Kubernetes version, so a cluster upgrade does not quietly change them.

You can set these with `kubectl label namespace NAME pod-security.kubernetes.io/enforce=restricted --overwrite`.

Admission only checks Pods when they are created.
Tightening a namespace does not evict Pods already running, so you also have to fix the workload and roll it out.
When you apply the stricter label, kubectl warns you, for example “existing pods in namespace "dispatch" violate the new PodSecurity enforce level”.
Those Pods keep running until they are replaced.
If one is deleted before you fix the Deployment, its replacement is refused.

## Security contexts

```yaml
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 12000
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: report
    image: your-tested-image
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: [ALL]
```

- The Pod-level `securityContext` sets defaults for every container; the container-level one applies to that container.
- `runAsNonRoot: true` refuses to start the container as root; `runAsUser` picks the exact user number.
- `seccompProfile` limits which **system calls**, the requests a program makes to the Linux kernel, the process may use. `RuntimeDefault` is the container runtime’s standard filter.
- `allowPrivilegeEscalation: false` stops the process gaining more privileges later.
- `capabilities.drop: [ALL]` removes root’s special powers, as in the Docker hardening lesson. An `add` list gives named ones back, so Restricted allows almost nothing there.
- `readOnlyRootFilesystem: true` makes the container’s own files unchangeable. It is extra hardening, not required by Restricted.
- `fsGroup` at Pod level gives a group access to mounted volumes, so a non-root process can write to them.

An application that needs to write somewhere needs a writable volume there.
Dispatch writes temporary files to an `emptyDir` at `/tmp`; Redis and PostgreSQL have their own writable data directories.

## This lab

`admission.yaml` holds the namespace and its labels, and `platform.yaml` holds the API Deployment.
In the API’s Pod template, the Pod-level settings are already right.
The container-level `securityContext` is the part to fix, including an `add` list that gives a capability back.

Apply the label first, then the workload, and wait for the new Pods:

```sh
python render.py admission.yaml | kubectl apply -f -
python render.py platform.yaml | kubectl apply -f -
kubectl rollout status deployment/dispatch --timeout=120s
```

Changing the Pod template starts a rollout by itself, so you do not need a separate restart.

## Testing both layers

A server dry run sends a Pod to admission without creating it:

```sh
kubectl run probe --image=busybox --dry-run=server
```

This Pod sets no security context, so Restricted refuses it.
The message starts with `pods "probe" is forbidden: violates PodSecurity "restricted:v1.37"`, then lists every setting that is missing.
Run it before your fix too: Baseline accepts the same Pod, with a warning.

To see the running process’s real limits, ask the kernel:

```sh
kubectl exec deployment/dispatch -c api -- grep -E 'CapBnd|NoNewPrivs|Seccomp:' /proc/1/status
```

- `CapBnd` lists the capabilities the process could ever have, as a number. All zeros means none.
- `NoNewPrivs` is 1 when it cannot gain privileges.
- `Seccomp` is 2 when a filter is active.

Check work uses a dry run to confirm a compliant Pod is accepted and one that allows privilege escalation is rejected.
It also reads the running API process’s real restrictions from `/proc`.
These are its user ID, its capabilities, its no-new-privileges and seccomp status, and whether the root filesystem is read-only.
Then it submits a real job to make sure nothing broke.

## If something goes wrong

- **`Warning: existing pods in namespace "dispatch" violate the new PodSecurity enforce level`**: expected after step 1. The Pods named there were created under the old rules.
- **`Warning: would violate PodSecurity`** when you apply `platform.yaml`: the Deployment was saved, but its new Pods will be refused. The end of the message names the setting to fix.
- **The rollout stops with fewer Pods than it should have**: run `kubectl get events` and look for `FailedCreate`. It repeats the same message.
- **`must not include "CHOWN" in securityContext.capabilities.add`**: remove the whole `add` list. Dropping `ALL` does not cancel it.
- **`Read-only file system`** in a log: the process tried to write outside its writable volumes. Dispatch only needs `/tmp`.
