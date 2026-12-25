## A backup only counts once you have restored it

Persistent storage protects data when a Pod is replaced.
It does not protect against deleting the wrong rows, a faulty change to the tables, or losing the whole cluster.
For that you need **backups**.
The only way to know a backup works is to restore it somewhere and look at the data.

## Back up with pg_dump

`pg_dump`, which you met in module 5, writes a PostgreSQL database out as SQL statements that recreate its tables and rows.
This is a **logical backup**: it describes the data, not the files on disk, so you can restore it into another PostgreSQL server.

In Kubernetes, you run it inside the database Pod and save the output on your computer:

```sh
kubectl exec db-0 -- pg_dump -U dispatch -d dispatch --no-owner --no-acl > backups/dispatch.sql
```

- `-U` names the database user, and `-d` the database.
- `--no-owner` and `--no-acl` leave out ownership and permission details, which makes the file easier to restore into a different server.
- `>` runs in your own terminal, so the file lands in your workspace, not in the Pod.

Be careful with options that leave things out.
`--schema-only` writes the table definitions, the **schema**, but **no rows**.
Restore that file and you get empty tables.
The command succeeds either way, so success alone does not prove the rows are in the file.

## Restore somewhere separate

Never test a backup by restoring over the original: if the backup is bad, you have just destroyed the only good copy.
This lab has a second database for the purpose, the `db-restore` StatefulSet, with its own claim and volume.

```figure
independent-restore
```

The supplied `backup.sh` does the whole rehearsal, in this order:

1. It dumps the source database into `backups/dispatch.sql`.
2. It starts `db-restore` and waits for it.
3. It empties `db-restore`. `DROP SCHEMA public CASCADE` deletes every table there, so never point that line at `db-0`.
4. It loads the file into `db-restore`.

Read every line of the script before you run it.
This is the line that restores:

```sh
kubectl exec -i db-restore-0 -- psql -U dispatch -d dispatch -v ON_ERROR_STOP=1 < backups/dispatch.sql
```

`-i` passes input from your terminal, here the backup file, into the container.
`ON_ERROR_STOP=1` makes `psql` stop at the first error instead of carrying on with a half-restored database.
Let the script run it, because it only works on an empty database.

## See the fault

Prepare already ran the faulty script once.
Compare the same table in both databases:

```sh
kubectl exec db-0 -- psql -U dispatch -d dispatch -c 'SELECT * FROM recovery_records;'
kubectl exec db-restore-0 -- psql -U dispatch -d dispatch -c 'SELECT * FROM recovery_records;'
```

`-c` runs one SQL command, and `SELECT * FROM` prints every row of a table.
The source shows two records.
The restored copy has the table, but `(0 rows)`.

## Prove the repair

After you fix the dump command, run the proof, then the backup:

```sh
python storage-proof.py
sh backup.sh
```

The order matters: the proof replaces the source’s Pod and reads back its marker, and the backup then copies a source you have just checked.

Now repeat the two queries above; both databases should show the same two records.
The marker is in another table, `durability_proof`, so check that in the restored copy too:

```sh
kubectl exec db-restore-0 -- psql -U dispatch -d dispatch -c 'SELECT * FROM durability_proof;'
kubectl get pvc,pv
```

The last command should show a different claim and PV for each database, so the restored rows cannot be coming from the source’s disk.

## What this backup does not cover

- It does not save Kubernetes objects such as Deployments and Services. Those live in the cluster’s own database, **etcd**, which the cluster administration modules back up.
- The backup file sits on your computer. A real plan stores backups somewhere separate, protects them, keeps several, and rehearses restores regularly.
- Decide how much recent data you can afford to lose, and how long a restore may take. Measure both when you rehearse.

## If something goes wrong

- **The restored table still shows `(0 rows)`**: the file still holds no rows. Check the `pg_dump` line in `backup.sh`, save it, and run `sh backup.sh` again.
- **`relation "durability_proof" already exists`**: you ran the restore line by itself, and the database already has its tables. Run `sh backup.sh`, which empties `db-restore` first.
- **`relation "public.durability_proof" does not exist`**: the dump holds rows but no tables, which is what `--data-only` does. The dump needs both.
- **`backup.sh` stops partway**: the script ends at the first error, so the last message is the one to read. Fix that, then run the whole script again.
