#!/bin/sh
set -eu
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
registry="127.0.0.1:$BRAINER_REGISTRY_PORT"
target="$registry/dispatch:release"
docker tag "$BRAINER_IMAGE" "$target"
docker push "$target"
release=$(docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$target" | python -c 'import sys; prefix=sys.argv[1]+"@"; print(next(line.strip() for line in sys.stdin if line.startswith(prefix)))' "$registry/dispatch")
docker pull "$release"
printf 'DISPATCH_RELEASE=%s\n' "$release" > .env
docker compose up -d --scale worker=2 --wait --wait-timeout 90
# Logical backup and restore do not assume raw live PostgreSQL files are portable.
docker exec "$BRAINER_PROJECT-db" pg_dump -U dispatch -d dispatch -Fc > dispatch.dump
docker exec "$BRAINER_PROJECT-db" createdb -U dispatch restored
docker exec -i "$BRAINER_PROJECT-db" pg_restore -U dispatch -d restored --exit-on-error < dispatch.dump
