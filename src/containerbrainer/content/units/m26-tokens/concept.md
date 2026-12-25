## Every Pod has an identity

Every Pod runs as a **ServiceAccount**, the identity it uses when it talks to the Kubernetes API.
If a Pod does not name one, it runs as the namespace's `default` ServiceAccount.
Dispatch's Pods already have their own identities; this lesson cleans up `reports`, a namespace where nobody did that.
It holds two Deployments:

- `report-builder` reads its settings from the Kubernetes API, so it needs an identity.
- `report-viewer` serves finished reports and never calls the API.

Both run as `default` today.

To let a Pod prove its identity, Kubernetes mounts a **token** into it at `/var/run/secrets/kubernetes.io/serviceaccount/token`.
Anyone who can read that file, including an attacker who has taken over the container, can call the API with the Pod's permissions.
That leads to three habits:

- Give each workload that needs the API its own ServiceAccount, with only the permissions it needs.
- Do not mount a token into Pods that never call the API.
- Do not keep long-lived token Secrets lying around.

```figure
service-account-tokens
```

## Mounted tokens

The token Kubernetes mounts today is a **bound token**, meaning it is tied to one Pod.
It becomes invalid when that Pod is deleted.
It also expires, and the kubelet replaces it with a fresh one before then.
It arrives in a projected volume, the kind that combines several sources, which Kubernetes adds to the Pod by itself.

Setting `automountServiceAccountToken: false` stops that volume being added.
It can be set on a ServiceAccount, which covers every Pod using it, or in a Pod's `spec`, which overrides the ServiceAccount's setting for that Pod.
Because the volume is added when a Pod is created, existing Pods keep their tokens until they are replaced.

## Legacy token Secrets

Before bound tokens, Kubernetes stored a token for every ServiceAccount in a Secret of type `kubernetes.io/service-account-token`.
Those tokens **never expire**.
Kubernetes no longer creates them by itself, but anyone allowed to create Secrets can still make one, and old clusters often have them.
`--field-selector` filters objects by the value of a field, here the Secret's type:

```sh
kubectl get secrets -n reports --field-selector type=kubernetes.io/service-account-token
```

A copied legacy token keeps working for as long as the Secret exists, so deleting the Secret is the way to revoke it.

## Least privilege for the builder

`report-builder` reads one ConfigMap, `report-settings`, from the API.
It does not need the `edit` ClusterRole, which can change almost everything in the namespace, including Secrets.
A Role can name individual objects with `resourceNames`:

```yaml
rules:
- apiGroups: [""]
  resources: ["configmaps"]
  resourceNames: ["report-settings"]
  verbs: ["get"]
```

```figure
least-privilege-identity
```

Check what an identity can do by asking the API server as that identity:

```sh
kubectl auth can-i --list -n reports --as=system:serviceaccount:reports:default
kubectl auth can-i get configmap/report-settings -n reports --as=system:serviceaccount:reports:report-builder
```

## Fix it

The workspace file `reports.yaml` describes the namespace as it was handed over.
Edit it, and remember that `kubectl apply` adds and updates objects but never deletes ones you remove from the file.
You can print a starting point for the new objects, as in module 9, with `kubectl create` and `--dry-run=client -o yaml`.
Give each new object `namespace: reports`.

1. Remove the `reports-default-edit` RoleBinding and the `default-token-legacy` Secret from `reports.yaml`, and delete them from the cluster with `kubectl delete`.
2. Add a `default` ServiceAccount with `automountServiceAccountToken: false`.
3. Add a `report-builder` ServiceAccount, a Role that can only `get` the `report-settings` ConfigMap, and a RoleBinding between them.
4. Set `serviceAccountName: report-builder` in the builder's Pod template.
5. Apply with `python render.py reports.yaml | kubectl apply -f -`, then run `kubectl rollout restart deployment/report-viewer -n reports` so the viewer is recreated without a token.

Then check both workloads:

```sh
kubectl logs -n reports deploy/report-builder --tail=3
kubectl exec -n reports deploy/report-viewer -- ls /var/run/secrets/kubernetes.io/serviceaccount
```

The builder should keep logging `report_built`.
The second command should fail with `No such file or directory`, because the viewer no longer has a token.

## If something goes wrong

- **The builder logs `report_failed` with `HTTPError`**: its identity cannot read the ConfigMap. Check the RoleBinding's subject names the `report-builder` ServiceAccount in `reports`, and the Role's `resourceNames` is spelled exactly.
- **`resource serviceaccounts/default is missing the ... last-applied-configuration annotation`**: this is only a warning. Kubernetes created that ServiceAccount itself, and `kubectl` adds the annotation now.
- **The viewer still has a token**: it was created before you changed the default ServiceAccount. Restart its Deployment.
- **The legacy Secret came back**: it is still in `reports.yaml`, and your last apply recreated it.
