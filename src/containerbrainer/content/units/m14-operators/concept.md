## Teaching Kubernetes a new kind of object

Kubernetes comes with object types such as Pod and Deployment, but you can add your own.
A **CustomResourceDefinition (CRD)** registers a new type with the API server.
It includes a **schema**, which describes the type’s fields and the values they accept.
After that, you can create objects of the new type, called **custom resources**, with kubectl like any other.

On its own, a custom resource is just stored data.
Nothing happens until a **controller** watches those objects and acts on them.
A controller that manages an application this way is called an **operator**: it does what a human operator would do, and keeps doing it.
This is the same reconciliation idea you met with Deployments, applied to your own object type.

## This lab’s operator

The lab adds a `WorkerPool` type:

```yaml
apiVersion: learning.brainer.local/v1alpha1
kind: WorkerPool
metadata:
  name: dispatch
spec:
  replicas: 2
```

The schema allows 0 to 4 replicas.
The supplied controller watches WorkerPools and keeps a Deployment called `dispatch-workers` at the requested size.
It is itself an ordinary Deployment, `workerpool-controller`, running a short Python program.
In this lab it is scaled to zero, so the WorkerPool exists but nothing acts on it.

```sh
kubectl get crd workerpools.learning.brainer.local
kubectl api-resources --api-group=learning.brainer.local
kubectl explain workerpool.spec
kubectl get workerpool dispatch
kubectl get deployment workerpool-controller dispatch-workers
```

The first three describe the new type; `kubectl explain` works for custom types too, because the CRD’s schema describes their fields.
The last one shows the controller at `0/0`, and reports that `dispatch-workers` is not found.

The controller runs as its own ServiceAccount.
Its Role lets it read WorkerPools, update their status, and create and change Deployments, all in this namespace only.
The workers themselves have no API token, because processing jobs does not need one.

## Start the controller and read its results

`operator.yaml` holds the CRD, the ServiceAccount, the Role, and the controller’s Deployment.
After you set that Deployment to one replica, apply the file and wait for the WorkerPool:

```sh
python render.py operator.yaml | kubectl apply -f -
kubectl wait --for=condition=Ready workerpool/dispatch --timeout=120s
kubectl logs deployment/workerpool-controller
kubectl get workerpool dispatch -o yaml
```

The controller writes its progress in the WorkerPool’s `status`:

- A `Ready` condition says whether the workers match the request.
- `observedGeneration` says which version of the spec it last acted on. Every spec change increases `metadata.generation`, so if these differ, the status is out of date.

## Who owns the workers?

```sh
kubectl get deployment dispatch-workers -o yaml
kubectl get pods -l app=managed-worker
```

Near the top of the Deployment, `ownerReferences` points at the exact WorkerPool, identified by its UID.
The controller will not take over a Deployment that someone else owns, even if its name matches.

## Drift and the source of truth

**Drift** is a difference between what you declared and what is really there.
If you scale `dispatch-workers` by hand, the controller notices on its next pass and puts it back to what the WorkerPool says.
The WorkerPool is the **source of truth**, the one place that says what should exist.
To make a lasting change, edit the WorkerPool.
The supplied `operator-proof.py` does exactly this experiment: it scales the generated Deployment to zero, waits for the controller to restore two workers, and records what happened.

```figure
operator-loop
```

The last number in its output, `elapsed_seconds`, says how long the repair took, usually a few seconds.
The full record is in `operator-evidence.json`.

This small controller simply checks every two seconds and retries after errors.
Real operators also handle upgrades, deletion clean-up, running several copies safely, and reporting failures.

## If something goes wrong

- **`timed out waiting for the condition on workerpools/dispatch`**: nothing is acting on the pool. Check that `kubectl get deployment workerpool-controller` shows `1/1`.
- **The controller’s Pod shows `InvalidImageName`**: the file was applied without `render.py`, so the image is still a placeholder. Apply it again with the full command.
- **`operator-proof.py` ends with `CalledProcessError`**: `dispatch-workers` does not exist yet. Wait for the `Ready` condition first.
- **`spec.replicas in body should be less than or equal to 4`**: the API server checked your WorkerPool against the schema and refused it. Use a number from 0 to 4.
- **Check work says no job was completed, but the workers are running**: the API may still be starting. Run `kubectl rollout status deployment/dispatch`, then check again.
- **`dispatch-workers` keeps returning to two replicas**: that is the controller doing its job. Change the WorkerPool instead.
