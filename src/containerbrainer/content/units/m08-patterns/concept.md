## More than one container in a Pod

A Pod can hold several containers.
They always run on the same node, share one network address, and can share folders.
That suits small helpers that belong to one application.
It does not suit parts that should scale separately, so Dispatch’s API and workers stay in separate Pods.

Two helper patterns are common:

- An **init container** runs to completion *before* the main containers start. It is good for preparation, such as writing a config file or waiting for a dependency.
- A **sidecar** runs *alongside* the main container for the Pod’s whole life, for example to send logs elsewhere or watch a file.

Init containers have their own list in the manifest, `initContainers`, beside the usual `containers`:

```yaml
spec:
  initContainers:
  - name: prepare
    image: busybox
    command:
    - sh
    - -c
    - echo "color=blue" > /work/settings.txt
    volumeMounts:
    - name: workspace
      mountPath: /work
  containers:
  - name: app
    image: busybox
    command: [sh, -c, "cat /work/settings.txt; sleep 3600"]
    volumeMounts:
    - name: workspace
      mountPath: /work
  volumes:
  - name: workspace
    emptyDir: {}
```

`busybox` is a tiny image with a shell and common Linux commands.
`sh -c` runs the next item as a shell command, and `>` writes its output to a file.
An init container succeeds when its command finishes with exit code 0.

## Sharing files with emptyDir

An **emptyDir** volume is an empty folder created when the Pod starts.
Every container that mounts it sees the same files.
It survives a single container restarting, but is deleted with the Pod.
Use it for temporary files, not for anything you need to keep.

The volume is declared once, under `volumes`, with a name.
Each container then lists the volumes it uses under `volumeMounts`, by that name.
Two containers only share a folder if they mount the *same* volume name.

```figure
pod-patterns
```

## This lab

Each worker Pod has three containers:

- `configure`, an init container that should write `queue=redis://queue:6379/0` into `/shared/worker.conf`;
- `worker`, which stops at once unless that file exists and has something in it;
- `observer`, a sidecar that prints the file every two seconds.

Right now the init container fails, so the Pod never gets past its init stage.
Look at the evidence, replacing `POD_NAME` with a name from the first command:

```sh
kubectl get pods -l app=worker
kubectl describe pod POD_NAME
kubectl logs POD_NAME -c configure
```

A status such as `Init:Error` or `Init:CrashLoopBackOff` means an init container failed.
**CrashLoopBackOff** means Kubernetes keeps trying again, waiting longer after each failure.
`-c configure` picks which container’s logs to read, since there is more than one.

There is a second, quieter problem.
The `observer` mounts a different emptyDir from the worker, so even when the file exists, the observer cannot see it.

## Check both containers see the same file

Fix both problems in `worker.yaml`, then apply it:

```sh
sh run.sh
kubectl rollout status deployment/worker --timeout=90s
kubectl get pods -l app=worker
```

The old Pods can stay in the list for about 30 seconds while they stop.
Repeat the last command until only two Pods remain, both `2/2` and `Running`.
Then compare the file in both containers:

```sh
kubectl exec deployment/worker -c worker -- cat /shared/worker.conf
kubectl logs deployment/worker -c observer --tail=5
```

`deployment/worker` lets kubectl pick one of the Deployment’s Pods, so you do not need a Pod name.
Both commands should show the same `queue=` line.

To confirm that a job is processed, use the port-forward and `curl` commands from the last lesson.
Read the result with `kubectl logs -l app=worker -c worker --tail=20`.

## Order and sidecars

Kubernetes starts init containers one at a time and only then starts the main containers.
The order of the main containers in the file does not control which is ready first.

Kubernetes also supports **native sidecars**: init containers with `restartPolicy: Always`.
They start before the main containers and keep running.
This lab uses the older style, with the observer listed as a normal container.

## If something goes wrong

- **`is waiting to start: PodInitializing`**: the main containers have not started, so they have no logs. Read the init container’s logs with `-c configure`.
- **`can't open '/shared/worker.conf'` from the observer**: it mounts a different volume, or you are reading an old Pod. Check the Pod list, then the observer’s `volumeMounts`.
- **`volumeMounts[0].name: Not found`**: a container mounts a name that is not declared under `volumes`.
- **`did not find expected key`**: the YAML around your edit is not valid. Check the indentation, and keep the whole shell command on one line after its `-`.
