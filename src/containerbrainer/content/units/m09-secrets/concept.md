## Keep passwords out of ordinary configuration

A **Secret** is like a ConfigMap, but meant for sensitive values such as passwords, tokens, and keys.
It is a separate object type so that access to it can be controlled on its own.
Tools also treat it more carefully, for example by hiding its values in `kubectl describe`.

Be clear about what a Secret does *not* do.
Its values are stored **base64 encoded**, which is a way of writing any bytes as plain text.
That is not encryption: anyone who can read the Secret can decode it in one command.

```figure
secret-encoding
```

Real protection comes from limiting who may read Secrets, encrypting the cluster’s storage, and writing applications that never print them.
The security modules look at those controls.

## Creating a Secret

```sh
kubectl create secret generic demo --from-literal=password=example
```

In YAML you can use `stringData` to write plain values, and Kubernetes encodes them into `data` for you:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: demo
stringData:
  password: example
```

Only use made-up values in practice clusters.
This lab generates its own practice password, and ContainerBrainer never includes it in exported work.

## Using a Secret

Exactly like a ConfigMap, a Secret can become environment variables, with `secretKeyRef`, or files, with a `secret` volume:

```yaml
volumes:
- name: database-credential
  secret:
    secretName: dispatch-database
    defaultMode: 0444
    items:
    - key: password
      path: password
```

Here the Secret’s `password` key becomes a file called `password` in whatever folder the volume is mounted at.
`defaultMode` sets the files’ permissions; `0444` means read-only for everyone.
The digits work as in the file permissions lesson in module 4.
Kubernetes prints the same value back in decimal, as `292`, and this lab’s `platform.yaml` uses that form too.

Files are usually the safer choice.
Environment variables are easy to leak through logs and error reports.
As with ConfigMaps, they also never update while the container runs.

## Several sources in one folder

This lab does not need it, but the exams may ask for a **projected** volume.
It combines Secrets, ConfigMaps, and a few other sources into a single mount:

```yaml
volumes:
- name: app-config
  projected:
    sources:
    - secret:
        name: dispatch-database
        items:
        - key: password
          path: password
    - configMap:
        name: dispatch-settings
```

Mounted at `/etc/dispatch`, this gives one folder containing `password` and every key from the ConfigMap.

```figure
projected-volume
```

## This lab

Dispatch reads its database password from the file named in `DB_PASSWORD_FILE`, `/var/run/dispatch/password`.
The Secret volume asks for a key called `missing-password`, which does not exist, so Kubernetes cannot set up the volume and the Pod never starts.

Investigate without printing the password:

```sh
kubectl describe secret dispatch-database
kubectl get pods
kubectl describe pod POD_NAME
```

`describe secret` lists key names and sizes, never values.
Replace `POD_NAME` with an API Pod that says `ContainerCreating`.
The Events at the bottom of `describe pod` explain why a volume could not be mounted.
Here they include `references non-existent secret key: missing-password`.

After fixing the key and running `sh run.sh`, confirm the file exists and the API can reach its database:

```sh
kubectl rollout status deployment/dispatch --timeout=90s
kubectl exec deployment/dispatch -c api -- test -r /var/run/dispatch/password && echo readable
kubectl port-forward service/dispatch 18080:8080 &
```

`test -r` checks the file is readable without showing its contents.
Wait for `Forwarding from 127.0.0.1:18080`, then ask whether the API is ready, and give it a job:

```sh
curl http://127.0.0.1:18080/readyz
curl -H 'Content-Type: application/json' -d '{"title":"secret works"}' http://127.0.0.1:18080/jobs
curl http://127.0.0.1:18080/jobs
kill %1
```

The first answer should include `"database": "available"`.
The last should list your job with the status `done`; run it again if the job is still `queued`.

## Changing a password is more than editing a Secret

If this password changed, PostgreSQL itself would need the new password too, and the API would need to pick it up.
Coordinating that is called **credential rotation**, and a later security lesson practices it.

## If something goes wrong

- **The Pod stays in `ContainerCreating`**: the volume still asks for a key the Secret does not have. Compare `key` in `platform.yaml` with the names in `kubectl describe secret`.
- **The Pod is `Running` but stays `0/1`**: the API started but cannot log in to its database. Check that `path` is `password`, because the API looks for that exact file name.
- **`rollout status` keeps waiting**: the new Pods are not ready yet. Read their status with `kubectl get pods` while it waits.
