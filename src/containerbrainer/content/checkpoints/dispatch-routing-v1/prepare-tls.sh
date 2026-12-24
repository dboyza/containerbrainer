#!/bin/sh
set -eu
mkdir -p "$BRAINER_STORAGE"
chmod 700 "$BRAINER_STORAGE"
if [ ! -f "$BRAINER_STORAGE/tls.crt" ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj '/CN=dispatch.test' \
    -addext 'subjectAltName=DNS:dispatch.test' \
    -keyout "$BRAINER_STORAGE/tls.key" -out "$BRAINER_STORAGE/tls.crt" 2>/dev/null
  chmod 600 "$BRAINER_STORAGE/tls.key"
fi
kubectl create secret tls dispatch-tls --cert="$BRAINER_STORAGE/tls.crt" \
  --key="$BRAINER_STORAGE/tls.key" --dry-run=client -o yaml | kubectl apply -f -
