## Give the database storage that outlives its Pod

Until now, Dispatch’s database has kept its data in an `emptyDir`, which is deleted with the Pod.
In this lesson you’ll connect it to **persistent storage** and prove the data survives when the Pod is replaced.

## Three objects, one chain

Kubernetes separates *asking for* storage from *providing* it:

- A **PersistentVolumeClaim (PVC)** is a request, such as “I need 1 GiB that one node can read and write.” It lives in your namespace.
- A **PersistentVolume (PV)** is a real piece of storage that can satisfy one claim. It belongs to the whole cluster.
- A **StorageClass** describes a kind of storage and how to create PVs of that kind automatically.

A StorageClass names a **provisioner**, the program that creates the storage.
When a claim asks for a StorageClass, its provisioner creates a matching PV.
This is **dynamic provisioning**.
Kubernetes then pairs the two, and both show the status **Bound**.

The chain from database to disk looks like this:

```figure
storage-chain
```

A claim that the Pod does not use does nothing for your data.
That is this lab’s fault: the claim `dispatch-data` exists, but the database still uses an `emptyDir`.

The model below lets you remove each link in that chain and see which data is lost with it.

```figure
storage-model
```

## The claim and the Pod in YAML

The workspace’s `claim.yaml` is already correct:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: dispatch-data
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: standard
  resources:
    requests:
      storage: 1Gi
```

The **access mode** says how the storage may be shared:

| Mode | Who may mount it |
| --- | --- |
| **ReadWriteOnce (RWO)** | one *node* at a time, for reading and writing. Several Pods on that node could share it. |
| **ReadOnlyMany (ROX)** | many nodes, for reading only |
| **ReadWriteMany (RWX)** | many nodes, for reading and writing. The storage must support it, as a network file system does. |
| **ReadWriteOncePod (RWOP)** | exactly one Pod, for reading and writing |

None of these makes it safe for two database servers to write the same files.

On the Pod’s side, a `persistentVolumeClaim` volume takes the place of `emptyDir: {}`:

```yaml
volumes:
- name: data
  persistentVolumeClaim:
    claimName: dispatch-data
```

The volume’s name stays `data`, so the container’s `volumeMounts` entry does not change.

## Why a claim can sit in Pending

```sh
kubectl get storageclass
kubectl describe pvc dispatch-data
```

This lab’s `standard` class has the binding mode `WaitForFirstConsumer`.
It creates no PV until a Pod that uses the claim is given a node, so the storage can be made on that same node.
Until then the claim is `Pending`, and its events say `waiting for first consumer to be created before binding`.
Pending is normal here; read the events before assuming something is broken.

```figure
wait-first-consumer
```

## Change the database’s storage safely

A Deployment normally starts the new Pod before stopping the old one.
Two database servers using the same files, even briefly, could damage them.
The **Recreate** strategy stops the old Pod first:

```yaml
spec:
  strategy:
    type: Recreate
```

This `spec` is the Deployment’s own, so `strategy` lines up with `replicas` and `template`, not with `containers`.

Apply both changes and wait for the new database:

```sh
sh run.sh
kubectl rollout status deployment/db --timeout=120s
kubectl get pvc,pv
```

The claim and its new PV should both read `Bound`.

## Prove the data survives

The workspace includes `storage-proof.py`.
It writes a unique marker into PostgreSQL and records the current Pod’s UID.
Then it deletes the database Pod, waits for the replacement, and reads the marker back.
It interrupts the database on purpose, so only run it in this practice lab.

```sh
python storage-proof.py
kubectl get pods -l app=db -o wide
```

Success prints `A different Pod UID reads the original durable database marker.`
The data outlived the Pod.

## Two objects to recognize for the CKA exam

You do not need these for the task, so there is nothing to apply here.

**A PV you create yourself.**
If there is no provisioner, you write the PV by hand, which is called **static provisioning**:

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: manual-pv
spec:
  capacity:
    storage: 1Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: manual
  hostPath:
    path: /data/manual
```

A claim binds to it if it asks for `storageClassName: manual`, an access mode the PV offers, and no more than 1Gi.
`hostPath` uses a folder on the node, which is fine for practice but not for real data.
The **reclaim policy** decides what happens to a PV when its claim is deleted: `Delete` removes the storage, and `Retain` keeps it for an administrator to deal with.

**A StorageClass of your own.**

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-local
  annotations:
    storageclass.kubernetes.io/is-default-class: "false"
provisioner: rancher.io/local-path
reclaimPolicy: Retain
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
```

- `reclaimPolicy` is copied to every PV the class creates.
- `allowVolumeExpansion: true` lets you grow a claim later by raising its `storage` request, if the provisioner supports it. A claim can never shrink.
- The annotation, set to `"true"`, makes a class the **default**, used by claims that do not name one. Only one class should be the default.

`kubectl get storageclass` marks the default class with `(default)`.
To move the default, set the annotation to `"false"` on the old class and `"true"` on the new one.
For example, `kubectl annotate storageclass standard --overwrite storageclass.kubernetes.io/is-default-class=false` changes the old one.

## What this does not protect against

This lab’s storage lives inside the cluster’s node.
It survives Pod replacement, but deleting the cluster deletes it too.
Protecting against that needs backups, which come later in this module.

## If something goes wrong

- **`may not specify more than 1 volume type`**: the `data` volume still has `emptyDir: {}` as well as the claim. Delete the `emptyDir` line.
- **`unknown field "spec.template.spec.strategy"`, at the end of a long message**: `strategy` is at the wrong indentation. It belongs in the Deployment’s own `spec`, level with `template`.
- **The database Pod stays Pending**: describe it and read its events. `persistentvolumeclaim … not found` means `claimName` is misspelled.
- **The claim is still Pending after you apply**: no Pod uses it yet. Check that you changed the `db` Deployment, not another one in the same file.
