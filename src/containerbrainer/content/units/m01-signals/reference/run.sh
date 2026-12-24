#!/bin/sh
set -eu
curl --retry 10 --retry-connrefused --retry-delay 1 --fail "http://127.0.0.1:$BRAINER_PORT/healthz"
docker stop "$BRAINER_CONTAINER"
