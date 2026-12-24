#!/bin/sh
set -eu
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sh -c 'sudo install -m 600 -o "$(id -u)" -g "$(id -g)" /etc/kubernetes/admin.conf "$HOME/.kube/operator.conf"'
