## Following a volume all the way to the disk

In the storage module, a claim was Bound and the job was done.
With real storage drivers there are more steps, and each can fail on its own.
Kubernetes talks to storage through the **Container Storage Interface (CSI)**, a standard that lets any vendor write a storage **driver**:

1. A **provisioner** creates the volume when a claim needs one. It records a **volume handle**, the driver’s own ID for the volume.
2. An **attacher** connects the volume to the chosen node, recorded as a **VolumeAttachment**.
3. The **node plugin**, running on that node, mounts it so the kubelet can give it to the Pod.

A Bound claim only proves step 1.

This lab uses the **hostpath CSI driver**, a practice driver that stores data in a folder on the worker.
The data exists only on that one worker, with no sharing or replication.
Its StorageClass uses `WaitForFirstConsumer`, so the volume was created on the node where the Pod was first placed.

```figure
csi-chain
```

## What is broken

The database was healthy, and a known row was written.
Then its StatefulSet was changed to run on the control-plane node, where the driver and the data are not.
The replacement `db-0` cannot use its volume there.

## Worked example: follow the chain

Start with the Pod, and read the events at the end of `describe`:

```sh
kubectl get pod db-0 -o wide
kubectl describe pod db-0
```

The Pod is `Pending`, with no node.
Its events contain a message like this:

```text
0/2 nodes are available: 1 node(s) didn't match Pod's node affinity/selector, 1 node(s) had untolerated taint(s).
```

The scheduler tried both nodes.
The worker does not match the Pod’s `nodeSelector`, which now names the control plane.
The control plane has a **taint** that keeps ordinary Pods away, as you saw in the placement lesson.
Even without that taint, the volume could not be used there, as the next steps show.

Next, follow the claim to its volume:

```sh
kubectl get pvc data-db-0
kubectl describe pv PV_NAME
```

The claim is `Bound`, and its `VOLUME` column holds the name to use as `PV_NAME`.
In `describe pv`, find these parts:

- `Node Affinity` names the only node that can use the volume: the worker.
- `Source` shows the driver, `hostpath.csi.k8s.io`, and the `VolumeHandle`.

Then see what the driver can reach:

```sh
kubectl get csinodes
kubectl get volumeattachments
```

`csinodes` shows how many drivers each node has: 1 on the worker, and 0 on the control plane.
`volumeattachments` finds nothing, because no running Pod is using the volume.

Finally, look at where the StatefulSet tells its Pod to run:

```sh
kubectl get statefulset db -o jsonpath='{.spec.template.spec.nodeSelector}'; echo
```

Compare that node with the one in the PV’s node affinity.

## Fix the placement

The Pod must move back to the data, because the data cannot move to the Pod.
Print the worker’s node name, then open the StatefulSet in an editor:

```sh
echo "lima-$BRAINER_WORKER"
kubectl edit statefulset db
```

Under `spec.template.spec`, change the `kubernetes.io/hostname` value in `nodeSelector` to the worker’s name, then save.
Keep the original claim and volume; replacing them would lose the data.

A StatefulSet can stay stuck on a broken Pod even after you fix its template.
Once the template is right, delete only the failed `db-0` Pod so its controller recreates it:

```sh
kubectl delete pod db-0
kubectl rollout status statefulset/db
```

Deleting the Pod does not touch the claim or the volume.
Now `kubectl get volumeattachments` lists the volume on the worker, with `ATTACHED` set to `true`.
Then wait for the API and workers, which need the database:

```sh
kubectl rollout status deployment/dispatch
kubectl rollout status deployment/worker
```

## Proving the data survived

Check work confirms the claim and PV are the originals, with the same driver and volume handle.
It confirms the volume is attached and mounted on the worker.
It also confirms the known row is still there and a new job completes.
An empty new database could answer a connection, but it would fail those checks.

## If something goes wrong

- **The new `db-0` is `Pending` too**: print the `nodeSelector` again. The value must be the node’s name, which starts with `lima-`; `$BRAINER_WORKER` alone is the VM’s name.
- **`db-0` still has the old `nodeSelector`**: the StatefulSet does not change an existing Pod. Delete only `db-0`, and the new one uses the corrected template.
- **The API or workers are not ready yet**: they retry their database connection. Check that `db-0` is ready first, then give them a minute.
- **You deleted the claim or the PV**: the original volume can no longer be matched. Use **Reset lab** to start again.
