#!/bin/sh
set -eu
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" --label "io.brainer.lab=$BRAINER_LAB" -t "$BRAINER_IMAGE" .
docker rm "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
