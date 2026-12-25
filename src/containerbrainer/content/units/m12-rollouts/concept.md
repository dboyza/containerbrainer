## Updating an application without an outage

When you change a Deployment’s Pod template, for example to use a new image, Kubernetes performs a **rolling update**.
It creates a new ReplicaSet for the new version, then gradually shifts Pods from the old ReplicaSet to the new one.

Two settings under the Deployment’s `spec` control the pace:

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxUnavailable: 0
    maxSurge: 1
```

- `maxSurge` is how many *extra* Pods may exist during the update.
- `maxUnavailable` is how many of the desired Pods may be missing or not ready during the update.

With two replicas, these values mean: start one new Pod, wait until it is ready, remove one old Pod, and repeat.
You never drop below two ready Pods, as long as the cluster has room for the third.
It also depends on the readiness probe from the last lesson, because “ready” is what each step waits for.

```figure
rolling-update
```

## What went wrong here

This Deployment first ran a good image.
Then someone changed it to an image that does not exist.
Look at the result:

```sh
kubectl rollout status deployment/dispatch --timeout=20s
kubectl get replicasets -l app=dispatch,track=stable -o wide
kubectl describe pods -l app=dispatch,track=stable --show-events
```

`rollout status` waits for an update to finish; here it gives up after 20 seconds.
There are two ReplicaSets, one for each version, and `-o wide` adds an IMAGES column.
The old one has been scaled to zero.
The new one wants two Pods and has none ready, so Dispatch is completely down.
The Pods’ events say why: `ErrImageNeverPull` means the image is not on the node, and this lab’s Pods never download one.

A bad image should not cause an outage by itself.
This Deployment allowed `maxUnavailable: 2` and `maxSurge: 0`, so Kubernetes could remove both working Pods before any new one was ready.
With the values shown earlier, the old Pods would have kept serving while the new one failed.

```figure
bad-rollout
```

## Go back to the working release

Kubernetes numbers each version of the Pod template, and calls it a **revision**:

```sh
kubectl rollout history deployment/dispatch
kubectl rollout history deployment/dispatch --revision=2
```

The first command lists the revisions; the second shows one revision’s template, including its image.
Each ReplicaSet you saw holds one revision, which is what makes going back quick:

```sh
kubectl rollout undo deployment/dispatch
kubectl rollout status deployment/dispatch --timeout=90s
kubectl get replicasets -l app=dispatch,track=stable -o wide
```

`undo` returns to the previous revision, and prints a warning that the next section explains.
No new ReplicaSet appears: the original one has its two Pods again, and the one with the bad image has zero.
To choose another one, add `--to-revision=N`.
The revision you return to gets a new number, so list the history again before you choose.

## Fix the file too

`undo` changed the live Deployment, but not `platform.yaml`, and that is what its warning was about.
The file still names the broken image, so the next `apply` would break Dispatch again.
`undo` also restores only the Pod template, so the risky update settings are still live.
Fix both in the file, then apply just that file:

```sh
python render.py platform.yaml | kubectl apply -f -
kubectl rollout status deployment/dispatch --timeout=90s
```

Apply this one file rather than using `sh run.sh`, which first sets up the original version again.

Then ask Dispatch which release is answering:

```sh
kubectl exec deployment/dispatch -c api -- python -c 'import urllib.request; print(urllib.request.urlopen("http://dispatch:8080/healthz").read().decode())'
```

The reply should contain `"release": "dispatch-release-1"`.

A rollback does not undo changes a new version made to the database.
Real releases need database changes that the old version can live with.

## Release a new image

In a file, you edit the image and apply.
From the command line, which is quicker in exams, you name the container and its new image:

```sh
kubectl set image deployment/dispatch api=NEW_IMAGE
```

`api` is the container’s name inside the Pod template, and NEW_IMAGE stands for the image you want.

A node can only run an image it can get.
Most clusters **pull** images from a registry, so you build, push, then change the Deployment.
This lab’s cluster works offline instead: `imagePullPolicy: Never` means “only use an image already on the node”.
You copy images onto the node with `kind load`:

```sh
docker build --build-arg BASE_IMAGE="$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE-v2" .
kind load docker-image "$BRAINER_IMAGE-v2" --name "$BRAINER_CLUSTER"
kubectl set image deployment/dispatch api="$BRAINER_IMAGE-v2"
```

- **kind** is the tool that runs this lab’s cluster inside Docker, and `$BRAINER_CLUSTER` is the cluster’s name.
- `$BRAINER_IMAGE` is the lab’s Dispatch image. Adding `-v2` gives the new build its own tag.

The practice exams expect you to do this.
Try it only after this lab passes, because a new revision changes the history that the lab checks.

If you rebuild under the *same* tag, the Deployment sees no change.
Load the image, then run `kubectl rollout restart deployment/dispatch` to start new Pods from it.

Two more commands are worth knowing:

- `kubectl rollout pause` stops an update partway, and `kubectl rollout resume` continues it.
- `kubectl annotate deployment/dispatch kubernetes.io/change-cause="use release 2"` fills the CHANGE-CAUSE column of `rollout history`.

## If something goes wrong

- **`error: timed out waiting for the condition`**: the new Pods are not ready. The first time, that is the fault you came to fix. After your repair, run `kubectl get pods` and describe the newest Dispatch Pod by name.
- **`unable to find specified revision 1 in history`**: you have already returned to that revision, so it has a new number. Run `kubectl rollout history deployment/dispatch` and choose from the list.
- **Dispatch is down again after a second `undo`**: the previous revision was then the broken one, so `undo` went back to it. Run `undo` once more, and check the IMAGES column.
- **Dispatch breaks again when you apply the file**: `platform.yaml` still names the missing image. Its `image` line for the API should be `${BRAINER_IMAGE}`.
