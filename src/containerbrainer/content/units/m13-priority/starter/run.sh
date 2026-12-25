#!/bin/sh
set -eu
# This lab gives the node exactly four "slots", an extended resource, so capacity
# runs out the same way on every computer. Real clusters run out of CPU or memory.
node=$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')
kubectl patch node "$node" --subresource=status --type=json \
  -p '[{"op":"add","path":"/status/capacity/brainer.io~1slots","value":"4"}]' >/dev/null
python render.py batch.yaml | kubectl apply -f -
# The first time, let the batch work fill the node before Dispatch arrives. Later runs
# must not wait for it, because a batch Pod may already have made way for the API.
if ! kubectl get deployment dispatch >/dev/null 2>&1; then
  kubectl rollout status deployment/report-batch --timeout=90s
fi
if [ -f priority.yaml ]; then
  kubectl apply -f priority.yaml
fi
for file in settings.yaml identity.yaml platform.yaml worker.yaml agent.yaml maintenance.yaml; do
  python render.py "$file" | kubectl apply -f -
done
if ! kubectl wait --for=condition=Available deployment/dispatch --timeout=60s; then
  echo "Dispatch is not fully available yet. Run: kubectl get pods -l app=dispatch"
fi
