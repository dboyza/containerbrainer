## When a container is not enough

Every container on a node shares the node's Linux kernel.
AppArmor and seccomp limit what a container may ask of that kernel.
But a bug in the kernel itself, reachable through a permitted system call, can still let a process escape its container.
For code you do not trust at all, such as customer-supplied templates or plugins, a stronger boundary helps.

A **sandboxed runtime** puts a second kernel between the container and the node.
**gVisor** is one, and its program is called `runsc`.
It starts each Pod inside a sandbox with a small kernel of its own, called the Sentry.
The Sentry is an ordinary program, not part of the node's kernel, and it answers the container's system calls itself.
It asks the real kernel for only a small, fixed set of operations.
Another approach, Kata Containers, runs each Pod in a lightweight virtual machine.

```figure
sandbox-kernel
```

The cost is speed and compatibility: system calls take longer, and a few unusual ones are not supported.
That is why sandboxes are used for specific risky workloads, not for everything.

## How Kubernetes chooses a runtime

The container runtime on each node, containerd here, can know several **runtime handlers**.
`runc` is the ordinary one; `runsc` is gVisor's.
A **RuntimeClass** object gives a handler a Kubernetes name, and a Pod asks for it with `runtimeClassName`:

```yaml
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc
scheduling:
  nodeSelector:
    sandbox.brainer.io/gvisor: "true"
```

`handler` must match a handler name in containerd's configuration on the node.
`scheduling.nodeSelector` is added to every Pod that uses this RuntimeClass, so those Pods are only scheduled to nodes with that label.
That matters when only some nodes have the sandbox installed.

```figure
runtimeclass-flow
```

## Setting up the worker

This lab installed the gVisor binaries on both nodes, but containerd does not know about them yet.
Register the handler on the worker.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`, and add this section to the end of `/etc/containerd/config.toml` with `sudo nano`:

```toml
[plugins."io.containerd.cri.v1.runtime".containerd.runtimes.runsc]
  runtime_type = "io.containerd.runsc.v1"
```

This file is in **TOML** format: a line in square brackets starts a section, and the `name = value` lines below belong to it.
The section's last word, `runsc`, becomes the handler's name.
`runtime_type` tells containerd which helper program starts containers for this handler; gVisor's is already installed on the node.

Restart containerd so it reads the file, then ask it which handlers it knows:

```sh
sudo systemctl restart containerd
sudo crictl info | grep -A2 runsc
```

Restarting containerd does not stop running containers.
The second command should print a few lines that name `runsc`; if it prints nothing, containerd does not know the handler.

Type `exit`, then label the worker from your lab terminal so the RuntimeClass's selector matches it:

```sh
kubectl label node "lima-$BRAINER_WORKER" sandbox.brainer.io/gvisor=true
```

## Seeing the sandbox

Inside a gVisor sandbox, `dmesg`, which normally shows the node kernel's messages, shows gVisor's own start-up messages instead:

```sh
kubectl exec -n untrusted deploy/template-preview -- dmesg
```

Run it before and after your change.
Before, the node's kernel refuses, because this container may not read its messages:

```text
dmesg: klogctl: Operation not permitted
```

Afterward, the first line is:

```text
[   0.000000] Starting gVisor...
```

The lines after it are jokes that gVisor picks at random.

## Fix it

1. Run `dmesg` in the `template-preview` container, and see the permission error.
2. Register the `runsc` handler in containerd's configuration on the worker, and restart containerd.
3. Label the worker `sandbox.brainer.io/gvisor=true`, and create the `gvisor` RuntimeClass.
4. Set `runtimeClassName: gvisor` in the Pod template in `untrusted.yaml`, and apply it with `python render.py untrusted.yaml | kubectl apply -f -`.
5. Run `dmesg` again; it should mention gVisor, and the preview service should still answer on port 8000.

## If something goes wrong

- **The new Pod stays `Pending`**: no node matches the RuntimeClass's `nodeSelector`. Check the worker's label with `kubectl get node --show-labels`.
- **The new Pod stays in `ContainerCreating`, and `kubectl describe pod` shows `no runtime for "runsc" is configured`**: containerd on that node does not know the handler. Check the section header is spelled exactly, then restart containerd.
- **`Job for containerd.service failed`**: containerd could not read its configuration. On the worker, `sudo journalctl -u containerd -n 20` shows `failed to unmarshal TOML at row` and the line number. Fix that line and restart again.
- **No new Pod appears, and `kubectl describe replicaset -n untrusted` shows `RuntimeClass "gvisor" not found`**: create the RuntimeClass. Kubernetes tries again by itself.
