## Three ways to reach Dispatch

Pods come and go, and each new Pod gets a new IP address.
A **Service** gives clients one stable name and address that always leads to whichever matching Pods are ready.
In module 7 you saw how a Service chooses its Pods by their labels.
Now you’ll look at the three common **types** of Service, and when each is used.

| Type | Reachable from | Typical use |
| --- | --- | --- |
| **ClusterIP** (the default) | inside the cluster only | one app calling another, such as the API calling PostgreSQL |
| **NodePort** | a fixed port on every node | simple testing, or behind your own load balancer |
| **LoadBalancer** | an address given out by a load balancer | letting users outside the cluster reach an app |

A **load balancer** is a front door that accepts connections at one address and shares them among several servers.
Each type builds on the one before: a NodePort Service also has a ClusterIP, and a LoadBalancer Service normally also has a NodePort.

```figure
service-types
```

## Ports: three numbers that are easy to mix up

```yaml
ports:
- port: 8080
  targetPort: 8080
  nodePort: 30080
```

- `port` is what clients of the Service connect to.
- `targetPort` is where the application listens inside the Pod. For Dispatch that is 8080.
- `nodePort` is the port opened on every node, normally between 30000 and 32767. Only NodePort and LoadBalancer Services have one.

If `targetPort` is wrong, the Service still finds its Pods, but every connection to them fails.
The `containerPort` in a Deployment does not help: it only documents a port, and does not make the application listen there.

```figure
service-ports
```

## See what each Service really reaches

This lab has one Service of each type: `dispatch`, `dispatch-node`, and `dispatch-public`.
Look at all three, then at the Pods they should reach:

```sh
kubectl get services
kubectl get endpointslices
kubectl get pods -l app=dispatch -o wide
```

The second command shows something like this:

```text
NAME                    ADDRESSTYPE   PORTS     ENDPOINTS               AGE
dispatch-7w298          IPv4          9090      10.244.0.8,10.244.0.9   7s
dispatch-node-4xjzb     IPv4          9090      10.244.0.8,10.244.0.9   7s
dispatch-public-8lz84   IPv4          <unset>   <unset>                 7s
```

- Each name starts with the name of the Service.
- ENDPOINTS lists the Pod addresses it sends traffic to. Compare them with the Pods’ IPs.
- PORTS shows the `targetPort`. Compare it with 8080.
- `<unset>` means the Service’s selector matched no Pods.

The other Services, `db` and `queue`, are healthy, so leave them alone.

After you edit the files, `sh run.sh` applies all of them.

## Test ClusterIP, from inside the cluster

```sh
kubectl exec deployment/dispatch -c api -- python -c 'import urllib.request; print(urllib.request.urlopen("http://dispatch:8080/healthz").read().decode())'
```

This runs a small Python request inside a Dispatch Pod, as in module 7.
A working path prints a reply containing `"service": "dispatch"`.
A failing one prints many lines of Python; only the last line starting with `urllib.error` matters.

The name `dispatch` works because Kubernetes gives every Service a DNS name.
From another namespace you must add the Service’s namespace after a dot: `dispatch.dispatch`.
The full form is `dispatch.dispatch.svc.cluster.local`: the Service, its namespace, then an ending shared by the whole cluster.

## Test NodePort, from your computer

This lab connects node port 30080 to `$BRAINER_PORT` on your computer:

```sh
curl --fail "http://127.0.0.1:$BRAINER_PORT/healthz"
```

## Test LoadBalancer, from the cluster’s network

Creating a LoadBalancer Service asks the cluster for an external address.
In a cloud, the provider creates a real load balancer.
A local cluster has nothing that answers, so the Service would stay `<pending>` forever.
This lab runs **MetalLB**, an add-on that hands out addresses on the cluster’s private Docker network.

That network may not be reachable from your computer’s own programs.
A temporary container on the same network plays the part of the outside client:

```sh
LB_IP=$(kubectl get service dispatch-public -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
echo "$LB_IP"
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" --network "$BRAINER_NETWORK" "$BRAINER_BUSYBOX_IMAGE" wget -T 5 -qO- "http://$LB_IP:8080/healthz"
```

- `-o jsonpath=...` pulls one value out of the Service; here, the address MetalLB assigned. `LB_IP=$(...)` saves it for the next commands.
- `wget -qO-` is BusyBox’s version of a quiet `curl`: it prints the reply. `-T 5` gives up after five seconds.

An address alone proves little: the starter already has one, yet no request succeeds.

## Create a Service quickly

`kubectl expose` creates a Service that selects a Deployment’s Pods for you:

```sh
kubectl expose deployment dispatch --name=demo --port=8080 --target-port=8080 --type=NodePort --dry-run=client -o yaml
```

It copies the Deployment’s selector, which avoids label typos.
Without `--dry-run=client -o yaml`, it would create the Service for real.

## Two special kinds of Service

A Service with `clusterIP: None` is called **headless**.
Its DNS name returns the Pods’ own addresses instead of one shared address.
The StatefulSet lesson uses one so that a single database Pod can be reached by name.

An **ExternalName** Service has no Pods behind it at all.
Its DNS name simply answers with another DNS name, so applications can use a stable internal name for something outside the cluster:

```sh
kubectl create service externalname billing --external-name billing.example.com --dry-run=client -o yaml
```

Inside the cluster, `billing` would then lead to `billing.example.com`.
Nothing checks that the outside address works.

## If something goes wrong

- **`Connection refused` from the Python request**: the Service found its Pods, but nothing listens on that port. Check the `targetPort` of `dispatch` in `platform.yaml`.
- **`curl: (52) Empty reply from server`**: the same mistake on the NodePort path. Check `targetPort` in `nodeport.yaml`, and keep `nodePort` at 30080.
- **`wget: can't connect to remote host … No route to host`**: the LoadBalancer has an address but no Pods behind it. Check its selector against `kubectl get pods --show-labels`.
- **`curl` to the LoadBalancer address times out on your computer**: that network is not reachable from there. Use the `docker run` command.
- **Nothing changed after your edit**: save the files, then run `sh run.sh`. Each Service you changed should be reported as `configured`.
