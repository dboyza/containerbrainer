# Names and DNS

Computers find each other by numeric addresses such as `10.96.0.10`.
People and programs prefer names such as `dispatch`.
**DNS**, the Domain Name System, is the service that turns names into addresses.
This is called **resolving** a name.

The first two sections help with every networked lab.
The rest is about Kubernetes, so come back to it when you reach module 7.
Three Kubernetes words appear there:

- A **Pod** is one or more containers that run together and share a network address.
- A **Service** is a stable name and address in front of a changing set of Pods.
- A **namespace** is a named area inside a cluster that groups related objects.

## A name is not a working service

Resolving a name only gives you an address.
It does not tell you whether anything is listening there, whether traffic is allowed through, or whether the application works.
When a request fails, check the name first, then the connection, then the application, one step at a time.

## Short names depend on where you ask from

Docker Compose runs several containers together and gives them a shared network.
On that network, each service name from the Compose file, such as `db`, works as a name.

In Kubernetes, a Service named `dispatch` in the `dispatch` namespace has a full name of `dispatch.dispatch.svc.cluster.local`.
The parts are the Service, its namespace, the word `svc`, and the cluster’s own domain, `cluster.local`.
Programs usually use the short name `dispatch`, and the Pod’s DNS settings add the rest.
The endings they add are called **search suffixes**.
That shortcut assumes the same namespace.
From a Pod in a different namespace, use at least `dispatch.dispatch`.

```figure
dns-search-suffixes
```

Your own computer does not use the cluster’s DNS, so these names only work from inside the cluster.

## Looking a name up

Cluster names work only inside the cluster, so run the lookup in a Pod.
`kubectl exec` does that: everything after `--` runs inside the container.

```sh
kubectl exec deployment/dispatch -n dispatch -- nslookup dispatch.dispatch.svc.cluster.local
kubectl exec deployment/dispatch -n dispatch -- cat /etc/resolv.conf
```

`nslookup` asks DNS for a name and prints the answer.
Look for the address under the name you asked for; the first address printed belongs to the DNS server itself.
`/etc/resolv.conf` shows which DNS server the Pod uses and, on its `search` line, the suffixes it adds to short names.

Some images do not include `nslookup`.
An error saying the program was not found means the tool is missing, not that DNS is broken.
If the image has Python, use this instead:

```sh
kubectl exec deployment/dispatch -n dispatch -- python -c 'import socket; print(socket.gethostbyname("dispatch"))'
```

It prints the address, or an error that ends with a line about the name if the lookup failed.

## How a request reaches a Service

1. The program resolves the Service’s name. For a normal Service, DNS returns one stable virtual address, the **ClusterIP**.
2. Kubernetes forwards traffic sent to that address to one of the ready Pods the Service has selected, called its **endpoints**.
3. That Pod’s application handles the request.

So a Service name can resolve perfectly while the Service has no ready endpoints behind it, and every request still fails.

```figure
service-name-to-pod
```

A **headless** Service has no ClusterIP; DNS returns the Pods’ own addresses instead.
A **StatefulSet**, which runs Pods that need fixed identities such as databases, uses this so each Pod has its own name.

## Network policies can block DNS too

A **network policy** is a Kubernetes rule about which connections a Pod may make or receive.
A policy that blocks all outgoing traffic also blocks DNS lookups.
DNS uses port 53 over UDP, and sometimes TCP.
If you allow a Pod to reach its database port but not DNS, it still cannot find the database by name.

```figure
dns-blocked-by-policy
```

## DNS needs to stay available

DNS in a cluster is provided by a program called **CoreDNS**, which itself runs in Pods.
If every CoreDNS Pod runs on one machine and that machine fails, no name in the cluster resolves.
That is why clusters run several copies on different machines.

## Check your understanding

A Service name resolves, but connecting to it fails.
Why is changing the name not yet the right fix, and what would you check next?
