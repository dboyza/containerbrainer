## What you’re walking into

A new `archiver` Deployment was rolled out to store archive files on a new claim called `archive`.
It never started, and the claim has been `Pending` ever since.
The storage provisioner is running, and the rest of Dispatch works normally.

## How to approach an incident

1. **Describe the symptom** in one sentence, in terms a user would notice.
2. **Collect evidence** before changing anything.
3. **Form a theory** that explains all of that evidence.
4. **Make the smallest fix** that addresses the cause.
5. **Check the result** by writing a file and reading it back.

Write each step in your notes as you go.
Hints and the reference solution are available, but using them marks this attempt as practice with help.

## Useful reminders

`Pending` tells you something has not finished; it does not tell you why.
The `standard` StorageClass waits until the first Pod that uses a claim is scheduled.
Only then does it create storage.

Read the events of both the claim and its Pod before you decide which of them to repair:

```sh
kubectl describe pvc archive
kubectl describe pod -l app=archiver --show-events
```
