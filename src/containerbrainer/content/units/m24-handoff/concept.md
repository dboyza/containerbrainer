## Still answering is not the same as finished

The Dispatch API uses a rolling update that never takes an old Pod away before a new one is ready (`maxUnavailable: 0`, `maxSurge: 1`).
That is good for users: if the new version cannot start, the old Pods keep serving.
It also means a failed release can go unnoticed, because health checks still pass.

In this lab, someone changed the API's image to one that does not exist.
The old Pods are still answering, and one new Pod is stuck.

A Deployment reports four numbers, and together they tell you whether a rollout has finished:

| Number | Meaning |
| --- | --- |
| desired | how many copies you asked for |
| up-to-date | how many use the newest Pod template |
| available | how many are ready to serve |
| total | how many exist, old and new together |

A rollout is done only when all four agree.

```figure
rollout-columns
```

## Worked example: read the rollout

```sh
kubectl rollout status deployment/dispatch --timeout=20s
kubectl get deployment dispatch -o wide
kubectl describe deployment dispatch
kubectl get pods -l app=dispatch
kubectl rollout history deployment/dispatch
```

`rollout status` ends with `exceeded its progress deadline`.
This Deployment sets `progressDeadlineSeconds: 120`, so Kubernetes reports a rollout as failed after two minutes without progress.
If you are quicker than that, the command stops waiting after 20 seconds instead.

`get deployment` shows:

```text
NAME       READY   UP-TO-DATE   AVAILABLE
dispatch   2/2     1            2
```

`READY` shows ready copies, then desired copies, so `2/2` looks healthy.
But only one copy is up to date, and `-o wide` adds the image it is trying to use.
`describe deployment` has all four numbers on one line:

```text
Replicas: 2 desired | 1 updated | 3 total | 2 available | 1 unavailable
```

One Pod is stuck in `ErrImageNeverPull`; `kubectl describe pod POD_NAME`, with that Pod's name, shows the exact image name in its events.
`ErrImageNeverPull` means the Pod's `imagePullPolicy` is `Never`, so the kubelet may only use images already on the node, and this one is not there.
With a normal pull policy the same mistake shows as `ErrImagePull` and then `ImagePullBackOff`.
`rollout history` lists earlier revisions you can go back to.

## Fix it

Either go back to the previous revision:

```sh
kubectl rollout undo deployment/dispatch
```

kubectl warns that the Deployment was previously managed with `kubectl apply`.
That means the YAML file is not changed, only the live Deployment.
Here the file already names the working image, so that is fine.

Or name a working image yourself, with `kubectl set image deployment/dispatch api="$BRAINER_IMAGE"`.
`api` is the container's name, and `$BRAINER_IMAGE` holds the name of this lab's working Dispatch image.
In this lab the previous revision is known to work, so `undo` is the simplest choice.
Then wait for `kubectl rollout status deployment/dispatch` to finish, and check that the stuck Pod has gone.
Submit a new job, as you did in the triage lesson, and watch it reach `done`.

A rollback only changes the Deployment.
It does not undo database changes a new version made, bring back deleted data, or replace a leaked password.
Say so in your handoff, so nobody assumes more was restored than really was.

## Write a handoff someone else can use

A **handoff** is a note for the next person on call, who did not see your terminal.
Write `handoff.md` so they could check the system and spot the same problem again on their own:

- the context and namespace you worked in, from `kubectl config get-contexts`;
- the symptom, and the evidence that showed its cause;
- what you changed;
- the commands that check the result, what each should show, and what it would mean if it showed something else;
- when to roll back, and when to ask for help;
- what this setup still cannot survive, such as losing its only worker.

Never paste kubeconfigs, tokens, passwords, or private keys into a handoff.
Check work tests the Deployment and a real job; your handoff is for you to compare with the reference.

## If something goes wrong

- **`rollout undo` brings the bad image back**: you ran it twice. Each `undo` returns to the revision before the current one, so the second undid your fix. Run it once more, or set the working image by name.
- **The new Pod is still stuck after `set image`**: read its events again. They name the image, which must be exactly the one in `$BRAINER_IMAGE`.
- **A Pod shows `Terminating` just after your fix**: the stuck Pod is being removed. Wait a few seconds, then look again.
