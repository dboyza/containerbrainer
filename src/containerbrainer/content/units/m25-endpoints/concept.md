## What a Pod can reach on its node

A Pod runs on a node, and by default its network traffic can go anywhere the node's network goes.
That includes two places that belong to the node, not to any application.

The first is the **instance metadata service**.
Cloud providers run it at the special address `169.254.169.254` on every virtual machine.
Programs on the machine ask it for facts about the machine and, importantly, for short-lived credentials that carry the machine's cloud permissions.
A Pod that can reach it can often borrow those permissions, which is how many real cluster breaches began.
This lab has no cloud, so ContainerBrainer runs a practice stand-in at the same address on each node, serving a harmless fake credential.

The second is the **kubelet API** on port 10250 of every node, which you secured in the previous lesson.
Even with authentication on, an ordinary application Pod has no reason to connect to it.
An endpoint that Pods cannot reach is one they cannot attack.

```figure
node-endpoints
```

## See the exposure

The `frontend` namespace holds two client Deployments, `trusted-client` and `untrusted-client`.
Ask one of them to fetch the practice credential:

```sh
kubectl exec -n frontend deploy/untrusted-client -- python -c "import urllib.request; print(urllib.request.urlopen('http://169.254.169.254/latest/meta-data/iam/security-credentials/node-role', timeout=3).read().decode())"
```

`python -c` runs the short program in quotes, which here opens the address and prints the reply.
The fake credential prints, including `BRAINER-PRACTICE-ONLY`.

Next, try the kubelets.
`kubectl get nodes -o wide` lists each node's address in its `INTERNAL-IP` column.
Run this once for each node, replacing `NODE_IP` with its address:

```sh
kubectl exec -n frontend deploy/untrusted-client -- python -c "import socket; socket.create_connection(('NODE_IP', 10250), timeout=3); print('connected')"
```

This only opens a connection and sends nothing, but `connected` shows that the port is within reach.

## Egress policies are allowlists

You wrote NetworkPolicies in module 17.
An **egress** rule controls traffic leaving the selected Pods.
Once a policy with `policyTypes: [Egress]` selects a Pod, that Pod may send only what some rule allows.
A list like that, of what is allowed with everything else refused, is an **allowlist**.

The supplied `frontend-egress.yaml` has a single rule, `- {}`, which allows everything, so it protects nothing.
Replace it with rules for exactly what the clients need:

- **DNS**: Pods look up Service names through CoreDNS, which runs in `kube-system` with the label `k8s-app: kube-dns`, on port 53 over UDP and TCP.
- **The Dispatch API**: Pods labeled `app: dispatch` in the `dispatch` namespace, on port 8080.

```figure
egress-allowlist
```

Each egress rule has two parts: `to` says where, and `ports` says which ports.
The entries under `to` work like the `from` entries you met in module 17.
Selectors in the same list item must both match: "these Pods in that namespace".
Written as two list items, either is enough: "any Pod in that namespace, or these Pods in the policy's own namespace".
That is a common mistake, and it allows more than you meant.

Use the port the Pod listens on, 8080.
Policies are checked after a Service's address has been replaced by a Pod's.

Traffic to the metadata address and to the nodes matches no rule, so it is dropped.
You could instead use an `ipBlock` rule, which allows a range of addresses except the ones you list under `except`.
An allowlist is safer, because it also stops destinations you have not thought of.

## Fix it

1. Edit `frontend-egress.yaml` so it allows only DNS and the Dispatch API, as described above.
2. Apply it with `kubectl apply -f frontend-egress.yaml`.
3. Repeat the metadata request and the port 10250 connections from both clients, `untrusted-client` and `trusted-client`. Each should now end with `timed out`.
4. Confirm that the trusted client still reaches Dispatch:

```sh
kubectl exec -n frontend deploy/trusted-client -- python -c "import urllib.request; print(urllib.request.urlopen('http://dispatch.dispatch.svc.cluster.local:8080/healthz', timeout=3).read().decode())"
```

It should print a reply containing `"status": "ok"`.

## If something goes wrong

- **The trusted client's request to Dispatch ends with `Try again`**: the name could not be looked up, so the DNS rule is missing or does not match. Check its port, both protocols, and both labels.
- **The trusted client's request to Dispatch ends with `timed out`**: the name was found, but the Dispatch rule does not match. Check that it uses port 8080 and that both selectors sit in one list item.
- **The metadata request still succeeds**: some rule still allows every destination. Run `kubectl describe networkpolicy -n frontend frontend-egress` and look for `To: <any>`; it comes from `- {}` or from a rule with no `to`.
- **Only one client is blocked**: the policy's `podSelector` must be `{}` to select every Pod in the namespace.
