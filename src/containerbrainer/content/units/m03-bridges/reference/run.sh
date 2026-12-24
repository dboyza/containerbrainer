#!/bin/sh
set -eu
docker network create --label "io.brainer.lab=$BRAINER_LAB" "$BRAINER_NETWORK"
docker network connect --alias dependency "$BRAINER_NETWORK" "$BRAINER_CONTAINER-dependency"
docker network connect "$BRAINER_NETWORK" "$BRAINER_CONTAINER"
