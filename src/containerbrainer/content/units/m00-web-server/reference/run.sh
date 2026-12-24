#!/bin/sh
set -eu
docker run -d \
  --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8000" \
  -v "$BRAINER_WORKSPACE/site:/site:ro" \
  -w /site \
  "$BRAINER_PYTHON_IMAGE" \
  python -m http.server 8000
