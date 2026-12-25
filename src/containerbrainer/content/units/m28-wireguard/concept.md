## Traffic between nodes

When a Pod on one node talks to a Pod on another, the packets cross the network between the nodes.
In this cluster, Calico wraps them in VXLAN, which you met in module 22: each Pod packet travels inside an ordinary UDP packet between the nodes.
Wrapping a packet this way is called encapsulation, and it is not encryption.
Anyone who can watch that network, such as another machine on it, can read every request and response that is not encrypted by the application.

**Pod-to-Pod encryption** protects that path.
There are two common approaches:

- **Node-to-node encryption** in the network plugin. Calico and Cilium can both encrypt all traffic between nodes with **WireGuard**, a modern, fast encrypted tunnel built into the Linux kernel. Applications change nothing.
- **Mutual TLS in a service mesh**, such as Istio or Linkerd.
  A service mesh adds a **proxy**, a small program that handles network traffic for the application, usually beside each Pod.
  TLS is the encryption behind HTTPS, where the server proves its identity with a certificate.
  In **mutual TLS**, or mTLS, the client proves its identity too.
  The cost is running and managing the mesh.

This lesson uses Calico's WireGuard support, because Calico is already the network plugin here.

```figure
wireguard-tunnel
```

## How Calico's WireGuard works

When WireGuard is enabled, Calico's agent on each node, `calico-node`, does three things:

1. It creates a network interface called `wireguard.cali`.
2. It generates a **key pair**: a private key, which stays secret on the node, and a public key, which it shares as an annotation on the Node object.
3. It routes Pod traffic for other nodes through `wireguard.cali`, which encrypts it so that only the destination node can read it.

Traffic between Pods on the same node never leaves the node and is not affected.

## Turning it on

Calico reads its settings from a **FelixConfiguration** object named `default`.
Felix is the part of `calico-node` that programs routes and policy.
Enable WireGuard there:

```sh
kubectl patch felixconfigurations.crd.projectcalico.org default --type=merge -p '{"spec":{"wireguardEnabled":true}}'
```

`felixconfigurations.crd.projectcalico.org` is the full name of this kind of object, which Calico added to the cluster.
`--type=merge -p` changes only the fields in the JSON that follows.
Calico picks up the change on every node; nothing needs restarting.

## Checking it worked

The public keys appear on the nodes:

```sh
kubectl get nodes -o custom-columns='NAME:.metadata.name,WIREGUARD:.metadata.annotations.projectcalico\.org/WireguardPublicKey'
```

Before the change, the `WIREGUARD` column shows `<none>`.
Afterward, each node shows its own key, though one may take several seconds longer than the other.
The interface appears on each node, with byte counters that grow as Pods talk across nodes:

```sh
limactl shell --workdir=/tmp "$BRAINER_WORKER" ip -s link show wireguard.cali
```

`-s` adds statistics.
The number under `RX: bytes` counts data received through the tunnel, and the one under `TX: bytes` counts data sent.

```figure
wireguard-check
```

## Fix it

1. Look at the worker's interfaces with `limactl shell --workdir=/tmp "$BRAINER_WORKER" ip link`; there is no `wireguard.cali` yet.
2. Enable WireGuard in the `default` FelixConfiguration.
3. Confirm both nodes have a public key annotation and a `wireguard.cali` interface. Check the control plane with `$BRAINER_CONTROL_PLANE`.
4. Read the worker's counters, send a request from the frontend to Dispatch, and read them again; both numbers should be larger:

```sh
kubectl exec -n frontend deploy/trusted-client -- python -c "import urllib.request; print(urllib.request.urlopen('http://dispatch.dispatch.svc.cluster.local:8080/healthz', timeout=3).read().decode())"
```

## If something goes wrong

- **No `wireguard.cali` appears**: check the patch landed with `kubectl get felixconfigurations.crd.projectcalico.org default -o yaml`, and read `kubectl logs -n kube-system -l k8s-app=calico-node --tail=30` for WireGuard errors.
- **Jobs stop completing**: cross-node traffic is failing in the tunnel, often because of the packet size. Calico adjusts it automatically; give it a minute, then check the `calico-node` logs.
- **The counters do not grow**: the traffic you are watching may be between Pods on the same node. The frontend runs on the control plane and Dispatch on the worker, so their traffic always crosses.
