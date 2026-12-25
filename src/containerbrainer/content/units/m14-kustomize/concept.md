## One set of manifests, several environments

Development, staging, and production usually run the same application with small differences: a namespace, a replica count, a setting.
If you copy every manifest for each environment, the copies soon drift out of step.
**Kustomize**, built into kubectl, solves this by keeping one shared **base** and a small **overlay** per environment that describes only what differs.

```text
kustomize/
  base/                   the shared manifests plus a kustomization.yaml listing them
  overlays/
    development/
      kustomization.yaml  "use ../../base, then change these things"
    staging/
      kustomization.yaml
```

```figure
kustomize-overlays
```

## A kustomization file

Kustomize reads a file called `kustomization.yaml` in the folder you name.
This is the finished shape of an overlay:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
- ../../base
namespace: dispatch
replicas:
- name: dispatch
  count: 2
patches:
- target:
    kind: ConfigMap
    name: dispatch-settings
  patch: |
    - op: replace
      path: /data/environment
      value: development
```

- `resources` lists files or folders to include; here, the whole base.
- `namespace` puts every resource in that namespace.
- `replicas` sets a workload’s replica count by name.
- `patches` changes specific fields. `target` picks the object by its kind and name, and `patch` says what to change in it.

This patch is a **JSON patch**, a list of small edits:

- `op: replace` is the kind of edit.
- `path` names the field, with `/` between levels. `/data/environment` is the `environment` key under `data`.
- `value` is the new value.

The `|` lets the patch continue on the indented lines below it.
Your lab’s file writes the same patch on one line in double quotes, where `\n` stands for a new line.
Both forms work; if you keep the quoted one, change only the value.
A patch can also be a partial YAML object that Kustomize merges in.

Other common settings you will see:

- `namePrefix` or `nameSuffix` adds text to every resource name.
- `labels` adds labels to every resource.
- `images` swaps an image name or tag without editing the Deployment.
- `configMapGenerator` builds a ConfigMap from files or literal values.

## Render and review

`kubectl kustomize` **renders** a folder: it prints the final YAML without changing the cluster.
The output is several hundred lines long, so save the base and the overlay to files and compare them:

```sh
kubectl kustomize kustomize/base > base.yaml
kubectl kustomize kustomize/overlays/development > development.yaml
diff base.yaml development.yaml
```

`diff` prints only the lines that differ, with `<` for the first file and `>` for the second.
Before your fix it shows exactly what the overlay changes:

```text
<   environment: learning
---
>   environment: broken
...
<   replicas: 2
---
>   replicas: 0
```

Do this again after every edit.
Once the overlay is right, only the environment line should differ, because the base already asks for two replicas.
Kustomize does not warn you when a patch misses its target, so the comparison is how you find out.

## Apply it

Kustomize is built into `apply` too: `kubectl apply -k FOLDER` renders and applies in one step.
You cannot use that here, because this lab’s manifests also contain ContainerBrainer placeholders for the image and password.
So you render, pass the result through the supplied `render.py`, then apply:

```sh
kubectl kustomize kustomize/overlays/development | python render.py - | kubectl apply -f -
kubectl rollout restart deployment/dispatch
kubectl rollout status deployment/dispatch --timeout=120s
```

The output of `render.py` contains the practice password, so do not save that part to a file.

The environment value reaches Dispatch as an environment variable, which is only read when a container starts.
Changing the ConfigMap does not change the Pod template, so `apply` alone does not replace running Pods.
The restart does.

## Checking the result

```sh
kubectl get deployment dispatch
kubectl get configmap dispatch-settings -o jsonpath='{.data.environment}'
kubectl exec deployment/dispatch -- python -c 'import urllib.request; print(urllib.request.urlopen("http://127.0.0.1:8080/config").read().decode())'
```

The first two show what the cluster stores: `2/2` ready, and `development`.
The last asks the running application, whose reply should contain `"environment": "development"`.

This lab deploys only the development overlay.
The staging overlay is there for comparison; the Helm lesson deploys staging instead, so that two tools never manage the same objects.

## If something goes wrong

- **The comparison shows no environment change, or an extra key**: the patch missed. Kustomize gives no error when `target` names an object that does not exist, or when `path` is misspelled. Compare both with the example above.
- **`resource with name … does not match a config`**: the name under `replicas` is not the name of a Deployment in the base. It should be `dispatch`.
- **`invalid Kustomization: yaml: line …`**: the YAML is broken near that line. Look for changed indentation or a missing closing quote.
- **`unable to find one of 'kustomization.yaml'`**: the path names the wrong folder. It must end in `overlays/development`.
- **Pods show `InvalidImageName`**: the manifests were applied without `render.py`, so the image is still a placeholder. Apply again with the full command, then run `kubectl delete pod db-0`. A StatefulSet does not replace a Pod that never became ready.
- **`db-0` is `1/1`, but the API still never becomes ready after that**: the mistake interrupted the database’s very first start, so its password was never set correctly. Choose **Reset lab** in the terminal’s options menu.
