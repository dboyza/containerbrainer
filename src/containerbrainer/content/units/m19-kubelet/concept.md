## When the node agent stops

You met the **kubelet** in the last lesson: the agent on each node that asks containerd to run Pods.
It also restarts containers that fail, runs their health checks, and reports the node’s state to the API server.

Something surprising happens if the kubelet stops: the containers keep running.
containerd looks after them on its own, so Dispatch can still answer requests.
What stops is *supervision*.
Nobody restarts a failed container, starts a new Pod on that node, or reports how the node is doing.
So a working request does not prove that the node is healthy.

## Why the node can still look Ready

The API server does not notice straight away.
Each node has a small object called a **Lease**, in the `kube-node-lease` namespace.
The kubelet renews it about every ten seconds, like a regular “still here” message.
When the renewals stop, Kubernetes waits a little under a minute before it marks the node `NotReady`, in case the delay is brief.
Until then, the node shows an old `Ready` status that nobody is updating.

```figure
kubelet-stopped
```

## Services and systemd

The kubelet does not run in a container.
It is a **service**, a program that Linux keeps running in the background.
On Ubuntu, **systemd** starts services, restarts them if they fail, and collects their logs.
You control it with `systemctl`, and read the logs with `journalctl`.

These commands work inside a VM, and you will need them in the CKA.
Replace `NAME` with a service, such as `kubelet` or `containerd`:

| Command | What it does |
| --- | --- |
| `systemctl status NAME --no-pager` | shows whether it is running, and its last few log lines |
| `sudo journalctl -u NAME -n 30 --no-pager` | shows the last 30 lines of its log |
| `systemctl cat NAME` | shows the files that define the service |
| `sudo systemctl start NAME` | starts it now |
| `sudo systemctl restart NAME` | stops it, then starts it again |
| `sudo systemctl enable NAME` | makes it start whenever the machine boots |
| `sudo systemctl daemon-reload` | makes systemd read the definition files again after an edit |

`--no-pager` prints everything at once instead of opening a scrolling viewer.
`start` and `enable` are separate: a service can be running now and still not start after a reboot.

## Stopped, or failing?

In the output of `systemctl status`, the `Active:` line tells you which kind of problem you have:

| `Active:` line | Meaning | What to do |
| --- | --- | --- |
| `active (running)` | The program is running. | Look elsewhere, or read its log. |
| `inactive (dead)` | Somebody stopped it, and it ended normally. | Start it. |
| `activating (auto-restart)` | It fails each time it starts, and systemd keeps trying. | Find the cause first. |

Starting a service again does not fix a wrong setting; it only repeats the failure.
The log and `systemctl cat` help you find the cause.
For the kubelet, `systemctl cat` prints two files: the main definition, and a **drop-in**, a small extra file that changes some of its settings.
kubeadm keeps the kubelet’s own settings in `/var/lib/kubelet/config.yaml`, and its credentials in `/etc/kubernetes/kubelet.conf`.

## Worked example: inspect a healthy service

Practice on containerd, which is running normally:

```sh
limactl shell --workdir=/tmp "$BRAINER_WORKER"
systemctl status containerd --no-pager
systemctl show containerd -p ActiveState -p MainPID
sudo journalctl -u containerd -n 15 --no-pager
exit
```

`systemctl show -p` prints only the properties you name.
`MainPID` is the process ID of the running program; a stopped service shows `0`.
The log lines are long, and most are routine, so read the newest ones at the bottom first.

## Check from the API side

Back in your lab terminal, see what Kubernetes knows about each node:

```sh
kubectl get nodes
kubectl get leases -n kube-node-lease -o custom-columns=NODE:.metadata.name,RENEWED:.spec.renewTime
date -u
```

The ordinary lease table has no renewal time, so `custom-columns` asks for it.
The times are in UTC, the world’s standard time, and `date -u` prints the time now in UTC.
A healthy node’s lease was renewed in the last ten seconds or so.

A recent renewal, a `Ready` node, and a running kubelet are strong evidence together.
Even then, a Ready node can have broken networking, which is why **Check work** also runs a real job.

## If something goes wrong

- **`Interactive authentication required`**: you left out `sudo`. Reading a service’s status does not need it, but starting one does.
- **`systemctl` is not found, or does not know the kubelet**: you are in your lab terminal, not inside the VM.
- **`kubectl logs` or `kubectl exec` reports `connection refused` on port `10250`**: the kubelet on that Pod’s node is not running. Those two commands go through it.
- **The node is still `NotReady` just after a repair**: the kubelet needs a few seconds to report. Run `kubectl get nodes` again.
