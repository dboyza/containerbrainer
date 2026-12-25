## Reviewing your attempt

Open each task in the results to see what ContainerBrainer checked and what it found.
A task can earn part of its marks when some of its checks pass.

Common gaps in this exam:

- a newer kubectl does not mean the cluster was upgraded; check `kubectl get --raw=/version` and each node's kubelet version;
- a renewed certificate file is not proof; check the certificate the API server sends, with `openssl s_client`;
- fixing a NetworkPolicy by allowing everything loses the marks for the rules that should still deny traffic;
- a PodDisruptionBudget must allow exactly the disruptions asked for, so check `ALLOWED DISRUPTIONS` in `kubectl get pdb`;
- a disruption budget blocks a drain when the evicted Pods have no other node to move to. With one worker, do the maintenance first and add the budget afterwards.

For each task you missed, work through the lesson it links to, then try a fresh attempt without help.
