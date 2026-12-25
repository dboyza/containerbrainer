## Ready nodes, but lost packets

Two nodes can both show Ready while traffic between their Pods is silently dropped.
That is because node health and Pod traffic travel differently:

- The kubelet reports to the API server over the **node network**, `192.168.104.0/24`.
- Pods get addresses from `10.244.0.0/16`. Calico, the Pod network you installed in the join lesson, carries their traffic between nodes with **VXLAN**.

VXLAN puts each Pod packet inside an ordinary packet between the two node addresses.
That outer packet uses UDP, a simple way to send data, on port **4789**.
Block UDP 4789 and the nodes stay Ready, but Pods on different nodes can no longer reach each other.

```figure
two-paths
```

## This lab

Dispatch’s API and database run on the worker.
The **trusted frontend** is a small client Pod on the control plane, so its requests must cross between the machines.
CoreDNS runs on the control plane too, so the API’s DNS lookups must cross in the other direction.
Without them the API cannot find its database, and its Pods stop being ready.

Someone has added a firewall rule on the control-plane VM that drops UDP port 4789.

**iptables** is a Linux tool that lists and changes a machine’s firewall rules.
Rules are kept in **tables**, and each table has **chains**: lists of rules that are checked at a certain moment.
This rule is in the `PREROUTING` chain of the `raw` table, the very first place an incoming packet is checked.
So the frontend’s request leaves, but the reply is dropped as it arrives.

## Worked example: find the path

Run every command in this lesson in the lab terminal.
The ones that start with `limactl shell` run inside the VM they name, then return.

```sh
kubectl get nodes -o wide
kubectl get pods -n frontend -o wide
kubectl get pods -l app=dispatch -o wide
```

Both nodes are `Ready`, but the API Pods show `0/1`: they are running, and not ready.
The `NODE` column shows where each Pod runs, and `IP` shows its address.
Choose one API Pod’s IP, and request it from the frontend, using that address in place of `POD_IP`:

```sh
kubectl exec -n frontend deployment/trusted-client -- python -c 'import urllib.request; print(urllib.request.urlopen("http://POD_IP:8080/healthz", timeout=5).read().decode())'
```

After five seconds it prints a long Python error that ends with `<urlopen error timed out>`.
`/healthz` needs no database, so this failure is about the path, and the packets between the nodes are the next thing to check.

## Find the rule

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" ip -d link show vxlan.calico
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo iptables -t raw -nvL PREROUTING --line-numbers
```

The first command shows Calico’s VXLAN connection on that node, with `dstport 4789` in its details.
It exists, but that is not proof that traffic flows.

The second lists the firewall rules: `-t raw` chooses the table, `-L PREROUTING` lists that chain, and `-n` keeps addresses as numbers.
`-v` adds packet counters, and `--line-numbers` numbers the rules.
Look for a line like this, shortened here; its number may be 1 or 2:

```text
num   pkts bytes target   prot   source      destination
1       63  7794 DROP     17     0.0.0.0/0   0.0.0.0/0    udp dpt:4789 /* brainer-...-vxlan */
```

`target` is what happens to a matching packet, and `dpt` is its destination port.
`17` is the standard number for UDP, and `0.0.0.0/0` means any address.
A warning about `iptables-legacy` tables is harmless here.

`pkts` counts the packets the rule has matched.
Repeat the frontend’s request, then list the rules again.
A count that rises on a `DROP` rule while your request fails is your evidence.

## Remove only that rule

Delete exactly the rule you found, by repeating its full match with `-D`:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo iptables -t raw -D PREROUTING -p udp --dport 4789 -m comment --comment "brainer-$BRAINER_LAB-vxlan" -j DROP
```

- `-p udp --dport 4789` matches UDP packets going to port 4789.
- `-m comment --comment` matches the note that was stored with the rule.
- `-j DROP` is what the rule does to a matching packet.

Matching the whole rule is safer than deleting it by number.
Calico keeps its own rule in this chain and can move it to the top, so the numbers can change between two listings.
A number you noted earlier may now belong to Calico’s rule.

Never flush the whole firewall with `iptables -F`: Calico and kube-proxy rely on many other rules.

## Prove it works

Repeat the request to the Pod IP.
It should now answer with `"status": "ok"`.

Different requests test different layers:

- A request straight to the API **Pod IP** tests packet delivery alone, without DNS or Services.
- A request to the **Service name**, here `dispatch.dispatch`, adds DNS and Service routing. The second part is the namespace, because the frontend is in a different one.
- `/healthz` shows the process answers; `/readyz` or a real job also tests its dependencies.

```figure
testing-layers
```

Check work requests an API Pod IP from the frontend, then tests a fresh Service by name and by ClusterIP.
It also runs a real job, and confirms the original data is still there.

## If something goes wrong

- **`Bad rule (does a matching rule exist in that chain?)`**: nothing matches what you typed, or the rule is already gone. `$BRAINER_LAB` is empty inside the VM, so run the command from the lab terminal, not from a VM shell.
- **The counter does not rise**: the packets were not sent across the nodes. Check that you used an API Pod’s IP, and made the request from the `frontend` namespace.
- **The request still times out after the deletion**: list the rules again. If a `DROP` rule for port 4789 is still there, you deleted a different one.
- **The Pod IP works, but the Service name gives `Connection refused`**: the packets are fine, but no API Pod is ready yet. Wait until `kubectl get pods -l app=dispatch` shows `1/1`, then try again.
