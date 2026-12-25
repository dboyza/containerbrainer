## Change settings without rebuilding the image

The same Dispatch image should run in development, testing, and production.
What differs between them, such as which environment name to show or which features to switch on, is **configuration**.
Kubernetes stores ordinary configuration in a **ConfigMap**: a named set of keys and values in one namespace.

## Creating a ConfigMap

You can write one in YAML:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: dispatch-settings
data:
  environment: learning
  banner.txt: |
    Configured through the Kubernetes API.
```

This ConfigMap has two keys, `environment` and `banner.txt`.
The `|` keeps the indented lines below it as text, which suits the contents of a file.

Or create one directly, which is faster in exams:

```sh
kubectl create configmap demo --from-literal=environment=learning --from-file=banner.txt
```

`--from-literal` adds a key with the value you type.
`--from-file` adds a key named after a file in your current folder, holding its contents.
This lab has no such file, so treat the command as an example.

## Two ways a container can use it

**As environment variables.**
Pick one key with `configMapKeyRef`:

```yaml
env:
- name: DISPATCH_ENV
  valueFrom:
    configMapKeyRef:
      name: dispatch-settings
      key: environment
```

The variable `DISPATCH_ENV` gets the value stored under the key `environment`.
To load every key at once, use `envFrom` instead of `env`:

```yaml
envFrom:
- configMapRef:
    name: dispatch-settings
```

**As files.**
Mount the ConfigMap as a volume, and each key becomes a file:

```yaml
volumes:
- name: settings
  configMap:
    name: dispatch-settings
    items:
    - key: banner.txt
      path: banner.txt
```

`items` is optional.
Each item names a `key` to include, and `path` is the file name it gets.
Without `items`, every key becomes a file.
The container mounts the volume by name under `volumeMounts`, as with an emptyDir, for example at `/config`.

```figure
configmap-delivery
```

## When do changes reach the application?

This is the part people get wrong.

- **Environment variables are read once**, when the container starts. Editing the ConfigMap changes nothing in running containers. You must replace the Pods. `kubectl rollout restart deployment/dispatch` does that, a few at a time.
- **Mounted files are updated** by Kubernetes, usually within a minute or two, but only if the application reads the file again. A mount that uses `subPath`, which mounts one file instead of a whole folder, never receives updates.

Dispatch’s `/config` address shows both: the environment name it read at startup, and the banner file, which it reads fresh on every request.

```figure
config-update-timing
```

## This lab

The API’s Deployment has two mistakes:

- It sets `DISPATCH_ENV` to the fixed value `stale` instead of reading the ConfigMap.
- It puts the value of the `environment` key into `banner.txt`, instead of the real banner.

Compare what the ConfigMap holds with what the Deployment actually uses:

```sh
kubectl get configmap dispatch-settings -o yaml
kubectl get deployment dispatch -o yaml | grep -A20 'env:'
kubectl exec deployment/dispatch -c api -- cat /config/banner.txt
```

`grep -A20` prints each matching line and the 20 lines after it, which is enough to show the variables.
The last command prints the file as the container sees it.

After fixing `platform.yaml` and running `sh run.sh`, check the result through the Service with a port-forward:

```sh
kubectl rollout status deployment/dispatch --timeout=90s
kubectl port-forward service/dispatch 18080:8080 &
```

Wait for `Forwarding from 127.0.0.1:18080`, then make the request and close the tunnel:

```sh
curl http://127.0.0.1:18080/config
kill %1
```

The answer should contain `learning` and the real banner.

## Note on Service variables

Kubernetes normally injects extra environment variables describing every Service, such as `DB_PORT`.
Those can clash with an application’s own settings, so this lab turns them off with `enableServiceLinks: false`.
Services are still reachable by name through DNS.

## If something goes wrong

- **`may not be specified when 'value' is not empty`**: the variable has both `value` and `valueFrom`. Delete the `value` line.
- **`CreateContainerConfigError` in the Pod list**: the ConfigMap has no key with the name you used. `kubectl describe pod` with the Pod’s name shows which key it could not find.
- **A new Pod stays in `ContainerCreating`**: read its events in the same way. `references non-existent config key` means a `key` under `items` is misspelled.
- **`/config` still shows the old answer**: the new Pods are not ready, or the tunnel still leads to an old one. Wait for the rollout, close the tunnel, and open it again.
