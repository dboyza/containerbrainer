#!/bin/bash
# Run the figure screenshot suite on Linux in a disposable container, for a computer that is not Linux.
#   scripts/linux_figures.sh                     compare with the reviewed Linux images
#   scripts/linux_figures.sh --update-snapshots  redraw the Linux images that changed
# BRAINER_FIGURES_PLATFORM=linux/amd64 compares on x86-64 instead of this computer's processor.
set -euo pipefail
cd "$(dirname "$0")/.."
image='node:24-bookworm-slim@sha256:0e0ff40c39bc087845bfb27465a0df4ea419520094bc35842ff83dd8cbe6f9b6'
snapshots=frontend/e2e/figures.spec.ts-snapshots
output=.artifacts/linux-figures
rm -rf "$output"
mkdir -p "$output" "$snapshots"

# The checkout is read-only in the container; only results and, when asked, Linux images come back.
status=0
docker run --rm --init --shm-size 1g ${BRAINER_FIGURES_PLATFORM:+--platform "$BRAINER_FIGURES_PLATFORM"} \
  -v "$PWD:/checkout:ro" -v "$PWD/$output:/output" "$image" bash -euc '
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -qq
    apt-get install -qq -y --no-install-recommends ca-certificates curl > /dev/null
    curl -fsSLo /tmp/chrome.deb "https://dl.google.com/linux/direct/google-chrome-stable_current_$(dpkg --print-architecture).deb"
    apt-get install -qq -y --no-install-recommends /tmp/chrome.deb > /dev/null 2>&1
    google-chrome --version
    mkdir -p /work/src/containerbrainer
    tar -C /checkout --exclude=node_modules --exclude="*-darwin.png" -cf - frontend src/containerbrainer/content | tar -C /work -xf -
    cd /work/frontend
    npm ci --no-audit --no-fund --loglevel=error
    status=0
    npm run -s test:figures -- --output /output/results "$@" || status=$?
    mkdir -p /output/images
    tar -C e2e/figures.spec.ts-snapshots -cf - . | tar -C /output/images -xf -
    exit "$status"
  ' figures "$@" || status=$?

for argument in "$@"; do
  if [[ "$argument" == --update-snapshots* && "$status" == 0 ]]; then
    cp -R "$output/images/." "$snapshots/"
    echo "Linux images are in $snapshots. Look at the changed ones before committing them."
  fi
done
exit "$status"
