## Git as the source of truth

**GitOps** means the desired state of your cluster lives in a Git repository, and a controller keeps the cluster matching it.
To change what runs, you commit to Git; the controller notices and applies it.
Manual changes to the cluster are undone on the controller’s next pass, the same reconciliation idea you have seen throughout Kubernetes.

```figure
gitops-loop
```

If Git is new to you, these four words are enough here:

- A **repository** is a folder whose history Git records.
- A **commit** is one saved change, named by a long ID.
- A **branch** is a named line of commits; this one is called `main`.
- To **push** is to send your commits to a Git server, where others, or a controller, can fetch them.

This lab runs a real local Git server and **Flux**, a popular GitOps controller.
Nothing is sent to an external Git host.
The practice repository is the `delivery` folder in your workspace, with its own local author settings; your own Git configuration is untouched.
It has one folder for each environment, `environments/development` and `environments/staging`, each with a Deployment that names an image by digest.

## Two Flux objects

- A **GitRepository** tells Flux where to fetch from and how often.
- A Flux **Kustomization** tells Flux which folder of that repository to build and apply, and how often.
  It also says whether to **prune**, which means deleting objects that were removed from Git.

The Flux Kustomization is a cluster object; the `kustomization.yaml` file inside the repository is an ordinary Kustomize build file.
The names are similar, but they are different things.

```sh
git -C delivery log --oneline --decorate
kubectl get gitrepositories -n flux-system
kubectl get kustomizations.kustomize.toolkit.fluxcd.io -n flux-system
kubectl describe kustomization.kustomize.toolkit.fluxcd.io development -n flux-system
```

- `git -C delivery` runs Git inside the `delivery` folder, and `log --oneline` lists its commits, newest first. `HEAD` means the commit you are on.
- The long name `kustomizations.kustomize.toolkit.fluxcd.io` asks for Flux’s own object type by its full name.
- `-n flux-system` is the namespace where Flux and its objects live.

The GitRepository is Ready, and its status ends with the commit Flux fetched:

```text
stored artifact for revision 'main@sha1:7ac44a48...'
```

The two Kustomizations show nothing under `READY`, because they have never run.
`kubectl describe` shows why: `Suspend:  true`.

## Reading Flux’s status

Several things can go wrong separately, so check each:

- Did the GitRepository fetch the latest commit?
- Did the Kustomization build and apply that commit? Compare its `lastAppliedRevision` with `git -C delivery rev-parse HEAD`.
- Is it `Ready`, with a current `observedGeneration`?
- Is the application itself working?

A folder that does not exist fails at the build step even though fetching worked.
A folder containing a broken Deployment can apply successfully and still fail its health check.

## Suspending and resuming

Setting `suspend: true` on a Kustomization pauses it: nothing new is applied, and nothing already running is deleted.
In this lab both environments were paused before their first deployment, so the API does not exist yet.

`flux.yaml` defines the GitRepository and one Kustomization for each environment.
After changing it, apply it and wait:

```sh
python render.py flux.yaml | kubectl apply -f -
python gitops.py wait
```

`gitops.py wait` waits until both environments have applied the current commit and report Ready, then prints that commit’s ID.
It only waits; it does not fix anything.
Compare the ID with the revision each environment applied:

```sh
git -C delivery rev-parse HEAD
kubectl get kustomizations.kustomize.toolkit.fluxcd.io -n flux-system
kubectl get deployments
```

`rev-parse HEAD` prints the full ID of the current commit.
Both Kustomizations should now be Ready, with `Applied revision: main@sha1:` followed by the same ID.
The Deployments `dispatch` (development) and `dispatch-staging` should both exist.

## Limiting what Flux can do

Flux applies your application’s manifests as a ServiceAccount called `dispatch-deployer` (set by `serviceAccountName`), which may only manage Deployments in `dispatch` and read the Pods and ReplicaSets they create.
It cannot read Secrets through the API or touch `kube-system`.
Anyone who can push to the repository can still deploy code that runs in that namespace, so write access to the repository is effectively deployment access.
The database password is created separately and never committed.

## If something goes wrong

- **`Flux did not apply the current commit within three minutes`**: usually an environment is still suspended. `flux.yaml` has two `suspend` lines, one for each environment.
- **`spec.url: Invalid value: "${BRAINER_GIT_CLUSTER_URL}"`**: `flux.yaml` was applied without `render.py`. Apply it again with the full command.
- **You edited `flux.yaml`, but nothing changed**: Flux reads the objects in the cluster, not your file. Apply the file.
- **An environment is not Ready after resuming**: read its message with `kubectl describe`, as above. The message names the step that failed.
