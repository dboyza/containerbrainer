## What you’re walking into

After someone tidied up the port names in the API’s Deployment, both API Pods finish starting and answer health requests if you ask them directly.
But they never become Ready, so the `dispatch` Service has no usable endpoints and nobody can submit jobs.

## How to approach an incident

1. **Describe the symptom** in one sentence, in terms a user would notice.
2. **Collect evidence** before changing anything.
3. **Form a theory** that explains all of that evidence.
4. **Make the smallest fix** that addresses the cause.
5. **Check the result** the way a user would, with a new job through the Service.

Write each step in your notes as you go.
Hints and the reference solution are available, but using them marks this attempt as practice with help.

## Useful reminders

Each probe asks a different question and has its own settings, so one can pass while another fails.
`kubectl describe pod` shows where each probe sends its request, and lists recent failures under Events.
Read the failure message closely.
“Connection refused” means nothing was listening at that address.
An HTTP error such as 503 means the application answered, and said it was not ready.

`kubectl get endpointslices` lists every selected Pod’s address, including Pods that are not ready.
Get a slice’s name from that list, then use `kubectl describe endpointslice NAME` to see each address’s `Ready` condition.
