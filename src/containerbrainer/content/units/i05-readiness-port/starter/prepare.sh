#!/bin/sh
set -eu
sh run.sh
python -m containerbrainer.fixtures.incident readiness
