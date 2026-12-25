## Surviving the loss of a control-plane node

So far your clusters have had one control-plane node.
If that machine fails, running Pods carry on, but nobody can change or repair anything.
A **highly available (HA)** control plane has several control-plane nodes, so the API keeps working when one fails.
This lab has three control-plane VMs and one worker.

Two things must both be true for the API to survive: the remaining nodes must agree with each other, and clients must be able to reach them.

## Agreement: why three nodes, not two

Every change to the cluster is stored in **etcd**, the control plane’s database.
Here each control-plane node runs its own copy, called an etcd **member**.

etcd accepts a change only when a **majority** of its members agree, so that two halves can never go their own way.
That majority is called a **quorum**:

| Members | Majority needed | Failures it can survive |
| --- | --- | --- |
| 1 | 1 | 0 |
| 2 | 2 | 0 |
| 3 | 2 | 1 |
| 5 | 3 | 2 |

Two members survive no more failures than one, which is why HA clusters use odd numbers.

The majority is counted from the member list, including members that are down.
Do not remove the failed member in this lab: that would change the size of the group, not show that it survives a failure.

Running etcd on the control-plane nodes themselves is called **stacked etcd**.
The alternative, **external etcd**, puts it on separate machines.

## A route: one address for clients

Clients should not need to know which control-plane node is alive.
They use one fixed address that belongs to a **load balancer**, a program that passes each connection to one of several servers.
Here it is **HAProxy**, running as a service on the worker VM.
It checks each API server every second, and sends connections only to those that answer.

```figure
ha-topology
```

A healthy etcd majority does not help if the load balancer knows only about the failed server.

The model below separates those two requirements.
Stop etcd members, change which API servers the load balancer can reach, and attempt a write after each change.

```figure
quorum-model
```

## What is broken in this lab

The first control-plane VM, the one in `$BRAINER_CONTROL_PLANE`, has lost its API server and etcd.
Their manifests were moved out of `/etc/kubernetes/manifests`, so its kubelet stopped them.
The other two control-plane nodes are healthy and still have a quorum.

HAProxy’s configuration lists only the first node, though.
It accepts each connection, finds no working server to pass it to, and closes it.
`kubectl` reports that as `Unable to connect to the server: EOF`.
**EOF** means “end of file”: the connection closed before any answer came.

Leave the first node broken.
The point is to prove that the cluster works *without* its API server and etcd.
`kubectl get nodes` may still show it as `Ready` later, because its kubelet keeps running.

## Worked example: inspect before changing

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo crictl ps
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo cat /etc/haproxy/haproxy.cfg
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo journalctl -u haproxy -n 20 --no-pager
```

The first list has no `kube-apiserver` and no `etcd`.
In the configuration, `frontend` is the address that clients connect to, and `backend` is the group of servers behind it.
Each `server` line names one API server, and the word `check` turns on the health checks.
The log should say that `cp1` is `DOWN` and that the backend `has no server available!`

ContainerBrainer can write a configuration that lists all three servers:

```sh
python -m containerbrainer.native lb-config > haproxy.cfg
cat haproxy.cfg
```

That only creates a file in your workspace.
To use it, copy it to the worker, check it, and reload HAProxy:

```sh
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo tee /etc/haproxy/haproxy.cfg < haproxy.cfg > /dev/null
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo haproxy -c -f /etc/haproxy/haproxy.cfg
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo systemctl reload haproxy
```

- `tee FILE` writes what it receives into a file. `< haproxy.cfg` sends it your file, and `> /dev/null` hides the copy it prints.
- `haproxy -c -f FILE` checks the file without using it. Continue only if it finds no mistakes.
- `systemctl reload` makes a running service read its configuration again without stopping it.

## Prove it works

`kubectl get --raw=/readyz` asks the API server directly whether it is ready, and should print `ok`.
**Check work** goes further.
It writes, reads, and deletes a small object through the load balancer.
It also asks the two remaining etcd members if they are healthy, and runs a real job.

This shows that the cluster survived losing one control-plane node.
It does not remove every **single point of failure**, a part whose loss alone stops the system.
The load balancer, the database’s volume, and your computer are each still one.

## If something goes wrong

- **`Unable to connect to the server: EOF` after your change**: HAProxy still uses the old configuration, or no server in the new one answers. Check the file on the worker, then reload.
- **`unknown keyword`, with a file name and line number**: that line has a typing mistake. Generate `haproxy.cfg` again, or correct the line.
- **`has no error but will not start (no listener)`**: the file is empty. Run the `lb-config` command again, and look at the result with `cat`.
- **`Job for haproxy.service failed`**: HAProxy refused the new file and kept running with the old configuration. Run the `haproxy -c` check to see why.

## In the exam

You may be asked how an HA control plane is built with kubeadm.
The first node gets the shared address and uploads its certificates; the others join as control-plane nodes:

```sh
sudo kubeadm init --control-plane-endpoint=LB_ADDRESS:6443 --upload-certs --pod-network-cidr=10.244.0.0/16
sudo kubeadm join LB_ADDRESS:6443 --token ... --discovery-token-ca-cert-hash sha256:... --control-plane --certificate-key ...
```

- `LB_ADDRESS` is the load balancer’s name or IP address.
- `--upload-certs` stores the certificates in the cluster for a short time, encrypted.
- `--certificate-key` lets a joining node decrypt them, and `--control-plane` makes it a control-plane node instead of a worker.

`kubeadm init` prints the full join command with the real values.
