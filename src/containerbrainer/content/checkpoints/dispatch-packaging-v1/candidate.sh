#!/bin/sh
set -eu
cp VERSION .version-before-candidate
trap 'mv .version-before-candidate VERSION' EXIT HUP INT TERM
cp candidate.VERSION VERSION
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE-candidate" .
kind load docker-image "$BRAINER_IMAGE-candidate" --name "$BRAINER_CLUSTER"
