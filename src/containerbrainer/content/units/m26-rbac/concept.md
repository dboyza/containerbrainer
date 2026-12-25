## Access that grew without anyone noticing

Permissions tend to grow.
A pipeline fails, someone grants it `cluster-admin`, the built-in role that allows everything, "for now", and it stays.
A team asks for access, someone writes a role with `*`, which matches anything, and nobody revisits it.
Each grant looked harmless when it was made.
Together they mean that one stolen token from the CI system, which builds and deploys the software, controls the whole cluster.

This lesson is about finding that kind of access and cutting it back to what each team agreed it needs, written down in `access-requirements.md`.

## Reading who has what

You met the four RBAC objects in module 17.
A Role or ClusterRole lists permissions; a RoleBinding or ClusterRoleBinding grants them to **subjects**: users, groups, or ServiceAccounts.
Start with the ClusterRoleBindings, because they apply in every namespace:

```sh
kubectl get clusterrolebindings -o wide
```

The `ROLE` column shows the role and the `USERS`, `GROUPS`, and `SERVICEACCOUNTS` columns show who holds it.
Most entries are defaults whose names start with `system:`, `kubeadm:`, or `calico`; look hard at the rest.
To see what a role actually allows, describe it:

```sh
kubectl describe clusterrole dispatch-ops
```

```figure
rbac-audit
```

## Asking the API server as someone else

Reading roles is error-prone, because permissions add up across bindings.
The reliable check is to ask the API server what a subject can do, with **impersonation** through `--as` and `--as-group`:

```sh
kubectl auth can-i --list --as=system:serviceaccount:ci:deployer
kubectl auth can-i get secrets -n dispatch --as=alex --as-group=dispatch-operators
```

The first lists everything the CI deployer may do; a line with `*.*` and `[*]` means everything.
The second answers `yes` or `no` for one action.
A ServiceAccount's username is always `system:serviceaccount:NAMESPACE:NAME`.
For a group, any made-up user name works, because the check is about the group.

Some permissions deserve extra suspicion even when they look narrow, because each can be turned into more access:

- Reading `secrets` gives away passwords and tokens.
- `pods/exec` runs commands inside other Pods, as those Pods.
- `nodes/proxy` reaches the kubelet API through the API server.
- The verbs `escalate` and `bind` let a subject create or grant roles stronger than its own, and `impersonate` lets it act as someone else.

## Narrowing the scope

There are two levers: what a role allows, and where it is granted.

```figure
rbac-scope
```

A RoleBinding in `dispatch` can refer to a ClusterRole.
The ClusterRole's permissions then apply only inside `dispatch`.
Kubernetes' built-in `view` ClusterRole reads almost everything in a namespace but deliberately leaves out Secrets.
So a RoleBinding to `view` is a ready-made answer for read-only access to one namespace.
For the deployer, write a small Role with only the Deployment verbs it needs.

Two commands can print most of the YAML for you to adjust:

```sh
kubectl create role NAME -n dispatch --verb=get,list --resource=deployments.apps --dry-run=client -o yaml
kubectl create rolebinding NAME -n dispatch --clusterrole=view --group=GROUP --dry-run=client -o yaml
```

`--dry-run=client` prints the object without creating it.
`deployments.apps` means Deployments in the `apps` API group.

## Fix it

1. Find the two cluster-wide bindings that give the CI deployer and the operators far more than `access-requirements.md` allows.
2. Write `rbac.yaml` with a Role and RoleBinding for the deployer in `dispatch`, and a RoleBinding of the `view` ClusterRole for the `dispatch-operators` group in `dispatch`.
3. Apply it, then delete the two broad ClusterRoleBindings and the `dispatch-ops` ClusterRole.
4. Check each requirement with `kubectl auth can-i`, including the things each subject must **not** be able to do.

## If something goes wrong

- **A subject still can do too much**: another binding still grants it. Search all bindings with `kubectl get clusterrolebindings,rolebindings -A -o wide | grep -E 'deployer|dispatch-operators'`.
- **The deployer cannot patch Deployments**: Deployments are in the `apps` API group, so the Role's `apiGroups` must be `["apps"]`, not `[""]`.
- **`roleRef: Invalid value` and `field is immutable`**: a binding's role cannot be changed after it is created. Delete the binding with `kubectl delete rolebinding NAME -n dispatch`, then apply again.
- **`can-i` for the group says no to everything**: check the RoleBinding's subject has `kind: Group` and `apiGroup: rbac.authorization.k8s.io`.
