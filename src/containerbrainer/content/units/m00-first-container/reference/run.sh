#!/bin/sh
set -eu
docker run \
  --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  "$BRAINER_PYTHON_IMAGE" \
  python -c "print('Hello from inside a container')"
