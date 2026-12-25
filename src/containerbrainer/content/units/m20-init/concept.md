## From prepared machines to a cluster

In module 19 the cluster was already built.
Here you start with the same two VMs before anything has joined them together.
Each has four programs installed: containerd, the kubelet, `kubeadm`, and `kubectl`.
In this lesson you create the **control plane** on the first machine with `kubeadm init`.

`kubeadm init` works in steps:

1. **Preflight checks**: is the container runtime working, and are the network ports it needs free?
2. **Certificates**: it creates a certificate authority (CA) for the cluster, and a certificate for each component.
3. **Static Pod manifests**: it writes files for the API server, controller manager, scheduler, and etcd into `/etc/kubernetes/manifests`, and the kubelet starts them.
4. **Credentials and settings**: it writes an administrator kubeconfig to `/etc/kubernetes/admin.conf`, and stores the cluster’s settings in the API.

It does **not** install a Pod network, and it does not add other machines.
Those come in the next lesson.

```figure
kubeadm-init
```

## Two ranges of addresses

The machines and the Pods each need their own range of IP addresses.
A range is often written in **CIDR** form, such as `10.244.0.0/16`.
The number after the slash says how many bits at the start stay fixed.
An IPv4 address has 32 bits, eight for each number, so `/16` fixes the first two numbers: every address begins with `10.244`.

- The VMs are on `192.168.104.0/24`.
- The Pods will use `10.244.0.0/16`, called the **Pod subnet**.

If the two overlapped, one address could mean a machine or a Pod, and traffic would go to the wrong place.

```figure
cidr-separation
```

## The configuration file

kubeadm can read its settings from a YAML file.
Have ContainerBrainer write one for this lab’s machines:

```sh
python -m containerbrainer.native init-config > init.yaml
cat init.yaml
```

The file holds two documents, separated by `---`.
`InitConfiguration` is about *this* machine, and `ClusterConfiguration` is about the whole cluster.
Find these settings in it:

| Setting | Meaning |
| --- | --- |
| `advertiseAddress` | the IP address where the API server can be reached |
| `criSocket` | containerd’s socket, which you met in module 19 |
| `controlPlaneEndpoint` | the name and port that clients will use for the API |
| `certSANs` | extra names and addresses the API server’s certificate must cover |
| `kubernetesVersion` | the version to install |
| `podSubnet` | the Pods’ address range |

The helper only writes the file; kubeadm does the real work.

## Worked example: create the control plane

Check the tools inside the VM first:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo kubeadm version -o short
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo crictl info
```

With a command at the end, `limactl shell` runs just that command inside the VM and returns to your lab terminal.
Look for `RuntimeReady` with status `true` in the second report.
It also says that the network plugin is not initialized, which is normal before a cluster exists.

Now run kubeadm:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo kubeadm init --config=/dev/stdin < init.yaml
```

Your `init.yaml` is on your computer, not in the VM.
`< init.yaml` sends its contents into the command, and `--config=/dev/stdin` tells kubeadm to read its settings from there.
It prints each step as it works, and finishes with `Your Kubernetes control-plane has initialized successfully!`.

Your lab terminal has no credentials for the new cluster yet, so fetch them:

```sh
python -m containerbrainer.native refresh-client
kubectl get nodes
kubectl get pods -n kube-system
```

`refresh-client` copies the administrator credentials into this lab’s private kubeconfig; it does not touch `~/.kube/config`.

You should see one node with the status `NotReady`, and the four control-plane Pods.
They may read `Pending` for the first few seconds, so run the last command again.
CoreDNS, the cluster’s DNS server, then appears, and it stays `Pending`.
That and the `NotReady` node are expected, because there is no Pod network yet.

## If something goes wrong

- **`[ERROR …]` under `Some fatal errors occurred`**: a preflight check failed, and kubeadm changed nothing. Fix what the line names, then run the command again.
- **`Port 6443 is in use` and `already exists`**: this machine already has a control plane. If `kubeadm init` succeeded earlier, continue with `refresh-client`.
- **An earlier `kubeadm init` stopped partway**: run `sudo kubeadm reset -f` inside that VM to remove what it created, then try again.
- **`no InitConfiguration or ClusterConfiguration kind was found`**: kubeadm received an empty or wrong file. Check `init.yaml` with `cat`.
- **`refresh-client` ends with `admin.conf: No such file or directory`**: `kubeadm init` has not finished successfully yet.
- **`The connection to the server localhost:8080 was refused`**: your lab terminal has no credentials yet. Run `refresh-client`.

## In the exam

You will usually run kubeadm on the node itself, with options instead of a file:

```sh
sudo kubeadm init --kubernetes-version=v1.37.1 --pod-network-cidr=10.244.0.0/16 --apiserver-advertise-address=NODE_IP
mkdir -p "$HOME/.kube"
sudo cp /etc/kubernetes/admin.conf "$HOME/.kube/config"
sudo chown "$(id -u):$(id -g)" "$HOME/.kube/config"
```

`NODE_IP` is the machine’s own address.
The last three lines give your own user a copy of the administrator kubeconfig.
kubeadm prints nearly the same lines when it finishes, so you do not need to memorize them.

The exam may also ask you to prepare a machine first.
Kubernetes needs two things from it:

- **IPv4 forwarding**, so that the node may pass Pod traffic along. A file in `/etc/sysctl.d` makes the setting permanent, and `sysctl --system` loads it now:

  ```sh
  echo 'net.ipv4.ip_forward = 1' | sudo tee /etc/sysctl.d/k8s.conf
  sudo sysctl --system
  sysctl net.ipv4.ip_forward
  ```

  The last command should print `net.ipv4.ip_forward = 1`.
- A **container runtime** that is installed and running. It may be containerd, or Docker Engine with **cri-dockerd**, an adapter that lets the kubelet talk to Docker. Install a supplied package file with `dpkg`, Ubuntu’s package installer, then start its service:

  ```sh
  sudo dpkg -i cri-dockerd_VERSION_amd64.deb
  sudo systemctl enable --now cri-docker.service
  ```

  `enable --now` enables the service and starts it in one step.
  If a machine has two runtimes, choose one with an option such as `--cri-socket=unix:///var/run/cri-dockerd.sock`.

## Keep credentials private

The administrator kubeconfig, and the join command that kubeadm prints, give real power over the cluster.
Keep them out of your notes.
