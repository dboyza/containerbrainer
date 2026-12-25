## Upgrading Kubernetes, one step at a time

Upgrading a kubeadm cluster is one of the CKA’s classic tasks.
A cluster is made of separately installed pieces, and each must be upgraded on purpose:

- **kubeadm**, the tool that performs the upgrade;
- the **control-plane components**, meaning the API server, controller manager, scheduler, and etcd, which kubeadm upgrades for you;
- the **kubelet** on every node, which is an Ubuntu package;
- **kubectl** on the nodes, also a package.

Installing a newer `kubectl` does not upgrade the cluster, and installing a newer kubeadm does not upgrade a running kubelet.

A version such as 1.36.5 has three parts: major, **minor**, and patch.
You can move only **one minor version at a time**, for example from 1.36 to 1.37.
This lab goes from 1.36.5 to 1.37.1.

## Look first

```sh
kubectl get --raw=/version
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
kubectl get pdb -A
```

- The first asks the API server for its own version; look for `gitVersion`.
- The `VERSION` column of `get nodes` is each node’s kubelet version, not the API server’s.
- The last lists any disruption budgets that could block a drain.

Before a real upgrade, also read the official guide for the new version, and look for APIs that it removes.
Check that your add-ons support it, and make sure you have a tested backup of etcd.

## The order of operations

**On the control-plane node:**

1. Upgrade the kubeadm package.
2. Run `sudo kubeadm upgrade plan v1.37.1`, which checks the cluster and shows what would change.
3. Run `sudo kubeadm upgrade apply v1.37.1`, which upgrades the control-plane components. Answer `y` when it asks. It can work for five minutes or more.
4. Drain the node from your lab terminal.
5. Upgrade the kubelet and kubectl packages. Then run `sudo systemctl daemon-reload` and `sudo systemctl restart kubelet`.
6. Uncordon the node.

**On each worker, one at a time:**

1. Upgrade the kubeadm package.
2. Run `sudo kubeadm upgrade node`, which updates the kubelet’s settings on that node.
3. Drain the node, upgrade the kubelet and kubectl packages, and restart the kubelet, as before.
4. Uncordon the node.

`kubeadm upgrade apply` changes the whole cluster, so run it only once, on the first control-plane node.

The control plane goes first because a kubelet may be older than the API server, but never newer.

```figure
upgrade-order
```

## Packages in this lab

In the exam you would usually install a package with `sudo apt-get install -y kubeadm='1.37.1-*'`.
`apt-get` downloads packages; `dpkg` installs a file you already have.
This lab uses `dpkg`, because its verified package files are already on your computer.

First copy the files into both VMs:

```sh
python -m containerbrainer.native stage-upgrade
packages="/tmp/brainer-$BRAINER_LAB-upgrade"
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" ls "$packages"
```

`stage-upgrade` installs nothing.
It prints the folder it used, and the second line saves that folder’s name in a variable called `packages`.
A new terminal does not have the variable, so set it again if you open one.

Kubernetes packages are **held**: Ubuntu’s routine updates skip them, so nobody upgrades a node by accident.
Release the hold, install the new version, then hold it again:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo apt-mark unhold kubeadm
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo dpkg -i "$packages/kubeadm_1.37.1-1.1_${BRAINER_ARCH}.deb"
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo apt-mark hold kubeadm
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo kubeadm upgrade plan v1.37.1
```

`$BRAINER_ARCH` is `arm64` or `amd64`, whichever your computer uses.
The kubelet and kubectl files are named the same way, and follow the same three steps.

`limactl` uses the VM’s name, but `kubectl drain` and `kubectl uncordon` need the node’s name, such as `"lima-$BRAINER_WORKER"`.
Use the drain options from the last lesson.

## Wait for each node to finish

`systemctl restart` returns immediately, but the node needs a little longer to report its new version and settle.
Before you uncordon a node, run the helper with that VM’s name:

```sh
python -m containerbrainer.native wait-upgraded-node "$BRAINER_CONTROL_PLANE"
```

It waits until the node reports the new kubelet version and the API has stayed ready for 30 seconds.

## Expect interruptions

There is only one control-plane node, so the API is unavailable for a short time while its components restart.
The database’s volume lives on the worker, so Dispatch is offline from that drain until you uncordon the worker.
The data stays safe on the worker’s disk.
While the only worker is drained, Dispatch’s Pods are `Pending`, because they have nowhere to run.

## Check the result

When both nodes are `Ready` and uncordoned, run:

```sh
python -m containerbrainer.native refresh-client
sh bootstrap.sh
```

kubeadm renews the cluster’s certificates when it upgrades the control plane, so the first command fetches fresh credentials for your lab terminal.
The second waits for Dispatch to recover.
Then repeat the commands from “Look first” and compare the versions.
**Check work** also confirms that this is the cluster you started with, holding the same data, not a new one.

## If something goes wrong

- **`dpkg: error: cannot access archive`**: the file name is wrong or `packages` is empty. Run `echo "$packages"`, then `ls` the folder in the VM.
- **`won't proceed; the user didn't answer (Y|y)`**: `kubeadm upgrade apply` changed nothing. Run it again and answer `y`.
- **`open /etc/kubernetes/admin.conf: no such file or directory`**: you ran a control-plane command on the worker. Workers use only `kubeadm upgrade node`.
- **`nodes "…" not found`**: `kubectl` needs the node’s name, which is `lima-` followed by the VM’s name.
- **A node still shows `v1.36.5`**: restart its kubelet, then run `wait-upgraded-node` for that VM.
