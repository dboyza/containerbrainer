#!/bin/sh
set -eu
docker exec --user 0 "$BRAINER_CONTAINER" chmod 600 /data/jobs.db
