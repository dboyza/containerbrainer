## Compare your diagnosis

The worker's kubelet configuration had `shutdownGracePeriod: invalid-duration`.
That setting needs a **duration**, a length of time written like `30s` or `5m`.
The kubelet could not read the value, so it exited each time systemd restarted it, and the node stopped reporting.
The kubelet's journal named the field and the parse error directly.
Setting a valid duration, such as `0s`, and then restarting the kubelet brought the same node back to `Ready`.

Check your understanding:
Why did the node show `NotReady` even though some of its containers were still running?
Why would deleting and rejoining the node have been a bigger change than the problem needed?
How could someone test a kubelet configuration change on one node before rolling it out to all of them?
