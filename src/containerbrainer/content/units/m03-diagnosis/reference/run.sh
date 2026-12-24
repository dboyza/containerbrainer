#!/bin/sh
set -eu
docker rm -f "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" \
  --network "$BRAINER_NETWORK" -e UPSTREAM_URL=http://dependency:8080/healthz \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
