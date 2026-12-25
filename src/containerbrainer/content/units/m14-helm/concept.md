## Installing applications as packages

**Helm** is a package manager for Kubernetes.
Its packages are called **charts**.
A chart is a folder of **templates**, which are manifests with gaps in them, plus a `values.yaml` file of default settings called **values**.
In a template, a gap looks like this:

```yaml
spec:
  replicas: {{ .Values.api.replicas }}
```

When you install a chart, Helm fills each gap with the matching value and creates the objects.
Each installation is a named **release**, and every change to it is a numbered **revision** you can inspect and roll back.

## The commands you need

With public charts, you first add a **repository**, a website that hosts charts:

```sh
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update
helm search repo nginx
```

This lab works offline with a local chart, so do not run those three here.
The other commands are the same for any chart.
`NAME` is the release’s name, and `CHART` is a chart’s folder or repository name:

| Command | What it does |
| --- | --- |
| `helm install NAME CHART` | installs a chart as a new release |
| `helm upgrade --install NAME CHART` | upgrades the release, or installs it if it does not exist |
| `helm list` | lists the releases in a namespace |
| `helm status NAME` | shows one release’s state |
| `helm history NAME` | lists its revisions |
| `helm get values NAME` | prints the values supplied to it |
| `helm rollback NAME REVISION` | goes back to an earlier revision |
| `helm uninstall NAME` | removes the release and its objects |
| `helm show values CHART` | prints a chart’s default values, so you know what you can set |
| `helm template NAME CHART` | renders the manifests on your computer, without contacting the cluster |

These options go with them:

- `-n NAMESPACE` picks the namespace. Every release belongs to one, so commands about a release need it. `--create-namespace` creates it during an install.
- `-f FILE` supplies values from a file, and `--set key=value` sets one value on the command line. Both override the chart’s defaults, and `--set` wins over a file.
- `--wait` makes a command wait until the new objects are ready.
- `--dry-run=server` on an install or upgrade sends the rendered objects to the cluster for checking, without installing them.

```figure
helm-render
```

## This lab

The chart is in `charts/dispatch`.
It deploys Dispatch into the `staging` namespace as a release called `dispatch`.
Your file `values-practice.yaml` sets the API’s replica count, `api.replicas`, and its `environment`.
The image name and database password come from a private values file that `helm-values.py` writes outside your workspace, so the chart itself never contains the password.

```sh
helm history dispatch -n staging
helm get values dispatch -n staging
kubectl get deployment dispatch -n staging
```

The history lists each revision, shown here without its date and chart columns:

```text
REVISION  STATUS      DESCRIPTION
1         superseded  Install complete
2         deployed    Upgrade complete
```

`deployed` marks the current revision, and `superseded` marks one that was replaced.
The values show `replicas: 0` under `api`, and the Deployment is at `0/0`.

`helm template` output includes the rendered Secret, and `helm get values` prints every value supplied to the release, including the practice password.
Look at them on screen, but do not copy them into notes or files.
This is one reason real teams keep passwords out of Helm values altogether.
They create the Secret separately, or use a tool that stores secrets outside the cluster.

Revision 1 was healthy.
Revision 2 set `api.replicas` to 0, and Helm still reported it as deployed, because zero ready copies out of zero requested satisfies Helm’s wait.
A successful Helm command is not proof the application is serving.

```figure
helm-revisions
```

## Rolling back

```sh
helm rollback dispatch 1 -n staging --wait --timeout 120s
kubectl rollout status deployment/dispatch -n staging --timeout=120s
```

A rollback creates a *new* revision that reuses revision 1’s manifests and values; history is kept.
It fixes the running release, but not your values file.
`values-practice.yaml` still says 0 replicas, so the next ordinary upgrade would break it again.
Fix the file too.

Afterwards, run `helm history` again.
It should show revision 3 as `deployed`, with the description `Rollback to 1`.
Then check the values Helm now records, the Pods, and what Dispatch itself reports:

```sh
helm get values dispatch -n staging
kubectl get pods -n staging
kubectl exec deployment/dispatch -n staging -- python -c 'import urllib.request; print(urllib.request.urlopen("http://127.0.0.1:8080/config").read().decode())'
```

The last reply should contain `"environment": "staging"`.
Like any rollback, this only changes Kubernetes objects; it would not undo database changes.

## If something goes wrong

- **`Error: release: not found`**: Helm looked in the wrong namespace. Add `-n staging`.
- **`Error: release has no 9 version`**: that revision does not exist. Choose a number from `helm history`.
- **`UPGRADE FAILED: ... An application image is required`**: you ran an upgrade without the private values file. This task needs a rollback, not an upgrade.
- **`cannot reuse a name that is still in use`**: `helm install` only creates new releases. This release already exists.
- **Check work still finds the wrong values**: the rollback does not edit your file. Set both values in `values-practice.yaml` and save it.
