## Drain the extra worker safely

1. Look at the Pods on `lima-$BRAINER_NODE_PREFIX-worker2`, who owns them, where the database runs, and the disruption budget.
2. Change the budget so that at least one of the two API copies must stay available.
3. Drain `lima-$BRAINER_NODE_PREFIX-worker2` with the command from Understand, and leave it cordoned.
4. Run `kubectl rollout status deployment/dispatch` and wait until the replacement copy is running.
5. Choose **Check work**.

Do not delete the Node or bypass evictions.
Two API copies must end up available on the remaining nodes, the stored data must survive, and a new job must complete.
