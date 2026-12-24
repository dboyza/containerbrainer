#!/bin/sh
set -eu
docker run -d \
  --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  "$BRAINER_PYTHON_IMAGE" \
  sleep infinity
docker exec "$BRAINER_CONTAINER" sh -c 'echo "written in the first container" > /tmp/note.txt'
