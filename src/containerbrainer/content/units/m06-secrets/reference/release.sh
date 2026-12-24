#!/bin/sh
set -eu
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" \
  --secret id=release_token,src=release-token.txt \
  --label "io.brainer.lab=$BRAINER_LAB" -t "$BRAINER_IMAGE" .
