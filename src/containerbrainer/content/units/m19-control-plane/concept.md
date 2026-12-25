## What kubectl needs to reach a cluster

You met the **kubeconfig** file in module 7.
It holds three things a client needs:

- the **server**: the address of the API server;
- the **certificate authority (CA)**: the certificate used to check that this really is your cluster’s API server;
- the **credentials**: a certificate and private key, or a token, that prove who you are.

Because it can hold a private key, a kubeconfig should be readable only by its owner.
That is mode `600`: the owner can read and write the file, and nobody else can do anything.

## The error tells you how far a request got

A request passes four stages, and each fails with its own message:

| Stage | Message contains | Meaning |
| --- | --- | --- |
| Connect | `connection refused` | Nothing is listening at that address and port. The address is wrong, or the API server is down. |
| Trust | `x509: certificate` | A server answered, but the client cannot confirm it is the right one. |
| Log in | `Unauthorized` (code 401) | The server does not accept these credentials. |
| Permission | `Forbidden` (code 403) | The server knows who you are, but you may not do this. |

**X.509** is the standard format for certificates, so `x509` always points to a certificate problem.
Never “fix” one by turning off verification; that hides the problem and lets an impostor in.

```figure
kubectl-errors
```

## The control plane is made of Pods

Four programs make up the control plane:

- the **API server** answers every request;
- **etcd** is the database that stores every object;
- the **scheduler** chooses a node for each new Pod;
- the **controller manager** runs the loops that keep things as you asked, such as replacing missing Pods.

They run as Pods, but not ordinary ones, because the API server cannot be asked to start itself.
They are **static Pods**: their manifests are plain files in `/etc/kubernetes/manifests` on the control-plane node, and the kubelet runs whatever it finds there.

They also appear in `kubectl get pods -n kube-system`, with the node’s name at the end.
Those entries are only reflections, called **mirror Pods**.
Deleting one with `kubectl` does not stop the real container; the kubelet simply reports it again.
If `kubectl` itself is broken, `sudo crictl ps` on the node still shows whether all four are running.

```figure
static-pods
```

## Worked example: check the control plane and its certificate

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"
sudo ls /etc/kubernetes/manifests
sudo crictl ps
sudo kubeadm certs check-expiration
sudo openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -subject -issuer -dates
sudo openssl verify -CAfile /etc/kubernetes/pki/ca.crt /etc/kubernetes/pki/apiserver.crt
exit
```

- The first two should agree: each of the four manifest files has a running container with a matching name. Other containers are listed too.
- `kubeadm certs check-expiration` lists the certificates kubeadm created and when each expires. Most last one year.
- `openssl` is a general tool for certificates. `x509 -in FILE` reads one, `-noout` leaves out the encoded text, and the last three options choose what to print.
- `subject` is who the certificate is for, and `issuer` is the CA that signed it.
- `openssl verify` checks that signature against the cluster’s CA. It should end with `OK`.

Files ending in `.crt` are certificates, which are public.
Files ending in `.key` are private keys; never print them or copy them into your notes.
You will renew a certificate in module 21; this lesson does not need it.

## Two separate clients

Your lab terminal uses ContainerBrainer’s own kubeconfig, which reaches the cluster through a port on your computer.
This lab also has a second one, `$HOME/.kube/operator.conf`, inside the control-plane VM.
An **operator** here just means a person who looks after the cluster.
That client is broken, and its file is the only one you should change.

You have something to compare it with.
kubeadm’s own administrator kubeconfig, `/etc/kubernetes/admin.conf`, works, and only root can read it.

These commands show a kubeconfig, and change the server address in it:

```sh
kubectl --kubeconfig=FILE config view
kubectl --kubeconfig=FILE config set-cluster CLUSTER_NAME --server=https://HOST:PORT
```

- `--kubeconfig=FILE` uses that file instead of the usual one.
- `config view` hides keys and certificates, so it is safe to read on screen. Adding `--raw` would show them.
- `CLUSTER_NAME` is the `name` listed under `clusters` in that output, not the name of a VM.
- The API server normally listens on port 6443.

You can also edit the file with `nano`.

## If something goes wrong

- **`The connection to the server localhost:8080 was refused`**: `kubectl` found no kubeconfig. Inside the VM, you must name one with `--kubeconfig`.
- **The same error after `set-cluster`**: check the cluster name. A name that is not in the file adds a new, unused cluster and leaves the broken one alone.
- **`x509: certificate is valid for …, not localhost`**: the address reaches the server, but its certificate does not cover that name. Use the same host name as `admin.conf`.
- **`Permission denied` when you read `admin.conf`**: only root can read it, so use `sudo`.
