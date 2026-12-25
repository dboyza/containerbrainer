## Changing a password everywhere it is used

Passwords and keys should be replaced regularly, and immediately if one may have leaked.
This is **credential rotation**, and it involves more than editing a Secret:

1. The **server**, here PostgreSQL, must accept the new password and stop accepting the old one.
2. Every **consumer**, here the API and the worker, must start using the new password.

Changing the Secret alone does not change what PostgreSQL accepts.
Changing PostgreSQL alone breaks every consumer still holding the old password.

Consumers do not always notice a changed Secret either.
Environment variables are fixed when a container starts.
A mounted file is updated only after a delay, and an application may keep using the value it read at startup.
So a rotation ends with a restart of the consumers, which gives them the new password at a moment you choose.

```figure
rotation-steps
```

Some systems accept two passwords for a while, so consumers can switch over with no interruption.
This practice database only has one, so rotating it causes a short interruption.

Remember from the Secrets lesson that a Secret is only base64 encoded.
Its value can also leak through Git history, terminal output, logs, or backups.

## This lab’s helper

`rotate.py` does the whole sequence without ever putting the password in a command line, a file in your workspace, or its output:

1. generates a new password;
2. changes it in PostgreSQL, sending the SQL through standard input;
3. updates the Kubernetes Secret, also through standard input;
4. restarts the API and worker, and waits for both rollouts;
5. tries both passwords against the database, and saves the result in `rotation-evidence.json`.

It keeps a private copy of the new password outside your workspace, readable only by you.
Read `rotate.py` to see the order of operations, then run it:

```sh
python rotate.py
kubectl rollout status deployment/dispatch
kubectl rollout status deployment/worker
cat rotation-evidence.json
```

The script prints nothing until it finishes, usually within a minute.
The part of its record to read is `authentication`:

```text
"authentication": {
  "old": false,
  "new": true
}
```

## Proving the rotation worked

You need two results against the **same, reachable** database:

- the **new** password logs in successfully;
- the **old** password is rejected.

If the database were down, both would fail, and that would prove nothing about the old password.
Check work does both attempts and then runs a real job.

## What a real system adds

The database account here is an administrator, which is fine for a disposable practice lab.
Real systems give the application a separate account from the one that changes tables and manages passwords.
They also encrypt connections to the database and the storage under it, which are separate protections.

## If something goes wrong

- **`Restore one active database target before rotating its credential.`**: the database is not running, so nothing was changed. Get `db-0` running first.
- **An API rollout stops, and its new Pod stays at `0/1`**: the original Secret was applied again, so the Pod has the old password. Run `python rotate.py` again.
- **The script stops partway**: PostgreSQL may already have the new password while a consumer does not. Run it again. It reuses the password it saved, so repeating it is safe.
- **You want to check which password is live**: do not print it. The `authentication` lines answer the question without showing it.
