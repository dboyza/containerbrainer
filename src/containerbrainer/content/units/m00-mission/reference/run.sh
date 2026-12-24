#!/bin/sh
set -eu
docker rm -f "$BRAINER_CONTAINER"
docker run -d \
  --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8000" \
  -v "$BRAINER_WORKSPACE/welcome:/srv:ro" \
  -w /srv \
  "$BRAINER_PYTHON_IMAGE" \
  python -m http.server 8000
