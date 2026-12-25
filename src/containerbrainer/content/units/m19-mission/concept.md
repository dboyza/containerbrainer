## Recover the whole chain

This mission combines the three lessons: several parts of the cluster are broken at once.
The application, `crictl`, the kubelet, and the separate operator client can each fail on their own.
Each can look fine while another is broken.

There are no step-by-step commands.
Decide your own order, collect evidence before each change, and leave working layers alone.

Remember the traps from the lessons:

- a successful HTTP request does not show the kubelet is supervising the node;
- a working `kubectl` in your lab terminal says nothing about the operator client inside the VM;
- a Ready status can be out of date; a recent lease renewal is stronger evidence.

You enter the machines as before, with `limactl shell --workdir=/tmp` and `"$BRAINER_CONTROL_PLANE"` or `"$BRAINER_WORKER"`.

## Working on your own

Try it without hints first.
Hints and the reference solution are available, but using them marks this attempt as practice with help.
