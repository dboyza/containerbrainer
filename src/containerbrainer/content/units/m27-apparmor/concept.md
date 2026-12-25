## Limiting what a process may touch

Containers share their node's kernel, the core of Linux that controls files, memory, and the network.
Linux namespaces and cgroups decide what a container can see and how much it may use.
They do not decide what it may do with the files it sees.
If a bug lets an attacker take over a process that runs as root, the attacker can change any file in the container.

**AppArmor** is a security feature of the Linux kernel that adds such a limit.
It checks a program's file access, the programs it runs, and its network use against a **profile**.
A profile is a text file that lists what one program may do.
When a profile is in **enforce** mode, the kernel refuses anything the profile does not allow, even for root.
In **complain** mode it only logs what it would have refused, which helps while writing a profile.

```figure
apparmor-profile
```

## Reading a profile

This lab's workload is the `processor` Deployment in the `processing` namespace, which reads documents from strangers.
Your workspace holds `brainer-processor`, a profile written for it.
This is its main part:

```text
profile brainer-processor flags=(attach_disconnected,mediate_deleted) {
  #include <abstractions/base>
  /** rix,
  /data/** rw,
  /tmp/** rw,
  deny /etc/** w,
  network inet stream,
  network inet6 stream,
}
```

- `profile brainer-processor` names the profile; Pods will refer to it by this name.
- The `flags` help AppArmor follow files through a container's mounts. Leave them as they are.
- `#include <abstractions/base>` pulls in rules almost every program needs, such as reading shared libraries.
- `/** rix` allows reading (`r`) any file and running (`x`) any program, which then inherits (`i`) the same profile.
- `/data/** rw` and `/tmp/** rw` allow writing in the processor's work area; `**` matches any depth of subfolders.
- Anything not allowed is refused, and the refusal is recorded in the kernel's log.
- `deny /etc/** w` refuses writes to `/etc` even if another rule would allow them. Refusals from a `deny` rule are not logged.
- The two `network` lines allow ordinary TCP connections, over IPv4 and IPv6.

## Loading a profile on the nodes

The kernel on each node enforces profiles, so each node must have the profile loaded.
A Pod can run on any node, so load it on all of them:

```sh
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo tee /etc/apparmor.d/brainer-processor < brainer-processor > /dev/null
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo apparmor_parser --replace /etc/apparmor.d/brainer-processor
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo aa-status | grep brainer-processor
```

- `sudo tee FILE < brainer-processor` writes your workspace copy to a file on the node. `> /dev/null` hides the copy `tee` also prints.
- `apparmor_parser --replace` loads the profile into the running kernel, replacing any older version. It prints nothing when it succeeds.
- `aa-status` lists the loaded profiles. `grep` should find `brainer-processor`.

Files in `/etc/apparmor.d` are loaded again when the node starts, so the profile survives a reboot.
Repeat the commands for `$BRAINER_CONTROL_PLANE`.

```figure
apparmor-loading
```

## Applying it to a container

A container chooses its profile in its `securityContext`:

```yaml
securityContext:
  appArmorProfile:
    type: Localhost
    localhostProfile: brainer-processor
```

`type: Localhost` means "a profile already loaded on the node", named by `localhostProfile`.
`RuntimeDefault` uses the container runtime's general-purpose profile instead, and `Unconfined` turns AppArmor off.
A container that sets nothing gets the general-purpose profile, as the processor does now.
That profile blocks some dangerous actions, but it has to suit every container, so it lets root write anywhere in the container's own files.

If the named profile is not loaded on the node, the container is not started, and `kubectl describe pod` explains why.
That is deliberate: a missing profile should stop the workload, not let it run unprotected.

To check a running container, read its own AppArmor status from inside:

```sh
kubectl exec -n processing deploy/processor -- cat /proc/1/attr/apparmor/current
```

`/proc/1` describes process 1, the container's main process.
Before your change it prints `cri-containerd.apparmor.d (enforce)`, the general-purpose profile.
Afterward it should print `brainer-processor (enforce)`.

## Fix it

1. See the problem: `kubectl exec -n processing deploy/processor -- sh -c 'echo test > /etc/test && echo written'` prints `written`, because the processor runs as root and the general-purpose profile allows it.
2. Load `brainer-processor` on both nodes and confirm it with `aa-status`.
3. Add the `appArmorProfile` to the processor container's `securityContext` in `processing.yaml`, keeping `runAsUser: 0`.
4. Apply it with `python render.py processing.yaml | kubectl apply -f -` and wait for the rollout.
5. Repeat step 1; the write should now fail with `Permission denied`, while `kubectl logs -n processing deploy/processor` shows documents still being processed.

## If something goes wrong

- **The new Pod shows `CreateContainerError`, and `kubectl describe pod` says `apparmor profile not found brainer-processor`**: the profile is not loaded on the node it was scheduled to. Load it there; the Pod starts by itself within a minute.
- **`AppArmor parser error`**: the file on the node is damaged or incomplete, and the message names the line. Send your workspace copy again with the `sudo tee` command.
- **An old processor Pod stays `Terminating`**: this happens if you restart or replace a Pod that already runs under `brainer-processor`. The supplied profile does not let the container runtime stop it. Add the line `signal (receive) peer=runc,` above the `network` lines, and load the profile on both nodes again.
- **The processor stops logging**: the profile refuses something it needs. Look for `apparmor="DENIED"` lines with `sudo journalctl -k | grep DENIED` on the node.
