# Exam technique for the CKA, CKAD, and CKS

The CKA, CKAD, and CKS are hands-on Kubernetes certification exams: administrator, application developer, and security specialist.
You get a real terminal, a set of clusters, and two hours to complete a series of tasks.
Knowing Kubernetes is necessary but not enough: you also need to work quickly, carefully, and in the right place.
This guide collects the habits that make the difference.
Practice them in the lessons and the timed practice exams until they are automatic.

This guide uses Kubernetes terms that modules 7 to 30 teach, so read it when you start preparing for an exam.
Words in capitals, such as `NAME` or `NAMESPACE`, are placeholders: replace each one with a value from the task.

```figure
exam-task-loop
```

Exam rules and the exam environment change over time.
Before booking, read the current Linux Foundation candidate handbook and the instructions for your exam, including which documentation sites you may use.

## Before every task: the right place

Each exam task names the host to work on, and often a namespace.
Working in the wrong place is the easiest way to lose marks for work you did correctly.
In the exam, you start on a base machine and connect to the task’s host with `ssh`:

```sh
ssh HOST_NAME
```

Type `exit` to return to the base machine when the task is done.
Always return before connecting to the next host, because the exam does not support going from one host straight to another.

In ContainerBrainer’s practice exams there is no `ssh` step: the lab terminal is already connected to the exam’s cluster.
You still need to check the namespace.

A kubeconfig can also hold several **contexts**, each combining a cluster, a login, and a default namespace.
These commands choose a context, set its namespace, and list what you have:

```sh
kubectl config use-context CONTEXT_NAME
kubectl config set-context --current --namespace=NAMESPACE
kubectl config get-contexts
```

The last command marks the current context with `*` and shows its namespace.
If you prefer not to change the default namespace, add `-n NAMESPACE` to every command instead; just be consistent.

```figure
kubeconfig-contexts
```

## Generate YAML instead of typing it

A **manifest** is a YAML file that describes Kubernetes objects.
Never write one from memory if kubectl can write it for you.
Generate a starting file, edit what you need, and apply it:

```sh
kubectl run web --image=nginx --labels=app=web --dry-run=client -o yaml > pod.yaml
kubectl create deployment web --image=nginx --replicas=3 --dry-run=client -o yaml > deploy.yaml
kubectl apply -f deploy.yaml
```

`--dry-run=client` builds the object without sending it to the cluster, and `-o yaml` prints it as YAML.
`>` saves that output in a file.

Many tasks need no file at all.
These are called **imperative** commands, because each one tells the cluster what to do right now:

| Goal | Command |
| --- | --- |
| Pod | `kubectl run NAME --image=IMAGE` |
| Deployment | `kubectl create deployment NAME --image=IMAGE --replicas=N` |
| Service for a Deployment | `kubectl expose deployment NAME --port=P --target-port=T --type=TYPE` |
| ConfigMap | `kubectl create configmap NAME --from-literal=KEY=VALUE` |
| Secret | `kubectl create secret generic NAME --from-literal=KEY=VALUE` |
| Job | `kubectl create job NAME --image=IMAGE -- COMMAND` |
| CronJob | `kubectl create cronjob NAME --image=IMAGE --schedule="*/5 * * * *" -- COMMAND` |
| ServiceAccount | `kubectl create serviceaccount NAME` |
| Role | `kubectl create role NAME --verb=get,list --resource=pods` |
| RoleBinding | `kubectl create rolebinding NAME --role=ROLE --serviceaccount=NS:NAME` |
| Ingress | `kubectl create ingress NAME --rule="HOST/PATH=SERVICE:PORT"` |
| ExternalName Service | `kubectl create service externalname NAME --external-name=HOST` |
| PodDisruptionBudget | `kubectl create pdb NAME --selector=KEY=VALUE --min-available=1` |
| PriorityClass | `kubectl create priorityclass NAME --value=1000` |
| Short-lived ServiceAccount token | `kubectl create token NAME --duration=10m` |
| Change image | `kubectl set image deployment/NAME CONTAINER=IMAGE` |
| Scale | `kubectl scale deployment/NAME --replicas=N` |
| Add a label | `kubectl label pod NAME KEY=VALUE` |
| One-off test Pod | `kubectl run tmp --rm -it --image=busybox --restart=Never -- sh` |
| Debug a running Pod | `kubectl debug -it POD --image=busybox --target=CONTAINER -- sh` |
| Logs from before a restart | `kubectl logs POD --previous` |

Everything after `--` is the command to run inside the container.
`kubectl create --help` lists every type that `create` can make; `kubectl create deployment --help` shows its examples.

## Look things up without leaving the terminal

```sh
kubectl explain pod.spec.containers.readinessProbe
kubectl explain deployment.spec.strategy --recursive
kubectl api-resources
```

