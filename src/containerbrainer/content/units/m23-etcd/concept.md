## What etcd holds, and what it does not

**etcd** is the database behind the Kubernetes API.
Every object you have created, every Deployment, Service, ConfigMap, and Secret, is stored there.
If etcd's data is lost, the cluster forgets everything it was told to run.
Backing it up and restoring it is a core CKA task.

An etcd backup is called a **snapshot**: a single file holding the whole database at one moment.
It is important to be clear about what a snapshot does *not* hold.
Dispatch's jobs live in PostgreSQL, on a volume on the worker.
An etcd snapshot remembers that the database's StatefulSet and claim exist, but not the rows inside the database.
Application data needs its own backups, like the ones you practiced in module 11.

```figure
etcd-scope
```

## Identity: why "the same name" is not enough

Every Kubernetes object gets a **UID**, a unique ID assigned when it is created.
If you delete a ConfigMap and create a new one with the same name and contents, it gets a new UID.
It is a different object that looks the same.
A real restore brings back the original object, with its original UID.

This lab has a ConfigMap called `maintenance-sentinel`, made only to be lost and recovered.
You will take a snapshot, delete the ConfigMap, and bring back the original.

```figure
etcd-restore
```

## Two places to type

You will move between two places in this lesson, so each step says which one it needs:

- **The control-plane VM**, where etcd runs. Open it from the lab terminal with the command below, and leave it with `exit`.
- **The lab terminal**, where `kubectl` and `python` work.

## Find etcd on the node

etcd runs as a static Pod on the control-plane node: the kubelet starts it from a file, `/etc/kubernetes/manifests/etcd.yaml`.
Open a shell on that VM and look at both:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"
sudo crictl ps --name '^etcd$'
sudo cat /etc/kubernetes/manifests/etcd.yaml
```

The first column of `crictl ps` is the container's ID; use it wherever you see `ETCD_CONTAINER_ID` below.
In the manifest, find these settings:

- `--name`, the member's name, which is the node's hostname;
- `--initial-advertise-peer-urls`, the address other members would use to reach it;
- `--cert-file`, `--key-file`, and `--trusted-ca-file`, the certificates it uses;
- the `hostPath` volume that puts the node's `/var/lib/etcd` directory inside the container.

## Take a snapshot

**In the control-plane VM.**
`etcdctl` is etcd's command-line client.
On an exam machine it is often installed on the node itself.
In this lab it is inside the etcd container, so you run it with `crictl exec`:

```sh
sudo crictl exec ETCD_CONTAINER_ID etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /var/lib/etcd/brainer-recovery.db
```

- `--endpoints` is the address where etcd listens.
- `--cacert` is the CA used to check that this really is your etcd.
- `--cert` and `--key` prove who you are, because etcd only answers clients with a trusted certificate.
- `snapshot save` writes the snapshot to the path you give.

Among the log lines, look for `Snapshot saved at /var/lib/etcd/brainer-recovery.db`.
Because `/var/lib/etcd` is mounted from the node, the file is on the node's disk too.

Older guides put `ETCDCTL_API=3` in front of `etcdctl`; current releases no longer need it.

Next, check the file with `etcdutl`, a tool that works on etcd files directly rather than talking to a running server:

```sh
sudo crictl exec ETCD_CONTAINER_ID etcdutl snapshot status /var/lib/etcd/brainer-recovery.db -w table
```

`-w table` prints the result as a table:

```text
┌──────────┬──────────┬────────────┬────────────┬─────────┐
│   HASH   │ REVISION │ TOTAL KEYS │ TOTAL SIZE │ VERSION │
├──────────┼──────────┼────────────┼────────────┼─────────┤
│ a58667f7 │     1139 │        621 │     6.2 MB │   3.7.0 │
└──────────┴──────────┴────────────┴────────────┴─────────┘
```

`REVISION` is a counter that etcd increases with every change, and `TOTAL KEYS` counts the stored entries.
Your numbers will differ, but neither should be 0.
The snapshot contains Secrets and credentials, so keep it inside the VM and never copy it into your notes.

## Lose something

**In the lab terminal.**
Note the original UID, then run the supplied helper:

```sh
kubectl get configmap maintenance-sentinel -n default -o jsonpath='{.metadata.uid}'; echo
python -m containerbrainer.fixtures.recovery stage-loss
kubectl get configmap maintenance-sentinel -n default
```

The helper checks that your snapshot is readable, records its revision, and deletes `maintenance-sentinel`.
The last command now reports `NotFound`.

## Restore into a new directory

**In the control-plane VM.**
Restoring never overwrites the directory etcd is using.
Instead, `etcdutl snapshot restore` writes a complete new data directory, and you then point etcd at it:

```sh
sudo crictl exec ETCD_CONTAINER_ID etcdutl snapshot restore /var/lib/etcd/brainer-recovery.db \
  --data-dir=/var/lib/etcd/brainer-restored \
  --name=MEMBER_NAME \
  --initial-cluster=MEMBER_NAME=PEER_URL \
  --initial-advertise-peer-urls=PEER_URL \
  --bump-revision=1000000000 --mark-compacted
