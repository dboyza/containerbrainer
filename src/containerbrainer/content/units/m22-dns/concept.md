## Two different jobs: naming and routing

When a Pod connects to `dispatch:8080`, two separate systems are involved:

1. **CoreDNS** turns the name into the Service’s ClusterIP. It reads Services from the API.
2. **kube-proxy**, running on every node, programs the node’s networking so traffic to that ClusterIP reaches one of the Service’s Pods.

Either can fail on its own.
DNS can return the right IP while nothing routes it.
Routes that kube-proxy already set up also keep working after it stops, until something changes.

```figure
dns-vs-proxy
```

## This lab

Two things are broken:

- CoreDNS is configured for the wrong **cluster domain**, the ending shared by every Service’s full name. Here that is `cluster.local`, as in `dispatch.dispatch.svc.cluster.local`.
- kube-proxy’s DaemonSet was changed to an image that does not exist, so its new Pod cannot start.

Dispatch finds its database by name, so without DNS its Pods are not ready.

Because old routes survive, an existing Service may still work.
That is why you test with a **brand-new** Service, which needs a running kube-proxy to route it.

## Check CoreDNS

CoreDNS’s settings are in the `coredns` ConfigMap, in a file called the **Corefile**.
The lab saved the original as `Corefile.original` in your workspace, so you can compare the two:

```sh
kubectl get configmap coredns -n kube-system -o jsonpath='{.data.Corefile}' | diff - Corefile.original
```

`diff` prints the lines that differ:

```text
<     kubernetes wrong.local in-addr.arpa ip6.arpa {
---
>     kubernetes cluster.local in-addr.arpa ip6.arpa {
```

`<` marks the live settings, and `>` marks the original.
The `kubernetes` line names the domain CoreDNS answers for.
CoreDNS can be Running while answering for the wrong domain, so its status alone proves nothing.

Replace the live Corefile with the saved one, then restart CoreDNS so it reads it at once:

```sh
kubectl create configmap coredns -n kube-system --from-file=Corefile=Corefile.original --dry-run=client -o yaml | kubectl apply -f -
kubectl rollout restart deployment/coredns -n kube-system
kubectl rollout status deployment/coredns -n kube-system
```

The first command builds the ConfigMap’s YAML without sending it, and the pipe passes it to `kubectl apply`.
kubectl may warn about a missing `last-applied-configuration` annotation; that is harmless.

## Check kube-proxy

```sh
kubectl get daemonset kube-proxy -n kube-system
kubectl get pods -n kube-system -l k8s-app=kube-proxy -o wide
```

A DaemonSet replaces its Pods one node at a time.
The first new Pod is stuck in `ErrImageNeverPull`, so the rollout stopped there, and the other node still runs its old Pod.
`kubectl describe pod POD_NAME -n kube-system`, with the failed Pod’s name, shows the image it cannot find in its events.

The correct image is `registry.k8s.io/kube-proxy:v1.37.1`, already on the nodes:

```sh
kubectl set image daemonset/kube-proxy -n kube-system kube-proxy=registry.k8s.io/kube-proxy:v1.37.1
kubectl rollout status daemonset/kube-proxy -n kube-system
```

In `kube-proxy=...`, the part before `=` is the container’s name.

## Test with a new Service

Create a Service for the API Pods, and note its ClusterIP:

```sh
kubectl expose deployment dispatch --name=route-test --port=8080 --target-port=8080
kubectl get service route-test
```

Look the name up from the trusted frontend, the client Pod on the control plane.
Then request the IP directly, with the ClusterIP in place of `CLUSTER_IP`:

```sh
kubectl exec -n frontend deployment/trusted-client -- python -c 'import socket; print(socket.gethostbyname("route-test.dispatch.svc.cluster.local"))'
kubectl exec -n frontend deployment/trusted-client -- python -c 'import urllib.request; print(urllib.request.urlopen("http://CLUSTER_IP:8080/healthz", timeout=5).read().decode())'
```

The first should print the same ClusterIP, and the second should show `"status": "ok"`.

- DNS fails but the IP works: look at CoreDNS.
- DNS works but the IP fails: look at kube-proxy and the endpoints.
- Both fail: fix kube-proxy first. Pods reach CoreDNS through a Service too, so DNS also needs a route.

Delete the test Service with `kubectl delete service route-test`.
Check work repeats this with a temporary Service of its own, then runs a real job.

## Which resolver a Pod uses

Each Pod’s `dnsPolicy` decides where its DNS questions go.
`ClusterFirst`, the normal setting for Pods, sends them to CoreDNS, so Service names work.
Confusingly, `Default` means “use the node’s own resolver”, which knows nothing about Services.
A Pod’s `/etc/resolv.conf` file shows the result; you can read it with `kubectl exec POD_NAME -- cat /etc/resolv.conf`.
This lab’s Pods already have the right setting.

## If something goes wrong

- **The lookup ends with `[Errno -3] Try again`**: no DNS answer came back. This is normal until kube-proxy is fixed too: restarting CoreDNS gave its Pods new addresses, and nothing has updated the route to them. If kube-proxy is ready, run the `diff` command again; it should print nothing.
- **`unable to find container named …`**: in `kubectl set image`, the name before `=` must be `kube-proxy`, the container’s name in the DaemonSet.
- **The kube-proxy rollout does not finish**: list its Pods, and read the events of the one that is not Running. The image name must match exactly, including `v1.37.1`.
- **The name resolves, but the IP gives `Connection refused`**: no API Pod is ready yet, because they needed DNS to find their database. Wait until `kubectl get pods -l app=dispatch` shows `1/1`, then try again.
