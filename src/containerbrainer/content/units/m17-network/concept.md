## Deciding which Pods may talk to which

By default, every Pod in a cluster can connect to every other Pod.
A **NetworkPolicy** narrows that down: it picks some Pods and says which traffic they may receive (**ingress**) or send (**egress**).
Policies are enforced by the cluster’s network plugin.
This lab uses kindnet, the plugin kind clusters ship with, which enforces them.
The clusters you build yourself later use Calico, which enforces them too.
On a plugin without NetworkPolicy support, the objects are accepted and silently do nothing.

## How policies combine

- A Pod that no policy selects accepts and sends all traffic.
- Once a policy selects a Pod for a direction, that Pod is **isolated** in that direction. Only traffic that some policy allows gets through.
- Policies only ever add permissions. There is no “deny” rule; if two policies select a Pod, traffic allowed by either gets through.
- Replies to an allowed connection are allowed automatically.
- A connection between two Pods needs permission at both ends: egress for the sender, and ingress for the receiver.

A **default-deny** policy selects every Pod and allows nothing:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

`podSelector: {}` means “every Pod in this namespace”.
With `policyTypes` listed and no rules, nothing is allowed.
Be careful: `ingress: [{}]`, a rule with nothing in it, means the opposite: allow all ingress.

```figure
netpol-default-deny
```

## Allowing specific traffic

```yaml
spec:
  podSelector:
    matchLabels: {app: dispatch}
  policyTypes: [Ingress]
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: frontend
      podSelector:
        matchLabels:
          app: trusted
    ports:
    - protocol: TCP
      port: 8080
```

This lets Pods labeled `app: trusted` **in** the `frontend` namespace reach Dispatch on port 8080.

The indentation of the `from` list is the single most common NetworkPolicy mistake:

- `namespaceSelector` and `podSelector` in the **same** list item (one `-`) must **both** match.
- In **separate** list items (two `-`), **either** one is enough.

Three details help when you read a real policy:

- A `podSelector` with no `namespaceSelector` means Pods in the policy’s own namespace.
- An empty selector, `namespaceSelector: {}`, means every namespace.
- Every namespace automatically has the label `kubernetes.io/metadata.name` set to its name, which makes it easy to select.

```figure
netpol-and-or
```

## Don’t forget DNS

Once egress is denied, Pods cannot even look up names.
Allow traffic to the cluster’s DNS Pods (CoreDNS, in `kube-system`) on port 53, over **both UDP and TCP**.
DNS usually uses UDP but falls back to TCP for larger answers, and allowing only UDP causes confusing, intermittent failures.

## This lab

The `dispatch` namespace starts with ingress and egress denied for every Pod.
Other policies then open the paths Dispatch needs:

- `allow-dns` lets every Pod look up names.
- `allow-business-reads` lets the trusted frontend reach the API.
- The rest let the API and workers reach PostgreSQL and Redis, and let the inventory Pod reach the Kubernetes API.

The first two are wrong.
Look at what the cluster holds, then compare it with `network.yaml`:

```sh
kubectl get networkpolicy
kubectl describe networkpolicy allow-business-reads
kubectl get pods -n frontend -o wide --show-labels
kubectl get pods -l app=dispatch -o wide
```

`kubectl describe` prints each item under `from` separately:

```text
    From:
      NamespaceSelector: kubernetes.io/metadata.name=frontend
    From:
      NamespaceSelector: <none>
      PodSelector: app=trusted
```

Two `From:` blocks mean two alternatives.
After your fix there should be one block that holds both selectors.

In `network.yaml`, the second item under `from` has its own `namespaceSelector: {}`.
So it lets in Pods labeled `app: trusted` from *any* namespace.
When you join the two items into one, keep the selector that names `frontend` and delete the empty one.
One item can hold only one `namespaceSelector`.

## Testing a policy properly

A blocked connection only means something if you also show that an allowed connection works.
Otherwise you cannot tell a working policy from a broken service.
Check work tests a whole set of paths, across two nodes:

- the trusted frontend reaches the API (must work);
- an untrusted frontend Pod, and a trusted-looking Pod in the wrong namespace, cannot;
- DNS works over both UDP and TCP;
- the frontend cannot reach the database;
- the API cannot reach an outside test target that the frontend *can* reach.

You can try a path by hand from any of the client Pods:

```sh
kubectl exec deployment/trusted-client -n frontend -- python -c 'import urllib.request; print(urllib.request.urlopen("http://dispatch.dispatch.svc.cluster.local:8080/healthz", timeout=3).status)'
```

It prints `200` when the connection is allowed.
Repeat it with `deployment/untrusted-client`, and with `deployment/outside-client -n brainer-observer`.
Before your fix all three print `200`.
Afterwards the last two wait three seconds, then print a long Python error that contains `timed out`.
A blocked connection times out because the network drops its packets without answering.

NetworkPolicy controls which connections are allowed.
It is not encryption, and it does not check who a user is.
Traffic from the nodes themselves can behave differently, which is why this lab only tests Pod-to-Pod traffic.

## If something goes wrong

- **The client in `brainer-observer` still gets `200`**: the joined item kept the empty `namespaceSelector: {}`. Delete that line and keep the selector that names `frontend`.
- **The untrusted client still gets `200`**: the two selectors are still separate items. Only one `-` should start an item under `from`.
- **The trusted client times out**: check the port and both labels, then look at the live policy with `kubectl describe networkpolicy allow-business-reads`.
- **`Try again`** or another name lookup error: DNS is blocked. Check that `allow-dns` still has its UDP rule beside the new TCP one.
- **Check work fails and you cannot tell which path**: open **Measured state** in the result. Each path is listed with `true` for connected and `false` for blocked.
