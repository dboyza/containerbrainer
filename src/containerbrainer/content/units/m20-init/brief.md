## Create the control plane

1. Check the kubeadm version and the container runtime in the control-plane VM, as shown in Understand.
2. Generate `init.yaml`. Check that it uses Kubernetes `v1.37.1` and the Pod subnet `10.244.0.0/16`.
3. Run `kubeadm init` inside the control-plane VM with that file.
4. Run `python -m containerbrainer.native refresh-client`, then `kubectl get nodes` and `kubectl get pods -n kube-system`.
5. Choose **Check work**.

Do not join the worker or install networking yet; that is the next lesson.
In your notes, explain why an answer from the API does not mean that Pods can talk to each other yet.
