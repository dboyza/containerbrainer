## Make changes on purpose, in the right place

So far you have applied files that were mostly written for you.
This lesson covers three habits that keep you safe, and fast, when you change a cluster yourself:

1. Know which cluster you are talking to.
2. Check a change before applying it.
3. Generate YAML instead of typing it from memory.

You will use the first two to update a file that this cluster refuses.

## Which cluster am I talking to?

kubectl reads a **kubeconfig** file to know which clusters exist, how to log in to each, and which one to use.
A **context** is a saved combination of a cluster, a login, and a default namespace.
Whichever context is **current** receives every command you type.

```figure
kubeconfig-contexts
```

```sh
kubectl config current-context
kubectl config get-contexts
kubectl config view --minify
```

The first prints the current context’s name.
The second lists all contexts, marking the current one with `*`.
The third shows only the current context’s settings; look for its `namespace`.

ContainerBrainer gives each lab its own kubeconfig through the `KUBECONFIG` variable, so your personal kubeconfig is never touched.

The same care pays off in the certification exams.
Each question names a computer to connect to with `ssh`, and usually a namespace to work in.
Working in the wrong place is an easy way to lose points.

At work, one kubeconfig often holds several clusters.
Two commands change where your commands go:

```sh
kubectl config use-context CONTEXT_NAME
kubectl config set-context --current --namespace=NAMESPACE
```

The first switches to a different context; the second changes the default namespace of the current one.
The words in capitals stand for names you would fill in.
This lab has only one context and the right namespace, so you do not need to run either command.
Still, get into the habit of checking before every change.

## Check a change before you apply it

Two commands show what a file would do, without changing the cluster:

```sh
python render.py deployment.yaml | kubectl diff -f -
python render.py deployment.yaml | kubectl apply --dry-run=server -f -
```

- `python render.py deployment.yaml` prints the file with this lab’s image name filled in. `run.sh` uses it too.
- `|` passes that text to kubectl, where `-f -` means “read the file from the pipe.”
- `kubectl diff` shows what would change in the live object. Lines starting with `-` would go, and lines starting with `+` would be added.
- `--dry-run=server` sends the object to the cluster for full checking without saving it, so you find mistakes before anything changes.

```figure
change-workflow
```

With the file as supplied, both commands fail.
That is the problem to solve in this lab, and the next section explains it.

After a real `apply`, remember that acceptance is not the same as success.
`kubectl rollout status` tells you when the new Pods are actually running.

## API versions change over time

Every manifest starts with `apiVersion` and `kind`.
Together they tell Kubernetes which version of which object type the file describes.
Kubernetes retires old versions: Deployments were once `extensions/v1beta1`, but modern clusters only accept `apps/v1`.
A file written for a retired version is rejected with a message like this:

```text
no matches for kind "Deployment" in version "extensions/v1beta1"
ensure CRDs are installed first
```

The second line is about add-on object types, so ignore it here.

Changing the namespace or context does not help, because the file itself asks for something the cluster no longer has.
To see which versions your cluster serves:

```sh
kubectl api-resources | grep -i deployment
kubectl explain deployment
```

`api-resources` lists every object type with its API version, and `grep` keeps only the lines about Deployments.
`explain` shows the group and version at the top.
When you migrate a file, change `apiVersion`, and check with `kubectl explain` that the fields you use still exist.
For Deployments, `apps/v1` requires a `spec.selector` that matches the Pod template’s labels.

Run the diff and the dry run again after your edit.
The dry run should end with `(server dry run)`, and the diff should show `replicas` changing from 1 to 2.
The diff also shows `generation` going up, a counter Kubernetes adds to on every change.

## Edit a live object

Sometimes an object was created by hand and has no file, or you need a quick change.
`kubectl edit` opens the live object in a text editor and applies your change when you save and close:

```sh
KUBE_EDITOR=nano kubectl edit service dispatch
```

`KUBE_EDITOR=nano` picks the editor for this one command; without it, kubectl uses your `EDITOR` setting, or `vi` if none is set.
Look around, then leave with Control-X without changing anything.
If an edit is invalid, kubectl reopens the file with an error message at the top.
A live edit leaves your workspace files out of date, so prefer editing the file and applying it when one exists.

## Generate YAML instead of writing it

Typing a Deployment from memory is slow and error-prone.
kubectl can write a correct starting file for you:

```sh
kubectl create deployment demo --image=nginx --replicas=2 --dry-run=client -o yaml
```

`--dry-run=client` means “don’t send anything to the cluster”, and `-o yaml` prints the object instead.
Add `> demo.yaml` to save it, edit what you need, then apply it.
The same trick works for `kubectl run`, `kubectl create service`, `kubectl create configmap`, and more.
You will use it constantly in the exams.

## If something goes wrong

- **`no matches for kind "Deployment"`**: the `apiVersion` is still wrong. It must be exactly `apps/v1`.
- **`selector does not match template labels`**: the labels under `spec.selector.matchLabels` and `spec.template.metadata.labels` must be the same. Both should say `app: dispatch`.
- **`spec.selector: Required value`**: the selector was deleted. Put it back under `spec`.
- **`InvalidImageName` in the Pod list**: the file was applied directly, so its image name was never filled in. Use `sh run.sh`.
- **`kubectl diff` prints nothing**: the cluster already matches your file.
