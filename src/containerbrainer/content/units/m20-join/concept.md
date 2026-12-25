## Adding a worker and a Pod network

The control plane is running on one machine.
In this lesson you add the second machine as a worker, connect the two with a Pod network, and deploy Dispatch across both.

## How a worker joins

The worker has a kubelet installed, but nobody has told it which cluster it belongs to, so it is not running yet.
`kubeadm join` sorts that out in three steps:

1. **The worker checks the cluster.** It asks the API server for its CA certificate, and compares a fingerprint of it with one you supply. This **CA hash** stops the worker from joining an impostor.
2. **The cluster checks the worker.** The worker shows a **bootstrap token**, a short-lived password for joining.
3. **The kubelet gets its own credentials.** From then on it uses those, not the token.

The token is a secret.
The hash is not: it only identifies the CA.
kubeadm has an option to skip the hash check, `--discovery-token-unsafe-skip-ca-verification`.
Do not use it to get past an error, because it removes the protection against an impostor.

```figure
kubeadm-join
```

## Worked example: join the worker

Before joining, only the control plane is in the cluster:

```sh
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
```

You should see one node, `NotReady`, and two CoreDNS Pods that are `Pending`.

ContainerBrainer can write the join settings for this lab’s worker, with a new token and the CA hash:

```sh
umask 077
python -m containerbrainer.native join-config "$BRAINER_WORKER" > join.yaml
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo kubeadm join --config=/dev/stdin < join.yaml
rm join.yaml
kubectl get nodes
```

- `umask 077` makes any new file readable only by you, until you close this terminal.
- `kubeadm join` runs inside the worker and reads your file through `<`, as `kubeadm init` did.
- `rm` deletes the file, because it contains the token. The token itself keeps working until it expires.

There are now two nodes, and both are `NotReady`.

## Install the Pod network

Kubernetes leaves Pod networking to a plugin that follows a standard called the **Container Network Interface (CNI)**.
A **CNI plugin** gives every Pod an address and carries traffic between nodes.
kind installed one for you; here you install **Calico** yourself.

The network between the VMs knows nothing about Pod addresses.
So Calico uses **VXLAN**, which wraps each packet for a Pod on another node inside an ordinary packet from one VM to the other.
The receiving node unwraps it and delivers it.

```figure
cni-vxlan
```

Generate Calico’s manifest, and find the Pod range in it before you apply it:

```sh
python -m containerbrainer.native network-manifest > calico.yaml
grep -A 1 CALICO_IPV4POOL_CIDR calico.yaml
kubectl apply -f calico.yaml
```

The file is thousands of lines long, so `grep` finds the one setting; `-A 1` also shows the line after it.
The value should be `10.244.0.0/16`, the same Pod subnet you gave to kubeadm.

Then wait for each part:

```sh
kubectl wait --for=condition=Ready nodes --all --timeout=240s
kubectl rollout status daemonset/calico-node -n kube-system --timeout=240s
kubectl rollout status deployment/coredns -n kube-system --timeout=240s
```

Calico runs one `calico-node` Pod on every node, which is why it is a DaemonSet.
Once it is running, the nodes turn `Ready` and CoreDNS can start.

## Deploy Dispatch and prove the network works

```sh
sh bootstrap.sh
```

`bootstrap.sh` applies the same Dispatch files as in earlier modules, and waits for each part.
The API and the database run on the worker, while the frontend’s client runs on the control plane.
A request between them must cross from one machine to the other.

`Ready` nodes do not prove that this path works.
A real job does: it starts at the frontend client, finds the API by its Service name, passes through the queue to a worker, and is saved in the database.
**Check work** submits one.

## If something goes wrong

- **`couldn't validate the identity of the API Server`**: the CA hash does not match this cluster. Generate `join.yaml` again; do not skip the check.
- **`kubeadm join` prints `Running pre-flight checks` and then seems to stop**: the token may be wrong or expired. Press Control-C, generate `join.yaml` again, and retry.
- **`/etc/kubernetes/kubelet.conf already exists`**: this machine already belongs to a cluster. Either the worker has joined, or you ran the command on the control plane.
- **`bootstrap.sh` waits, and every Dispatch Pod is `Pending`**: there is no Pod network yet. Press Control-C, install Calico, wait for the nodes, then run it again.

## In the exam

On a real control plane, one command prints everything a new worker needs:

```sh
sudo kubeadm token create --print-join-command
```

It prints a complete `kubeadm join` command, with a new token and the CA hash.
Run that command with `sudo` on the new worker.
`sudo kubeadm token list` shows the tokens that exist and when they expire.
