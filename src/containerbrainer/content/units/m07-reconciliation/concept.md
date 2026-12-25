## Tell Kubernetes what should keep running

With Docker, you started a container yourself.
If you removed it, you had to create another one.
Kubernetes can keep the application running for you: you tell it how many copies you want, and it works to maintain that number.
This is called **reconciliation**: comparing what you asked for with what exists, then correcting the difference.
A part of Kubernetes that does this job is called a **controller**.

In this lesson, you’ll ask for two copies of Dispatch, remove one, and watch Kubernetes replace it.
You’ll use a small private **cluster**, a group of machines that Kubernetes manages.
Each machine is called a **node**.
ContainerBrainer prepares a cluster with one node, which runs inside Docker on your computer.

## Meet the objects you’ll inspect

Kubernetes keeps a record of everything you ask for.
Each record is called an **object**, and each kind of object has its own job:

- A **Pod** holds one or more containers that run together and share networking. Here, each Pod holds one Dispatch container.
- A **ReplicaSet** keeps a set number of matching Pods running.
- A **Deployment** manages the ReplicaSet and controls updates to the application. You edit the Deployment rather than creating each Pod by hand.
- A **Service** gives requests a stable destination even when the Pods change.

The next lesson explains how a Service finds the right Pods.
For now, keep the supplied Service settings unchanged.

```figure
k8s-object-chain
```

## Read the starting state

Prepare the lab; its terminal opens beside the lesson.
Every request goes to the cluster’s **API server**, the program that stores the objects.
You talk to it with a command-line tool called **kubectl**.

This terminal is already set up for this lab’s cluster.
It also uses the `dispatch` **namespace**, a named group of objects within the cluster.

```sh
kubectl get deployments,replicasets,pods
kubectl describe deployment dispatch
```

`get` gives you a short table for each kind of object you name.
`describe` gives you more detail about one object, including recent events.
The Deployment’s line in the table looks like this:

```text
NAME                       READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/dispatch   0/0     0            0           2s
```

Read `READY` as “ready copies / copies you asked for.”
Below it is a ReplicaSet, also with zeros, and no Pods at all, because the starter Deployment asks for zero copies.
That is not a crash: Kubernetes is doing exactly what the file asked it to do.

## Change the requested number of copies

Open `deployment.yaml` in your editor.
This is a **manifest**, a text file describing a Kubernetes object in YAML, the format you used for Compose.
Every manifest has the same main parts:

- `apiVersion` and `kind` say what type of object this is.
- `metadata` holds its name and namespace.
- `spec` describes what you want. Here that is the number of copies, and a `template` for the Pods.

Find `replicas: 0` under `spec` and change the number to `2`.
Keep the indentation and the other settings unchanged.
If this file format is unfamiliar, choose **How to read YAML** near the top of this lesson.

Run the supplied script, then wait for the Deployment:

```sh
sh run.sh
kubectl rollout status deployment/dispatch --timeout=90s
kubectl get pods -l app=dispatch -o wide
```

The file contains `${BRAINER_IMAGE}` where the image name belongs.
`sh run.sh` fills in this lab’s image, then sends your files to Kubernetes using `kubectl apply`.
An `apply` success means the API server accepted your request, not that the containers have finished starting.

```figure
apply-to-running
```

`rollout status` waits for the Deployment to become available.
The final command lists Pods with the label `app=dispatch`; `-o wide` includes their IP addresses and node names.
Look for two Pods with `1/1` in the READY column, which means one of one containers is ready.

A Pod’s name has three parts, such as `dispatch-78bd8d66c-lpv2j`.
They are the Deployment’s name, a code for the ReplicaSet, and a code for this Pod.
To see a Pod’s owner, run `kubectl describe pod` with its name, and find the line `Controlled By`.

Before deleting a real Pod, rehearse the idea in this simplified model.
Delete a Pod, then advance the controller one step at a time and watch the observed count return to the desired count.

```figure
reconciliation-model
```

## Predict what happens when a Pod disappears

Choose one Pod name from your table.
In the commands below, replace `POD_NAME` with that actual name.
The first command prints the Pod’s **UID**, the unique identifier for that particular Pod.
Write it down:

```sh
kubectl get pod POD_NAME -o jsonpath='{.metadata.uid}'
kubectl delete pod POD_NAME
kubectl get pods -w
```

`-o jsonpath` prints one field of an object instead of a table.
`-w` keeps watching, and prints a new line each time a Pod changes.
The replacement goes from `Pending` to `ContainerCreating` to `Running`.
Press Control-C once the replacement is ready; that stops the watch, not the Pods.
The old Pod may disappear before you see it in the list, but the replacement has a new name and UID.
The Deployment still asks for two copies, so Kubernetes creates another Pod to make up the difference.

Deleting the Deployment would be different: it removes the instruction to keep those copies running, along with its ReplicaSet and Pods.
Do not delete it for this task.
Two Pods on this single node also do not protect against losing the node itself; later lessons explore that distinction.

## If something goes wrong

- **`did not find expected key`** or **`mapping values are not allowed in this context`**: the indentation changed. Look near the line number in the message, and line `replicas` up with `selector` below it.
- **`READY` still shows `0/0`**: check that your edit was saved with `cat deployment.yaml`, then run `sh run.sh` again.
- **`InvalidImageName` in the Pod list**: the file was applied without filling in the image name. Use `sh run.sh` instead of `kubectl apply -f deployment.yaml`.
- **`pods "POD_NAME" not found`**: replace `POD_NAME` with a real name from `kubectl get pods`.
