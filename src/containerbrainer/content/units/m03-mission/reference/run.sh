#!/bin/sh
set -eu
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
docker network create --label "io.brainer.lab=$BRAINER_LAB" "$BRAINER_NETWORK"
docker run -d --name "$BRAINER_CONTAINER-dependency" --label "io.brainer.lab=$BRAINER_LAB" \
  --network "$BRAINER_NETWORK" --network-alias dependency "$BRAINER_IMAGE"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" \
  --network "$BRAINER_NETWORK" -e UPSTREAM_URL=http://dependency:8080/healthz \
  -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
