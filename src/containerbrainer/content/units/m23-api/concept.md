## When kubectl cannot help

kubectl does almost everything by talking to the API server.
If the API server itself is broken, kubectl can only tell you it cannot connect, and running it again and again teaches you nothing new.
You need to go below the API, to the control-plane node, and use what does not depend on it: `systemctl`, `journalctl`, `crictl`, and the static Pod manifests.

The API server depends on etcd, where every object is stored.
It finds etcd through its `--etcd-servers` flag, and connects using certificates given by `--etcd-cafile`, `--etcd-certfile`, and `--etcd-keyfile`.
If any of those are wrong, the API server starts, fails to reach its database, and exits, over and over.

In this lab someone changed the API server's etcd address.
etcd itself is still running normally.

```figure
apiserver-etcd
```

## Read the error message carefully

You met kubectl’s connection errors in module 19.
The API server’s own log uses the same words about its connection to etcd, and each points to a different fix:

| Error contains | Likely meaning |
| --- | --- |
| `connection refused` | Nothing is listening at that address and port: a wrong address, or the service is down. |
| `certificate signed by unknown authority`, `x509` | The TLS certificates do not match: a wrong CA or certificate path. |
| `Unauthorized`, `Forbidden` | The connection works, but the credentials or permissions are wrong. |
| `no such host` | A name that does not resolve. |

Fix what the evidence points to.
Never switch off certificate checking or rebuild the cluster to get past an error like these.

## Worked example: follow the failure

In the lab terminal, `kubectl get nodes` now fails: `The connection to the server ... was refused`.
That says only that the API server is not answering, so look on its node.
Each of these commands is typed in the lab terminal and runs inside the control-plane VM:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo crictl ps -a --name kube-apiserver
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo crictl ps --name etcd
```

`crictl ps -a` includes stopped containers, so you can see attempts that already failed.
The list can be empty for the first minute, while the kubelet replaces the old API server; wait, then run it again.
The newest attempt may say `Running`: the API server keeps trying to reach etcd for a while before it exits.
The second command should show etcd `Running`.

Read the log of the newest API server container, with its ID from the first column in place of `CONTAINER_ID`:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo crictl logs --tail=30 CONTAINER_ID
```

The newest container is listed first.
The log lines are long; the useful part is at the end, for example `dial tcp 127.0.0.1:PORT: connect: connection refused`.
`dial tcp` means “open a connection”, and the address after it is where the API server tried to go.

Then compare the two sides:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo grep etcd-servers /etc/kubernetes/manifests/kube-apiserver.yaml
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo grep listen-client-urls /etc/kubernetes/manifests/etcd.yaml
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo ss -lntp
```

- The first shows where the API server is looking for etcd.
- The second shows where etcd is told to listen.
- `ss` lists network connections. With `-lntp` it shows listening TCP ports as numbers, with the process that opened each one.

The port in the first should appear in the other two.

## Repair

Open a shell on the control-plane VM, keep a copy of the manifest outside the manifests directory, and edit the original:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /var/lib/brainer/apiserver-before.yaml
sudo nano /etc/kubernetes/manifests/kube-apiserver.yaml
exit
```

Make `--etcd-servers` point at the port etcd really uses, `https://127.0.0.1:2379`.
Change nothing else; the certificate flags are correct.

The kubelet sees the changed file and starts a new API server container.
Give it a minute before deciding whether the fix worked.

## Check it properly

In the lab terminal, look for three things:

- `kubectl get --raw=/readyz` prints `ok` when the API server is ready.
- A new Pod getting a node shows the scheduler and API are working together; `python wait-control-plane.py` waits for exactly that.
- A new Dispatch job completing shows the application works end to end.

Check work looks at all of these.
It also checks that the original nodes, namespace, and database row are still the same ones, so a rebuilt cluster would not pass.

## If something goes wrong

- **`crictl` still shows no API server container a minute after your edit**: the kubelet could not read the manifest. In the VM, run `sudo journalctl -u kubelet -n 40 --no-pager` and look for `Could not process manifest file`. It names the line with the YAML mistake; compare your file with the copy you made.
- **The newest log only shows `Shutting down` messages**: the kubelet is still replacing the old API server. Wait a minute, list the containers again, and read the newest one.
- **The log still says `connection refused` after your edit**: check the port in the message. If it is still the wrong one, you are reading an older container’s log, or the edit was not saved.
- **The log now mentions `x509` or a missing file**: a certificate flag was changed by accident. Put it back as it is in your copy.
