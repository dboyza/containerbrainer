#!/bin/sh
set -eu
docker build --platform "$DOCKER_DEFAULT_PLATFORM" --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
docker rm -f "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" -p "127.0.0.1:$BRAINER_PORT:8080" "$BRAINER_IMAGE"
