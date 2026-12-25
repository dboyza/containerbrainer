## Fix the operator client inside the control-plane VM

`$HOME/.kube/operator.conf` inside the control-plane VM cannot reach the cluster, although your lab terminal can.

1. From your lab terminal, run `kubectl get nodes`.
2. Enter the VM with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.
3. Try the broken client: `kubectl --kubeconfig="$HOME/.kube/operator.conf" --request-timeout=5s get nodes`. Decide which of the four stages failed.
4. See which server it uses: `kubectl --kubeconfig="$HOME/.kube/operator.conf" config view`.
5. Use `sudo crictl ps` to confirm that all four control-plane containers are running.
6. Repair `operator.conf` so the command in step 3 lists both nodes. Keep the file’s mode at `600`; `ls -l "$HOME/.kube/operator.conf"` should start with `-rw-------`.
7. Type `exit`, then choose **Check work**.

Do not turn off certificate verification, change your computer’s own kubeconfig, or replace healthy control-plane components.
In your notes, explain why your lab terminal worked while the operator client failed.
