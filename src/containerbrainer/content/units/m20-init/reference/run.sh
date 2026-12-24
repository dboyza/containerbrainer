#!/bin/sh
set -eu
umask 077
python -m containerbrainer.native init-config > init.yaml
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo kubeadm init --config=/dev/stdin < init.yaml
python -m containerbrainer.native refresh-client
