#!/bin/sh
set -eu
python -m containerbrainer.native stage-upgrade
packages="/tmp/brainer-$BRAINER_LAB-upgrade"
for guest in "$BRAINER_CONTROL_PLANE" "$BRAINER_WORKER"; do
  limactl shell --workdir=/tmp "$guest" sudo apt-mark unhold kubeadm
  limactl shell --workdir=/tmp "$guest" sudo dpkg -i "$packages/kubeadm_1.37.1-1.1_${BRAINER_ARCH}.deb"
  limactl shell --workdir=/tmp "$guest" sudo apt-mark hold kubeadm
  if [ "$guest" = "$BRAINER_CONTROL_PLANE" ]; then
    limactl shell --workdir=/tmp "$guest" sudo kubeadm upgrade plan v1.37.1
    limactl shell --workdir=/tmp "$guest" sudo kubeadm upgrade apply v1.37.1 --yes
  else
    limactl shell --workdir=/tmp "$guest" sudo kubeadm upgrade node
  fi
  kubectl drain "lima-$guest" --ignore-daemonsets --delete-emptydir-data --timeout=180s
  limactl shell --workdir=/tmp "$guest" sudo apt-mark unhold kubelet kubectl
  limactl shell --workdir=/tmp "$guest" sudo dpkg -i "$packages/kubelet_1.37.1-1.1_${BRAINER_ARCH}.deb" "$packages/kubectl_1.37.1-1.1_${BRAINER_ARCH}.deb"
  limactl shell --workdir=/tmp "$guest" sudo apt-mark hold kubelet kubectl
  limactl shell --workdir=/tmp "$guest" sudo systemctl daemon-reload
  limactl shell --workdir=/tmp "$guest" sudo systemctl restart kubelet
  python -m containerbrainer.native wait-upgraded-node "$guest"
  kubectl uncordon "lima-$guest"
done
kubectl wait --for=condition=Ready nodes --all --timeout=180s
python -m containerbrainer.native refresh-client
sh bootstrap.sh
