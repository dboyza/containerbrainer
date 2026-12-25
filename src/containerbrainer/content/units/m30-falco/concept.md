## Watching what containers do

Everything so far in this phase has been prevention: settings that stop bad things happening.
Prevention is never complete, so you also need **detection**: noticing when something unexpected happens while workloads run.

**Falco** is a detection tool that runs on each node.
It watches system calls as they happen, adds the container, Pod, and namespace each came from, and checks them against **rules**.
When a rule matches, Falco writes an alert.
This is **behavioral detection**.
It does not look for known malware files.
It looks for actions that should not happen, such as a shell starting inside a web server or a process reading a password file.

```figure
falco-pipeline
```

## Running Falco

This lab installed Falco on the worker, together with a systemd unit for it, but it is not running yet.
Falco sees system calls through **eBPF**, a Linux feature that runs small, checked programs inside the kernel without changing the kernel itself.

```sh
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo systemctl enable --now falco
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo journalctl -u falco -f
```

`enable --now` starts it and keeps it starting at boot.
Its alerts go to standard output, which systemd stores in the journal; `journalctl -u falco -f` follows them, and Control-C stops following.
Falco ships with default rules in `/etc/falco/falco_rules.yaml`, and loads extra rule files from `/etc/falco/rules.d`.

## Writing a rule

A rule has a name, a condition, an output, and a priority:

```yaml
- rule: Shell in application container
  desc: A shell process started inside a container in an application namespace.
  condition: >
    spawned_process and container
    and proc.name in (sh, bash, dash, ash)
    and k8s.ns.name in (billing, dispatch, frontend)
  output: >
    Shell in application container
    (namespace=%k8s.ns.name pod=%k8s.pod.name command=%proc.cmdline parent=%proc.pname)
  priority: WARNING
```

- `condition` decides which events match. `and` requires both sides, and `in (...)` matches any name in the list. The `>` after it means the text continues on the lines below.
- `spawned_process` and `container` are **macros**, short names for longer conditions, from the default rules. They mean that a new program started, and that it is in a container rather than on the node itself.
- `proc.name`, `k8s.ns.name`, and `k8s.pod.name` are **fields**: facts about the event. Falco gets Pod and namespace names from the container runtime.
- `output` is the alert text; `%field` inserts a field's value, so the alert says exactly which Pod did what.
- `priority` ranks the alert, from `DEBUG` up to `EMERGENCY`.

```figure
falco-rule
```

Open a shell on the worker with `limactl shell --workdir=/tmp "$BRAINER_WORKER"` to write and test rules there.
`-V` checks a rule file without starting Falco.
Name the default rules first, so that their macros are available to yours:

```sh
sudo falco -V /etc/falco/falco_rules.yaml -V /etc/falco/rules.d/brainer.yaml
```

Each file should end with `Ok`.
If Falco is already running, `sudo systemctl restart falco` loads the new rule.

When Falco starts, it logs many lines about itself, and some mention a missing `tracepoint`; those are harmless here.
An alert from this rule contains text like this:

```text
Warning Shell in application container (namespace=... pod=... command=... parent=...)
```

To show only the alerts, without the start-up lines, filter the journal:

```sh
sudo journalctl -u falco --no-pager -o cat | grep 'Shell in'
```

`-o cat` prints each message without the date and host name in front.

## Fix it

1. Create `/etc/falco/rules.d/brainer.yaml` on the worker.
   Add a rule that alerts when a shell starts in a container in the `billing`, `dispatch`, or `frontend` namespaces.
   The output must name the namespace and Pod.
2. Validate it with `falco -V`, then enable and start Falco.
3. Follow the alerts. Something keeps starting shells; find which namespace and workload it is.
4. Write it into `finding.txt` in your workspace as `NAMESPACE/NAME`, where `NAME` is the Deployment or the Pod.

## If something goes wrong

- **`Undefined macro 'spawned_process'`**: you checked your file alone. Name `/etc/falco/falco_rules.yaml` first in the same command. If the message shows another spelling, correct it in your rule.
- **`filter_check called with nonexistent field`**: a field name is wrong. The namespace, for example, is `k8s.ns.name`.
- **`Job for falco.service failed`**: usually a rule file does not load. Run `falco -V` again, or read `sudo journalctl -u falco -n 30`.
- **No alerts appear**: check that Falco is running with `systemctl status falco`, and that your condition's namespace list includes `billing`. Shells start every fifteen seconds, and an alert can take a few seconds more to reach the journal.
