## Get the workers and the node agent running

1. Look at the `worker` Deployment and the `dispatch-node-agent` DaemonSet and work out why each has no Pods.
2. Change `worker.yaml` to ask for two copies.
3. Remove the node selector that matches no node, `brainer.invalid/node: missing`, from `agent.yaml`.
4. Run `sh run.sh` to apply your files, then wait for both rollouts.
5. Submit a job and find the worker log line showing it was completed.
6. Choose **Check work**.

Check work submits its own job and checks a worker finishes it, and that the agent is running on every node it is allowed on.
