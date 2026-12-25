## Pick the right kind of controller

A Deployment is not the only way to run Pods.
Kubernetes has several **workload controllers**, each built for a different kind of work.
Choosing the right one saves you from fighting the tool, and it is a core exam skill.

| Controller | Use it for | How many Pods |
| --- | --- | --- |
| **Deployment** | long-running, interchangeable copies, such as Dispatch’s API and workers | the number you ask for |
| **DaemonSet** | one helper on every suitable node, such as a program that collects logs | one per matching node |
| **Job** | a task that runs until it finishes, such as a data import | as many as the task needs |
| **CronJob** | a Job that runs on a schedule, such as a nightly cleanup | one Job per scheduled time |
| **StatefulSet** | copies that each need a stable name and their own storage, such as databases | the number you ask for |

A Pod created on its own, with no controller, is called a **bare Pod**.
Nothing replaces it if it is deleted or its node fails, so avoid bare Pods for real work.

```figure
workload-controllers
```

Dispatch’s workers are a good fit for a Deployment.
Any worker can take any job, because the list of jobs is in the database, not in one worker’s memory.

## This lab

Dispatch is now the full application from the Compose module, running on Kubernetes.
Its API, database, and Redis queue are already running.
Two things are wrong:

- The `worker` Deployment asks for zero copies, so nobody processes jobs.
- The `dispatch-node-agent` DaemonSet has a **node selector** that matches no node.

A node selector is a rule saying which nodes a Pod may run on.
It works like a Service’s selector, but it compares labels on nodes instead of Pods.

Look before you change anything:

```sh
kubectl get deployments,daemonsets
kubectl describe daemonset dispatch-node-agent
kubectl get nodes --show-labels
```

For a DaemonSet, `DESIRED` is the number of nodes it is allowed to run on.
Here it is 0, because no node has the label `brainer.invalid/node=missing`.
A DaemonSet has no replicas setting to increase; you fix it by changing where it is allowed to run.

```figure
daemonset-selector
```

## Change the files, then apply them

The worker count is `replicas:` in `worker.yaml`.
The node selector is the last setting in `agent.yaml`:

```yaml
      nodeSelector:
        brainer.invalid/node: missing
```

Remove both lines, so the agent may run on any node.
Then apply your files and wait:

```sh
sh run.sh
kubectl rollout status deployment/worker --timeout=90s
kubectl rollout status daemonset/dispatch-node-agent --timeout=90s
```

Use `sh run.sh` rather than `kubectl apply -f worker.yaml`.
The files contain placeholders such as `${BRAINER_IMAGE}`, and only the script fills them in.

You could also change the live object directly:

```sh
kubectl scale deployment worker --replicas=2
```

`kubectl scale` is quick, and handy in exams, but it leaves your file saying something different from the cluster.
In this lab, change the file so the two stay in step.

## Watch a job get done

The API runs inside the cluster, so your terminal cannot reach it directly.
`kubectl port-forward` opens a temporary tunnel from a port on your computer to a Service or Pod:

```sh
kubectl port-forward service/dispatch 18080:8080 &
```

`18080:8080` means “port 18080 on my computer goes to port 8080 of the Service.”
The `&` runs the tunnel in the background so you can keep typing.
Wait for the line `Forwarding from 127.0.0.1:18080`, then press Enter if you do not see your prompt.
Now submit a job and read the workers’ logs:

```sh
curl -H 'Content-Type: application/json' -d '{"title":"hello workers"}' http://127.0.0.1:18080/jobs
kubectl logs -l app=worker --tail=20
kill %1
```

`-l app=worker` reads the logs of every worker, because either one may take the job.
Look for a line containing `"event": "job_completed"` and the job’s `id` from the reply.
`kill %1` closes the tunnel, the first program running in the background of this terminal.

kubectl uses the Service only to pick one of its Pods, then connects straight to that Pod.
So the tunnel does not spread requests across Pods.
Port-forwarding is for testing and debugging; real users reach applications in other ways, which module 10 covers.

```figure
port-forward
```

## Generate these objects quickly

`kubectl create deployment` can write starting YAML, as in the last module.
There is no `kubectl create daemonset`.
The usual trick is to generate a Deployment, change `kind` to `DaemonSet`, and delete `replicas` and `strategy`.
The lesson on Jobs shows the commands for Jobs and CronJobs.

## A note on the database

The database in this lab keeps its data in temporary storage that is deleted along with its Pod.
That keeps this lesson focused on controllers; the storage module replaces it with real persistent storage.

## If something goes wrong

- **`InvalidImageName` in the Pod list**: a file was applied without its image filled in. Run `sh run.sh`.
- **`DESIRED` is still `0`**: check `agent.yaml` for a remaining `nodeSelector` rule, then run `sh run.sh` again.
- **`Failed to connect` from `curl`**: the tunnel is not open yet, or it was closed. Start the port-forward and wait for `Forwarding from`.
- **`Unable to listen on port 18080`**: an earlier tunnel or another program is using it. Run `kill %1`, or use another number, such as 18081, in both commands.
- **The worker’s log is empty**: `kubectl logs deployment/worker` reads only one Pod, and the other may have done the job. Use `-l app=worker`.
