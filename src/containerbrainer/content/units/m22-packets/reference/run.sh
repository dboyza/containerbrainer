#!/bin/sh
set -eu
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo iptables -t raw -D PREROUTING -p udp --dport 4789 -m comment --comment "brainer-$BRAINER_LAB-vxlan" -j DROP
