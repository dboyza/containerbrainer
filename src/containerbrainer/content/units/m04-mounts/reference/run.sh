#!/bin/sh
set -eu
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
mkdir -p "$BRAINER_STORAGE"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" --user "$(id -u):$(id -g)" -p "127.0.0.1:$BRAINER_PORT:8080" --mount "type=bind,source=$BRAINER_STORAGE,target=/data" "$BRAINER_IMAGE"
