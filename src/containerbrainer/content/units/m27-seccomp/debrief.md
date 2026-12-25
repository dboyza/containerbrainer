## What changed

`intake` now runs with the container runtime's default seccomp filter.
The processor runs with your own profile, which refuses the four calls that change file permissions and allows everything else.
Both still do their jobs; the processor simply cannot use those calls to make a dropped file executable.

Check your understanding: why does Kubernetes treat a Pod with no `seccompProfile` as `Unconfined`, and what setting changes that default for a whole node?
How would you find out which system calls the processor really needs before writing an allowlist profile?
