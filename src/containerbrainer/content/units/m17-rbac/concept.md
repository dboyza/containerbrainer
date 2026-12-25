## Give a workload only the permissions it needs

Imagine adding a tool that lists the Pods running Dispatch.
It needs to read Pod information, but it has no reason to read database passwords stored in Secrets.
In this lesson, you’ll remove that unnecessary access while keeping the useful access working.
This is **least privilege**: giving an identity enough permission to do its job, and no more.

You met the three objects involved in the identities lesson of module 9:

- A **ServiceAccount** gives a workload an identity.
- A **Role** lists allowed operations within a namespace.
- A **RoleBinding** connects that Role to the identities allowed to use it.

A ServiceAccount alone does not grant permission to read Pods or Secrets.
In this lesson the Role allows too much, so you’ll also test the requests that must fail.

## Understand the practice setup

Open `identity.yaml` in the lab workspace.
It contains the `dispatch-reader` ServiceAccount, the `dispatch-pod-reader` Role and RoleBinding, and an `inventory` Deployment.
The inventory Pod is a practice client: its normal command only waits, and **Check work** runs API requests inside it.
It is not a finished inventory application.

This Pod has a short-lived ServiceAccount token, a credential Kubernetes uses to recognize the requester.
Its mounted CA certificate lets the client verify that it is talking to the cluster’s API server over HTTPS.
Check work uses those files inside the Pod without displaying the token.
Do not copy credentials into notes or Git.

Dispatch’s API and worker do not need to call the Kubernetes API, so their `dispatch-app` account has automatic token mounting disabled.
Their database password serves a different purpose and should stay in place.

## Read a Role rule

For example, a reporting tool that reads ConfigMaps might have this rule:

```yaml
rules:
- apiGroups: [""]
  resources: [configmaps]
  verbs: [get, list]
```

`resources` names the kinds of objects the tool may access.
`verbs` names the allowed operations: `get` reads one named object and `list` reads a collection.
The empty `apiGroups` value means Kubernetes’s core API group, which includes Pods, Secrets, and ConfigMaps.
Deployments belong to the `apps` group instead.
A file can also write a list with one item on each line, starting with `-`; `identity.yaml` does, and it means the same.

In your task, find the same three fields in the `dispatch-pod-reader` Role.
Keep its Pod reads, but remove access it does not need.
Avoid `*`, which would grant access to every matching resource or operation.
Reading Pods does not automatically grant access to their logs or permission to run commands inside them; those use separate subresources such as `pods/log` and `pods/exec`.

A RoleBinding grants access within its namespace.
A ClusterRole can also supply rules to a RoleBinding without granting access everywhere.
A ClusterRoleBinding, by contrast, grants the referenced permissions across the cluster.
Do not widen this task to cluster-wide access.

```figure
rbac-scope
```

Some objects, such as nodes, PersistentVolumes, and namespaces themselves, do not belong to any namespace.
Access to them needs a ClusterRole *and* a ClusterRoleBinding.
The command-line versions follow the same pattern as their namespaced relatives:

```sh
kubectl create clusterrole node-reader --verb=get,list,watch --resource=nodes
kubectl create clusterrolebinding node-reader --clusterrole=node-reader --serviceaccount=monitoring:agent
kubectl create rolebinding view-here --clusterrole=view --serviceaccount=dispatch:dispatch-reader -n dispatch
```

The last line reuses Kubernetes’ built-in `view` ClusterRole but, because it is a RoleBinding, only inside `dispatch`.
These are examples; your task does not need them.

## Ask what the account is allowed to do

```sh
kubectl get role dispatch-pod-reader -n dispatch -o yaml
kubectl get rolebinding dispatch-pod-reader -n dispatch -o yaml
kubectl auth can-i list pods -n dispatch --as=system:serviceaccount:dispatch:dispatch-reader
kubectl auth can-i get secrets -n dispatch --as=system:serviceaccount:dispatch:dispatch-reader
kubectl auth can-i list pods -n kube-system --as=system:serviceaccount:dispatch:dispatch-reader
```

`--as` asks the permission question as the practice account.
Your lab administrator account is allowed to do this; it is not permission every Kubernetes user has.
After your repair, the three answers should be `yes`, `no`, and `no`.

```figure
least-privilege
```

Running these checks without `--as` would test your administrator permissions instead.
`kubectl auth can-i --list --as=system:serviceaccount:dispatch:dispatch-reader -n dispatch` prints everything that identity may do in the namespace, which is a quick way to spot extra access.

After editing and saving `identity.yaml`, apply it with:

```sh
python render.py identity.yaml | kubectl apply -f -
```

As before, `render.py` fills in placeholders such as the lab’s image name, and `-f -` reads the result from the pipe.
This applies only the identity file, so everything else stays as it was.

## Check a real request, too

Check work makes HTTPS requests from the inventory Pod using its actual token.
It expects HTTP **200** for reading Dispatch Pods and **403** for reading Secrets or Pods in `kube-system`.
A 403 means the API recognized the identity but refused that operation.
A timeout or certificate error does not establish that permission was denied.
Open **Measured state** in the result to see those status codes.

Check work also verifies that the account cannot create Pods, patch Deployments, or create RoleBindings.
It checks that the API and worker still have no token, and that Dispatch can still complete a job.
Security changes need both kinds of evidence: the forbidden action fails and the useful work still succeeds.

## If something goes wrong

- **All three answers are `no`**: the Role no longer grants Pod reads, or the question names the wrong account. Pods are in the core group, `''`, not `apps`. The name after `--as=` needs both the namespace and the account, `dispatch:dispatch-reader`.
- **`kubectl auth can-i get secrets` still says `yes`**: the edited file was not saved or not applied. Look at the live Role with `kubectl get role dispatch-pod-reader -o yaml`.
- **The inventory Pod shows `InvalidImageName`**: the file was applied without `render.py`. Apply it again with the full command.
- **`secrets is forbidden: User ... cannot list resource "secrets"`**: this is a correct refusal. It names the account, the operation, and the namespace.
