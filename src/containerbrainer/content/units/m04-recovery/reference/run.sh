#!/bin/sh
set -eu
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  -v "$BRAINER_VOLUME-source:/data:ro" -v "$BRAINER_WORKSPACE:/backup" \
  "$BRAINER_PYTHON_IMAGE" tar -cf /backup/backup.tar -C /data jobs.db
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  -v "$BRAINER_VOLUME:/data" -v "$BRAINER_WORKSPACE:/backup:ro" \
  "$BRAINER_PYTHON_IMAGE" sh -c 'tar -xf /backup/backup.tar -C /data && chown -R 10001:10001 /data'
