## Restoring an encrypted backup onto new storage

The storage module restored a plain backup.
Real backups are usually encrypted, and restoring one safely involves a few more decisions.

## What happened before this lesson

`backup.py` has already:

1. submitted a unique job and waited for a worker to finish it, so there is a known record to look for;
2. made a consistent backup with `pg_dump`;
3. encrypted it with **AES-256-GCM**, a widely used encryption method, using a random key;
4. checked that a tampered copy fails to decrypt;
5. stopped the original database, keeping its storage, to simulate losing it.

The encrypted backup and a description of it are in `backup.json` in your workspace.
The key is in private lab data outside your workspace.

This kind of encryption also *authenticates* the data: if anyone changes a byte, decryption fails instead of producing corrupted data.

Encryption creates a new responsibility: **the key**.
Lose the key and the backup is useless; store the key right next to the backup and anyone who steals one has both.
Real systems keep keys in a separate, protected, recoverable key-management service.

```figure
encrypted-restore
```

## Look at the failure first

```sh
kubectl get statefulsets,pvc
kubectl get pods -l app=db
kubectl get endpointslices -l kubernetes.io/service-name=db
```

The StatefulSet `db` is at `0/0`, but its claim `data-db-0` is still `Bound`, so the storage is safe.
No Pod matches the label, and the EndpointSlice shows `<unset>` under `ENDPOINTS`.
The Service has nowhere to send traffic, so Dispatch cannot list its jobs.

## Restoring

`restore.py` does this in order:

1. decrypts the backup in memory;
2. creates a **new** database, `db-recovery`, with its own separate claim;
3. loads the backup into it and checks the known record is there;
4. only then changes the `db` Service’s selector so traffic goes to the new database;
5. restarts the API and worker so they connect to it.

The order matters: users never reach a database that has not been checked.
The original database’s claim is left untouched, so if the restore turns out to be wrong you can switch back.

```sh
python restore.py
kubectl get statefulsets,pvc
kubectl get service db -o yaml
```

It prints nothing until it finishes, then ends with:

```text
Restored marker verified in separate storage. Database Service switched.
```

You should now have two claims, `data-db-0` and `data-db-recovery-0`, on two different volumes.

Both databases carry the label `app: db`, so the existing network rules already allow the API and workers to reach either.
The Service’s selector now asks for a second label too, `recovery: restored`, which only the new database’s Pod has.

You can also ask the new database for its jobs yourself:

```sh
kubectl exec statefulset/db-recovery -- psql -U dispatch -d dispatch -c "SELECT id, title, status, worker FROM jobs;"
```

It should list one finished job whose title starts with `recovery-`.
The same title is under `marker` in `backup.json`, which shows that the row came from the backup.

## Switching back

Every recovery needs a way back, in case the restored copy turns out to be wrong.
You do not need it here, and Check work expects the restored database to be serving, so read this part without running it.

The Service without its `recovery` label would select *both* databases, because both have `app: db`.
So stop one before you start the other, and change the selector last:

```sh
kubectl scale statefulset/db-recovery --replicas=0
kubectl scale statefulset/db --replicas=1
kubectl rollout status statefulset/db --timeout=90s
kubectl patch service db --type=json -p '[{"op":"remove","path":"/spec/selector/recovery"}]'
```

The last command removes one label from the selector, using the same kind of JSON patch as in the Kustomize lesson.
Neither claim is deleted or overwritten.
But anything saved in the restored database since the switch is not in the original, so decide what to do about those records first.

## Recording what you did

A recovery runbook should name the symptom and who may authorize the restore.
It should say where the backup and its key are, and where you restored to.
It should also say how you checked the restore, how traffic was switched, and when you would switch back.
Measure how much data could be lost and how long recovery took, rather than assuming.

## If something goes wrong

- **`cryptography.exceptions.InvalidTag`**: the backup, the key, or the lab’s ID does not match what was encrypted. Nothing was restored. If you edited `backup.json`, choose **Reset lab** in the terminal’s options menu.
- **You are not sure the first run finished**: run `python restore.py` again. It loads the same backup into the same new database.
- **The `db` Service has no `recovery` label in its selector**: the restore stopped before the switch. Read the script’s error, then run it again.
