## Static Pods and the kubelet

Most Pods are created through the API: a controller asks for them, the scheduler picks a node, and that node's kubelet starts them.
The control plane cannot work that way, because the API server, scheduler, and etcd must run before the API exists.

So they run as **static Pods**.
The kubelet watches a directory on the node, usually `/etc/kubernetes/manifests`, and runs every Pod manifest it finds there, with no API involved.
The directory is set by `staticPodPath` in the kubelet's configuration file, `/var/lib/kubelet/config.yaml`.
Adding a file starts a Pod; removing it stops the Pod; editing it restarts the Pod with the new settings.

For each static Pod, the kubelet also creates a **mirror Pod** in the API so that `kubectl get pods -n kube-system` can show it.
The mirror is only a read-only reflection.
Deleting it with kubectl does not stop the real Pod, and the kubelet soon recreates the mirror.
To change a static Pod, you change its file on the node.

Creating your own static Pod is a common exam task.
Generate a manifest with `kubectl run NAME --image=IMAGE --dry-run=client -o yaml`, then save it into the static Pod directory of the node that should run it.

## This lab: two things broke

Two separate things have happened on the control-plane node:

- the scheduler's manifest was moved out of `/etc/kubernetes/manifests` to `/var/lib/brainer/recovery/kube-scheduler.yaml`, so the scheduler stopped;
- then the kubelet itself was stopped.

Each fix needs the other.
Starting the kubelet will not bring back a scheduler whose file is missing.
Putting the file back does nothing while no kubelet is watching the directory.

```figure
static-pod-repair
```

Notice also what keeps working.
Containers that were already running carry on without the kubelet, and Pods that already have a node keep running without the scheduler.
So "my existing Pods are fine" says nothing about whether the cluster can start anything new.

## Worked example: check each piece

In the lab terminal, run each check inside the control-plane VM:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" systemctl status kubelet --no-pager
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo journalctl -u kubelet -n 40 --no-pager
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo ls /etc/kubernetes/manifests
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo crictl ps -a
```

- `systemctl status` shows whether the kubelet service is running. Here its `Active:` line says `inactive (dead)`.
- `journalctl` shows its recent log. A line near the end such as `Stopped kubelet.service` means it was told to stop; a crash would show errors and restarts.
- `ls` shows which static Pod files exist. A healthy kubeadm control plane has four: etcd, the API server, the controller manager, and the scheduler. Here one is missing.
- `crictl ps -a` shows every container on the node, including stopped ones. The scheduler’s state is `Exited`.

Now compare with what the API says, using `kubectl get nodes` and `kubectl get pods -n kube-system`.
The scheduler shows `Completed`, because the kubelet reported that before it stopped.
For up to a minute, though, the node can still show `Ready`.
What the API shows is only as fresh as the kubelet's last report, and a stopped kubelet reports nothing.
When the API and the node disagree, trust the node.

## Repair

Open a shell on the control-plane VM with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.
Use `sudo mv` to move the scheduler's file back to `/etc/kubernetes/manifests/kube-scheduler.yaml`.
Then start the kubelet with `sudo systemctl start kubelet`, and type `exit` to return to the lab terminal.
Keep any backup copies outside the manifests directory.

## Ask the scheduler for something new

The real test is whether a brand-new Pod gets a node.
In the lab terminal, run `python wait-control-plane.py`.
It retries until the API answers a read and a write and a fresh test Pod is scheduled, then removes that Pod.
You can test it yourself too:

```sh
kubectl run sched-test -n default --image=busybox --restart=Never -- sleep 60
kubectl get pod sched-test -n default -o wide
kubectl delete pod sched-test -n default --now
```

The `NODE` column shows where the scheduler placed it.
With the scheduler stopped, it would show `<none>`, and the Pod would stay `Pending`.
Use `-n default` here: the lab's usual namespace, `dispatch`, only accepts Pods with strict security settings, so a quick test Pod would be refused there.

Check work looks at the real processes on the node, checks the API is ready, schedules its own new Pod, and sends a new Dispatch job.

## If something goes wrong

- **The kubelet is running, but there is still no scheduler**: list `/etc/kubernetes/manifests` again. The file must be directly in that directory, and its name must end in `.yaml`.
- **The kubelet stops again soon after starting**: that is a different problem, a crash. Read `sudo journalctl -u kubelet -n 40 --no-pager` in the VM before starting it again.
- **`wait-control-plane.py` gives up after four minutes**: check both fixes, the file and the service. Either one alone is not enough.
- **`sched-test` has a node, but its image cannot be pulled**: the VM could not download `busybox`. The scheduler still did its job, so you can delete the Pod.
