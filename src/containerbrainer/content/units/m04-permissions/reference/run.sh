#!/bin/sh
set -eu
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" -v "$BRAINER_VOLUME:/data" "$BRAINER_PYTHON_IMAGE" chown 10001:10001 /data
