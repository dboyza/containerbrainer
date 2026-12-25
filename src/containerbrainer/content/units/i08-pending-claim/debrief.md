## Compare your diagnosis

The archiver’s `nodeSelector` required a node labeled for a `cold` storage tier, and no node had that label.
The Pod could not be scheduled, so the claim waited forever for the first Pod that would use it.
Pointing the archiver at the existing `warm` tier let the Pod schedule.
The provisioner then created storage on that node, and the claim was bound to it.

Check your understanding:
Which event showed the problem was scheduling, not storage?
Why would switching to an `emptyDir` have looked like a fix, while failing the real requirement?
