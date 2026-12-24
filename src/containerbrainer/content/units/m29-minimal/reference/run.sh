#!/bin/sh
set -eu
sh release.sh
docker rm -f "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
