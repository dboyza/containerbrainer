## Your own maintenance window

A **maintenance window** is a time agreed in advance when a service may be interrupted for planned work.
The team has approved one to upgrade this cluster from 1.36.5 to 1.37.1.
It is your job from start to finish: plan it, carry it out, check it, and hand it over.
Dispatch is running on it, and its data must survive.

Before you start, decide what you will check after each step, and what would make you stop.
Keep the stages separate in your mind:

- copying and installing packages;
- upgrading the control plane;
- draining each node and upgrading its kubelet;
- returning each node to service.

With one control-plane node, and the database on the worker, there will be real interruptions.
Say so honestly in your handoff instead of claiming the service never stopped.

The `stage-upgrade`, `wait-upgraded-node`, and `refresh-client` helpers from the upgrade lesson work here too.

## Working on your own

Try it without hints first.
Hints and the reference solution are available, but using them marks this attempt as practice with help.
Check work tests the live cluster; your handoff is for you to review against `handoff-rubric.md`.
