#!/bin/sh
set -eu
docker inspect --format '{{json .Config.Cmd}}' "$BRAINER_CONTAINER" > finding.txt
docker rm "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" \
  --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" \
  -v "$BRAINER_WORKSPACE:/app:ro" -w /app \
  "$BRAINER_PYTHON_IMAGE" python app.py
