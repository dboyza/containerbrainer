#!/bin/sh
set -eu
python -m containerbrainer.native lb-config > haproxy.cfg
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo tee /etc/haproxy/haproxy.cfg < haproxy.cfg >/dev/null
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo haproxy -c -f /etc/haproxy/haproxy.cfg
limactl shell --workdir=/tmp "$BRAINER_WORKER" sudo systemctl reload haproxy
kubectl get --raw=/readyz
