## How does a Service find its Pods?

In the last lesson, a Service called `dispatch` sent requests to Dispatch’s Pods, and you left it alone.
Now you’ll see how it chooses those Pods, and what happens when it chooses wrongly.
Along the way you’ll learn the inspection commands you will use in every Kubernetes lesson from here on.
You will also need them in the Kubernetes certification exams, which this course prepares you for.

## Namespaces

You have been working in the `dispatch` **namespace**, a named group of objects inside a cluster.
Two objects of the same kind can share a name if they are in different namespaces.
Most everyday objects, such as Pods, Deployments, and Services, belong to a namespace.
A few, such as nodes, belong to the whole cluster.

This lab’s terminal already uses the `dispatch` namespace, so plain `kubectl get pods` looks there.
Add `-n NAME` to look in another namespace, or `-A` to look in all of them:

```sh
kubectl get pods -A
```

The first column now shows each Pod’s namespace.
Kubernetes’ own components are in `kube-system`; leave that namespace alone.
`default` is simply the namespace kubectl uses when none is chosen.

```figure
namespaces
```

When something seems to be missing, try `-A` first: it may just be in a different namespace.

## Labels and selectors

A **label** is a short `key=value` tag attached to an object, such as `app=dispatch`.
In YAML the same label is written `app: dispatch`.
Labels are for finding and grouping things; you choose the keys and values.

A **selector** is a rule that picks objects by their labels.
A Service’s selector decides which Pods receive its traffic.
It looks only at labels, never at names: a Service called `dispatch` has no idea that a Deployment is also called `dispatch`.

```figure
labels-selectors
```

```sh
kubectl get pods --show-labels
kubectl get pods -l app=dispatch
kubectl get service dispatch -o yaml
```

`--show-labels` adds a column listing each Pod’s labels.
`-l app=dispatch` shows only Pods with that label; it is the same kind of selection a Service makes.
`-o yaml` prints the whole object as YAML, including fields that Kubernetes filled in.
Find `selector` under `spec` in the Service’s output, and compare it with the Pods’ labels.

## Endpoints: the Service’s current list of Pods

Kubernetes keeps a list of the Pods each Service’s selector matches, and sends requests only to the ready ones.
Each Pod’s address in that list is an **endpoint**, and the list is stored in objects called **EndpointSlices**:

```sh
kubectl get endpointslices -l kubernetes.io/service-name=dispatch
```

Each address in the ENDPOINTS column belongs to one of those Pods.
This table does not say which are ready; the READY column of `kubectl get pods` does.
If the ENDPOINTS column says `<unset>`, the Service has nowhere to send requests, however correct its name looks.
That is the first thing to check when a Service “doesn’t work”.

## Who owns a Pod?

Labels group things, but **owner references** record which object created which.
A Pod made by a Deployment is owned by a ReplicaSet, which is owned by the Deployment:

```sh
kubectl get pods -o custom-columns='NAME:.metadata.name,OWNER:.metadata.ownerReferences[0].name'
```

`custom-columns` lets you print exactly the fields you want, each as `HEADING:.path.to.field`.
The quotes stop your shell from treating the square brackets as a pattern.
Ownership tells you where to make a lasting change: edit the Deployment, not its Pods.

## Look up any field

Forgotten where a setting lives?
`kubectl explain` describes the fields of any object, without leaving the terminal:

```sh
kubectl explain service.spec.selector
kubectl explain deployment.spec.template.metadata.labels
```

Each dot goes one level deeper, just like the indentation in the YAML file.
In the certification exams, `kubectl explain` is one of your fastest references.

## Test from inside the cluster

A Service name only works from inside the cluster.
To test it, run a command inside one of Dispatch’s containers with `kubectl exec`, which works like `docker exec`:

```sh
kubectl exec deployment/dispatch -- python -c 'import urllib.request; print(urllib.request.urlopen("http://dispatch:8080/healthz").read().decode())'
```

`deployment/dispatch` tells kubectl to pick one of that Deployment’s Pods.
Everything after `--` runs inside the container.
Python is used here because the Dispatch image does not include curl.

## If something goes wrong

The test from inside the cluster prints a long Python error when it fails.
Only the last lines matter.

- **`Connection refused`**: the name `dispatch` works, but its Service has no Pods to send the request to. Compare its selector with the Pods’ labels.
- **`Name does not resolve`**: there is no Service with that name in this namespace. Check the spelling in the address.
- **`no matches found: custom-columns=...`**: the quotes are missing around the column list.
- **`No resources found in default namespace`**: the command looked in the wrong namespace. Leave out `-n default`, or use `-n dispatch`.
- **ENDPOINTS still shows `<unset>` after your edit**: your edit was not applied. Run `kubectl apply -f service.yaml`, then look again.
