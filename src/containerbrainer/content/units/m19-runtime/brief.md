## Fix crictl on the worker

`crictl` on the worker cannot reach the runtime, although Dispatch is still running.

1. From your lab terminal, run `kubectl get nodes -o wide`. The last column shows the runtime on each node.
2. Enter the worker with `limactl shell --workdir=/tmp "$BRAINER_WORKER"`. Run `sudo crictl info` and read the error.
3. Find the broken layer. Read `crictl`’s settings with `sudo cat /etc/crictl.yaml`, then check that containerd is running with `systemctl is-active containerd`.
4. Correct `/etc/crictl.yaml` with `sudo nano /etc/crictl.yaml`.
5. Run `sudo crictl info` again. It should show `RuntimeReady` with status `true`, and `SystemdCgroup` as `true`.
6. Find a Dispatch API container with `sudo crictl ps --name api`. Show that its process is under `kubepods.slice`, as in the worked example.
7. Type `exit`, then choose **Check work**.

Dispatch must keep processing new jobs throughout.
In your notes, explain why this fault did not need a rebuilt image or a new node.
