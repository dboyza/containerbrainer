## Pods that need a name of their own

Deployment Pods are interchangeable: they get random names like `dispatch-7f6f9-k7c5s`, and any one can be replaced by any other.
Databases often need more: each copy needs a stable name, and its own storage that follows it.
A **StatefulSet** provides exactly that.

- Pods are named with a number: `db-0`, `db-1`, `db-2`. If `db-0` is replaced, the new Pod is also called `db-0`.
- Pods start in order, `db-0` first, and stop in reverse order.
- `volumeClaimTemplates` create a separate claim for each Pod, named after the template and the Pod, such as `data-db-0`. A replacement `db-0` gets the same claim back.

In the last lesson you wrote one claim by hand; here the StatefulSet makes them for you.

```figure
statefulset-identity
```

A StatefulSet does **not** copy data between Pods.
Setting PostgreSQL’s replicas to 3 would give you three unrelated databases, not one database with three copies.
Copying data between servers, called **replication**, is the database software’s job.

## A headless Service gives each Pod a DNS name

A StatefulSet’s `serviceName` names a **headless Service**, one with `clusterIP: None`.
Through it, each Pod gets a DNS name of its own: `db-0.db-headless.dispatch.svc.cluster.local`.
Read it as the Pod, the headless Service, the namespace, and the usual cluster ending.
Other programs can then reach one particular copy.

Dispatch does not need a particular copy, so it still connects through the ordinary `db` Service.

## What happens to the claims?

Two separate settings control whether data is kept:

- The StatefulSet’s `persistentVolumeClaimRetentionPolicy` decides what happens to its *claims*. `whenDeleted` applies when the StatefulSet is deleted, and `whenScaled` when it is scaled down. `Retain` keeps the claims; `Delete` removes them.
- Each PV’s **reclaim policy**, from the last lesson, decides what happens to the *storage* once its claim is deleted.

In this lab the storage class uses the reclaim policy `Delete`, so if a claim goes, its data goes with it.
Keeping the claims with `Retain` is what protects the data here.

## See what the starter asks for

The database StatefulSet asks for zero replicas, so there is no `db-0` yet, and Dispatch’s API Pods are not ready without it.

```sh
kubectl get statefulset db
kubectl get statefulset db -o jsonpath='{.spec.persistentVolumeClaimRetentionPolicy}{"\n"}'
kubectl get service db-headless -o jsonpath='{.spec.clusterIP}{"\n"}'
```

`-o jsonpath` prints just the field you name, and `{"\n"}` ends the line after it.
The retention policy shows `Delete` for both settings, and the Service’s address is `None`.

Edit `platform.yaml`, then bring the database back:

```sh
sh run.sh
kubectl rollout status statefulset/db --timeout=120s
```

## Replace the Pod and compare

Look at the Pod’s UID and its storage, run the proof from the last lesson, then look again:

```sh
kubectl get pod db-0 -o jsonpath='{.metadata.uid}{"\n"}'
kubectl get pvc,pv
python storage-proof.py
kubectl get pod db-0 -o jsonpath='{.metadata.uid}{"\n"}'
kubectl get pvc,pv
```

The name stays `db-0`, and the claim `data-db-0` and its PV stay the same.
The UID changes, because it is a new Pod.
The proof read its marker back, so the data survived.

One database Pod is still a single point of failure: if its node fails, the database is down until the node comes back.

## If something goes wrong

- **`pods "db-0" not found`**: the StatefulSet still asks for zero replicas. Set `replicas: 1` in `platform.yaml`, save it, and run `sh run.sh`.
- **`The database Pod did not become Ready within 120 seconds.`**: the proof found no working database. Run `kubectl get pods`; if `db-0` is listed but not ready, describe it and read its events.
- **`The StatefulSet "db" is invalid`, ending in `field is immutable`**: you changed a part that cannot change after creation, such as `volumeClaimTemplates`. Put that part back as it was; this task needs only the replicas and the retention policy.
- **The retention policy still shows `Delete`**: the file was not saved or applied, or only one of the two settings changed. Run `sh run.sh`, then read the live setting again.