```

Replace `MEMBER_NAME` and `PEER_URL` with the `--name` and `--initial-advertise-peer-urls` values from the manifest.
`--initial-cluster` needs both, joined by `=`; the manifest’s own `--initial-cluster` line shows how the result should look.

- `--data-dir` is the new directory to write. It must be new or empty.
- `--name`, `--initial-cluster`, and `--initial-advertise-peer-urls` say who the restored member is and list every member. They must match the running configuration.
- `--bump-revision` and `--mark-compacted` protect Kubernetes from old information.

Here is why the last two matter.
Restoring rewinds etcd's revision counter to the snapshot's.
Controllers remember the last revision they saw, and a rewound counter could make them trust out-of-date information.
`--bump-revision` moves the counter far ahead of anything they saw.
`--mark-compacted` tells them the old history is gone, so they read everything again.
The size of the bump here is chosen for this small lab, not a production rule.

The command prints many `info` lines, and the last one says `restored snapshot`.
Older guides use `etcdctl snapshot restore`; current etcd moved that job to `etcdutl`.

## Point etcd at the restored data

**Still in the control-plane VM.**
Keep a copy of the manifest outside the manifests directory, then edit the original:

```sh
sudo cp /etc/kubernetes/manifests/etcd.yaml /var/lib/brainer/etcd-before-restore.yaml
sudo nano /etc/kubernetes/manifests/etcd.yaml
```

Near the end, change only the `path` of the `etcd-data` volume:

```yaml
  - hostPath:
      path: /var/lib/etcd/brainer-restored
      type: DirectoryOrCreate
    name: etcd-data
```

Leave the container's `mountPath` and its `--data-dir` flag unchanged.
The container still sees its data at the same place, but it is now the restored directory.
Never keep a backup copy in `/etc/kubernetes/manifests`; the kubelet would try to run it too.

The kubelet notices the change and restarts etcd.
The API is unavailable for about a minute, so `Unable to connect to the server` is expected.

## Check that it really recovered

**In the lab terminal.**

```sh
python wait-control-plane.py
kubectl get configmap maintenance-sentinel -n default -o jsonpath='{.metadata.uid}'; echo
kubectl get nodes
```

`wait-control-plane.py` retries for up to four minutes, until the API answers and the scheduler places a fresh test Pod.
Then it removes that Pod.
The UID should match the one you noted.

The restore rolled back every object to the moment of the snapshot, not only this ConfigMap.
Restored objects also briefly show the status they had then, so give controllers a minute before trusting `kubectl get`.

Check work compares the sentinel's UID with the original.
It checks that etcd's revision jumped ahead and that the old revision is compacted.
It also schedules a new Pod, sends a new job, and looks for the database row written before the snapshot.
That row was never part of this restore.

## If something goes wrong

- **`snapshot save` never finishes**: check `--cacert`, `--cert`, and `--key`. Without a trusted certificate, `etcdctl` keeps waiting instead of reporting an error. Press Control-C, then try again.
- **`stage-loss` ends with `no such file or directory`**: there is no snapshot at `/var/lib/etcd/brainer-recovery.db`. Nothing was deleted, so take the snapshot at exactly that path first.
- **`data-dir ... not empty or could not be read`**: an earlier restore already wrote there. Remove only that new directory with `sudo rm -r /var/lib/etcd/brainer-restored`, as long as etcd is not using it yet, then restore again.
- **`couldn't find local name`**: `MEMBER_NAME` differs between `--name` and `--initial-cluster`. Copy both from the manifest’s `--name`.
- **`crictl exec` cannot find the container**: its ID changes whenever etcd restarts. Run `sudo crictl ps --name '^etcd$'` again.
- **`wait-control-plane.py` gives up after four minutes**: in the VM, run `sudo crictl ps -a --name '^etcd$'` and read the newest container’s log with `sudo crictl logs`. A mistyped `path` starts etcd on an empty directory.