`explain` describes any field and what goes under it.
`--recursive` prints the whole tree of fields below one point, which is handy when you cannot remember a name.
`api-resources` lists every object type, its short name, and whether it lives in a namespace.

Short names save typing: `po` for pods, `deploy`, `svc`, `cm` for ConfigMaps, `sa` for ServiceAccounts, `pvc`, `pv`, `ns`, `ing` for Ingresses, and `netpol` for NetworkPolicies.

## Edit files quickly in vim

You edit files inside the terminal in the exam, so practice with a terminal editor now.
`nano` shows its commands at the bottom of the screen.
`vim` is faster once you know it, and these keys cover most needs:

| Keys | Effect |
| --- | --- |
| `i` | start typing (insert mode) |
| `Esc` | stop typing (normal mode) |
| `:wq` | save and quit |
| `:q!` | quit without saving |
| `dd` | delete the current line |
| `yy` then `p` | copy the current line, then paste it below |
| `u` | undo |
| `/text` | search for text |
| `:set paste` | paste YAML without vim re-indenting it |

A small `~/.vimrc` file, which vim reads when it starts, helps with YAML:

```text
set expandtab tabstop=2 shiftwidth=2
```

It makes the Tab key insert two spaces, because YAML does not allow tab characters for indentation.

When an object has no file, `kubectl edit deployment NAME` opens the live object in your editor.
Some fields cannot be changed on a running Pod.
When that happens, kubectl saves your edited copy to a temporary file.
Run `kubectl replace --force -f THAT_FILE` to delete the Pod and create it again with your changes.

## Work safely on a node

A **node** is one machine in the cluster.
Some tasks change a node instead of an object in the API.
Most of these are in the CKA and CKS.
Examples are the kubelet’s configuration, a static Pod manifest, or a file that exists only on that machine.
In the exam you are already on the task’s host after `ssh`; in ContainerBrainer you use `limactl shell` with the node named in the lesson.
A mistake on a node can stop the kubelet or the API server, so follow the same steps every time.

```figure
node-change-loop
```

1. Copy the file before you change it, to a folder outside `/etc/kubernetes/manifests`: `sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak`. The kubelet runs every file in the manifests folder as a static Pod, so a backup left there can start a second copy.
2. Make the smallest change that completes the task, keeping the YAML indentation exactly as it was.
3. Make the change take effect: restart the kubelet with `sudo systemctl restart kubelet` after editing its configuration, or wait for it to restart a static Pod whose manifest changed.
4. Wait for the component to return before moving on: `kubectl get --raw=/readyz` prints `ok` once the API server answers again.
5. If it does not return within two minutes, read why: `sudo journalctl -u kubelet -n 30` for the kubelet, and `sudo crictl ps -a --name kube-apiserver` then `sudo crictl logs CONTAINER_ID` for the API server.
   Fix the mistake, or copy the backup back if you cannot find it quickly.

Restarting the API server takes a minute or more.
When a task needs several API server flags, add them all in one edit so you wait once.

## Check every task before moving on

A task is only done when the result works, not when a command succeeded.

- For a workload: `kubectl get pods` shows it Running and Ready, and `kubectl describe` shows no warning events.
- For a Service: `kubectl get endpointslices -l kubernetes.io/service-name=NAME` lists the Pods, and a request from a test Pod reaches them.
- For permissions: `kubectl auth can-i VERB RESOURCE --as=system:serviceaccount:NS:NAME`.
- For a file the task asked you to write: `cat` it.

Output formats help you check exactly what was asked:

```sh
kubectl get pods -o wide
kubectl get pods --show-labels
kubectl get pod NAME -o jsonpath='{.spec.containers[*].image}'
kubectl get pods -o custom-columns=NAME:.metadata.name,NODE:.spec.nodeName
kubectl get pods --sort-by=.metadata.creationTimestamp
```

## Managing the clock

- Read each task fully before starting; note its host, namespace, names, and any file you must write.
- Do quick tasks first. If one is taking much longer than its share of the time, flag it and move on.
- Tasks carry different weights; a partly finished heavy task can be worth less than two finished light ones.
- Leave a few minutes at the end to revisit flagged tasks.
- Waiting for a Pod to shut down can cost time. `kubectl delete pod NAME --grace-period=0 --force` removes it at once; use it only when you are sure the Pod is yours and safe to remove.

## Practicing in ContainerBrainer

From module 7 on, the lessons practice these commands on a real cluster.
The six timed practice exams, two for each certification, give you similar pressure: two hours, eight tasks, and a score at the end.
They are original practice, not copies of the real exams, and a score here is not a prediction of your result.
When a practice exam shows a weak area, the results link back to the lessons that teach it.
