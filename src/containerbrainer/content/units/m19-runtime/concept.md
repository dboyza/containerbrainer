## From kind to real Linux machines

So far, each node of your cluster has been a Docker container, created by a tool called kind.
From this module on, the nodes are **virtual machines (VMs)**.
A VM is a complete computer created in software, with its own operating system, disk, and network address.

This lab has two, both running Ubuntu, a popular version of Linux:

- the **control-plane node** runs the API server and the other parts that manage the cluster;
- the **worker node** runs most of Dispatch, including its database.

They were set up with **kubeadm**, the standard tool for building a cluster, which you will use yourself in module 20.
Many real clusters are built this way, and so are the ones in the CKA exam.

```figure
lab-vms
```

## Move in and out of a machine

`kubectl` in your lab terminal is already connected to this cluster.
To look inside a machine, you open a shell on it with `limactl`, the command of **Lima**, the program that runs these VMs:

```sh
limactl shell --workdir=/tmp "$BRAINER_WORKER"
hostname
exit
```

- `$BRAINER_WORKER` holds the name of the worker VM, and `$BRAINER_CONTROL_PLANE` the name of the other one. Use only these two names.
- `--workdir=/tmp` starts the shell in `/tmp`, a folder every Linux machine has.
- `hostname` prints the machine’s own name: the VM’s name with `lima-` in front. Kubernetes uses the same name for the node.
- `exit` brings you back to your lab terminal.

The prompt changes while you are inside, so check it before you type.
The `$BRAINER_` variables exist only in your lab terminal, not inside a VM.

Many commands on a node need `sudo`, which runs one command as root, the administrator.
Inside a VM, that affects only the VM.

## The container runtime

Kubernetes does not run containers itself.
On every node, an agent called the **kubelet** receives the Pods meant for that node.
It asks a **container runtime** to start and stop their containers.
The runtime here is **containerd**.
The two talk through a standard interface, the **Container Runtime Interface (CRI)**.

That gives you three tools that look similar:

| Tool | Talks to | Use it to |
| --- | --- | --- |
| `kubectl` | the Kubernetes API server | see and change Kubernetes objects |
| `crictl` | containerd, through the CRI | see what is really running on one node |
| `ctr` | containerd directly, below the CRI | manage containerd itself, which you rarely need |

`crictl` is the one to know for the CKA.

```figure
runtime-layers
```

## How crictl finds the runtime

Programs on one Linux machine often talk through a **socket**, a special file that one program listens on and others connect to.
containerd listens on `/run/containerd/containerd.sock`.

`crictl` reads the socket’s path from a small settings file, `/etc/crictl.yaml`:

```yaml
runtime-endpoint: unix:///run/containerd/containerd.sock
image-endpoint: unix:///run/containerd/containerd.sock
```

An **endpoint** is an address to connect to, and `unix://` says that the address is a socket file.
The path itself starts with `/`, which is why there are three slashes.
`crictl` uses the first line for containers and the second for images; here containerd handles both.

If the path is wrong, `crictl` fails, but no container stops.
The kubelet has its own setting for the socket and never reads this file.

## cgroups: how Linux tracks a container

In module 6 you met **cgroups**, which limit how much memory and CPU a group of processes may use.
On a node, every container has a cgroup, and the groups form a tree.

On these nodes the tree is managed by **systemd**, the program that starts and supervises everything else on Ubuntu.
This arrangement is called the **systemd cgroup driver**, and the kubelet and the runtime must both use it.
Every Pod’s processes then sit under a branch called `kubepods.slice`.
A settings file says what *should* happen; finding a real process in that branch shows that it *does*.

## Worked example: from a container to its process

Try this on the control plane, where `crictl` works.
Follow the API server from its container to its Linux process:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"
sudo crictl info | grep -B 3 RuntimeReady
sudo crictl info | grep SystemdCgroup
sudo crictl ps --name kube-apiserver
```

`crictl info` prints a long report, so `grep` picks out the parts you need; `-B 3` adds the three lines before each match.
Look for `"status": true` above `RuntimeReady`, and for `"SystemdCgroup": true`.
`crictl ps` lists running containers, and `--name` keeps only those whose name matches.

Now replace `CONTAINER_ID` with the ID in the first column of `crictl ps`:

```sh
sudo crictl inspect --output go-template --template '{{.info.pid}}' CONTAINER_ID
```

`crictl inspect` prints everything about one container, and the template picks out one value: the process ID, or **PID**.
Use that number in place of `PID` here:

```sh
sudo cat /proc/PID/cgroup
exit
```

Linux describes every process in a folder under `/proc`.
The line it prints should contain `kubepods.slice`.

Kubernetes knows the Pod, containerd knows the container, and Linux knows the process.
You have just followed one program through all three.

## If something goes wrong

- **`no such file or directory`, after `dial unix`**: `crictl` looked for a socket that does not exist. Compare the path in the message with containerd’s real socket.
- **`permission denied`, after `dial unix`**: you left out `sudo`. The socket belongs to root.
- **The path is right, but `crictl` still cannot connect**: containerd itself may have stopped. `systemctl is-active containerd` asks systemd, and should print `active`.
- **The process shows `/init.scope`**: you looked at PID 1, which is systemd itself. Use the number that the `crictl inspect` command printed.
- **A `$BRAINER_` name is empty**: you are still inside a VM. Type `exit` first.

To change a file in `/etc`, open it with `sudo nano FILE`, using the file’s full path.
Control-O then Enter saves, and Control-X exits.
