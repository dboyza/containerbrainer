## Bring back the deleted objects

The trusted frontend is gone, so nobody can submit jobs through it.
Bring back two deleted objects with their original UIDs:

- Deployment `trusted-client` in namespace `frontend`;
- ConfigMap `maintenance-sentinel` in namespace `default`.

The snapshot is on the control-plane node, at `/var/lib/etcd/brainer-recovery.db`.
Open a shell there with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`.

- Restore into a new directory and switch the etcd manifest to it; do not overwrite etcd's current data.
- Restore with `--bump-revision=1000000000 --mark-compacted`, so controllers read everything again.
- Keep the original nodes, namespace `dispatch`, its database claim, and the stored job.
- Show the API is ready, a new Pod gets scheduled, and a new job from the restored frontend completes. In the lab terminal, `python wait-control-plane.py` tests the first two.

In your notes, record what else a restore like this would roll back, and why the database's data needed no restore.
