#!/bin/sh
set -eu
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" --label "io.brainer.lab=$BRAINER_LAB" -f Dockerfile -t "$BRAINER_IMAGE" staged-context
