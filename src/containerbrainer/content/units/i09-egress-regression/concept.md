## What you’re walking into

Someone tidied up the egress NetworkPolicies in namespace `dispatch`, the rules for its outgoing traffic.
Since then, requests to Dispatch fail and the workers keep logging dependency errors.
Oddly, the trusted frontend can still open a connection to the API.

## How to approach an incident

1. **Describe the symptom** in one sentence, in terms a user would notice.
2. **Collect evidence** before changing anything.
3. **Form a theory** that explains all of that evidence.
4. **Make the smallest fix** that addresses the cause.
5. **Check the result** with a new job from the trusted frontend.

Write each step in your notes as you go.
Hints and the reference solution are available, but using them marks this attempt as practice with help.

## Useful reminders

- Looking up a name and connecting to the address it returns are separate steps, and each one must be allowed.
- A connection can be blocked by the sender’s egress rules *or* the receiver’s ingress rules.
- One successful connection does not show every path works; test each dependency separately.

The boundary you must keep:

- `trusted-client` in namespace `frontend` reaches the API, but not PostgreSQL directly;
- `untrusted-client` in `frontend` cannot reach the API, and neither can `outside-client` in namespace `brainer-observer`;
- the API and workers look up names in the cluster’s DNS, over both UDP and TCP;
- the API and workers reach PostgreSQL and Redis;
- the API cannot reach `egress-target` in `brainer-observer`, an unrelated service.

Removing the policies would make everything connect and break that boundary, so it does not count as a fix.
