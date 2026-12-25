## What you’re walking into

A release changed some labels.
Since then, both Dispatch API Pods are running and ready.
You can reach each one directly by its IP, but requests to the `dispatch` Service fail to connect.

## How to approach an incident

1. **Describe the symptom** in one sentence, in terms a user would notice.
2. **Collect evidence** before changing anything.
3. **Form a theory** that explains all of that evidence.
4. **Make the smallest fix** that addresses the cause.
5. **Check the result** the way a user would, with a new job through the Service.

Write each step in your notes as you go.
Hints and the reference solution are available, but using them marks this attempt as practice with help.

## Useful reminders

A Service’s name can resolve perfectly while it has no Pods behind it.
Its EndpointSlices show which Pods it has actually selected.
The Services lesson explains how a Service chooses its Pods.

The release changed objects directly in the cluster, not through a workspace file.
You can make your repair the same way, with `kubectl edit KIND NAME`.
Replace `KIND` with the type of object, such as `deployment`, and `NAME` with its name.
