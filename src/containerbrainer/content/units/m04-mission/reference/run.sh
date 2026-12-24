#!/bin/sh
set -eu
# Stop the source process so the SQLite file is quiescent before copying it.
docker stop "$BRAINER_CONTAINER"
docker cp "$BRAINER_CONTAINER:/data/jobs.db" ./jobs.db
tar -cf backup.tar jobs.db
docker volume create --label "io.brainer.lab=$BRAINER_LAB" "$BRAINER_VOLUME"
docker run --rm --label "io.brainer.lab=$BRAINER_LAB" \
  -v "$BRAINER_VOLUME:/data" -v "$BRAINER_WORKSPACE:/backup:ro" \
  "$BRAINER_PYTHON_IMAGE" sh -c 'tar -xf /backup/backup.tar -C /data && chown -R 10001:10001 /data'
docker rm "$BRAINER_CONTAINER"
docker run -d --name "$BRAINER_CONTAINER" --label "io.brainer.lab=$BRAINER_LAB" \
  -p "127.0.0.1:$BRAINER_PORT:8080" -v "$BRAINER_VOLUME:/data" "$BRAINER_IMAGE"
