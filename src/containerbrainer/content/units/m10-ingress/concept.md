## Route web traffic by name and path

A LoadBalancer Service gives each application an address of its own.
Real sites usually want one entry point instead.
It sends `shop.example.com` to one app and `api.example.com/v2` to another, over HTTPS.
**Ingress** describes that: rules that route HTTP requests to Services by hostname and path.

An Ingress is only a set of rules.
Something must read them and pass each request on: an **ingress controller**.
A program that receives requests and passes them on like this is called a **proxy**.
This lab runs the **Traefik** controller for you.

An **IngressClass** names a controller, and `ingressClassName` in an Ingress says which controller should handle it.
Without a controller, Kubernetes accepts an Ingress but nothing carries its traffic.

```figure
ingress-routing
```

## An Ingress, piece by piece

This is what a correct Ingress for this lab looks like:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: dispatch
spec:
  ingressClassName: traefik
  tls:
  - hosts: [dispatch.test]
    secretName: dispatch-tls
  rules:
  - host: dispatch.test
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: dispatch
            port:
              number: 8080
```

- `rules` match a hostname and a path, and send matching requests to a **backend**: a Service and one of its ports.
- `pathType: Prefix` matches `/` and everything under it; `Exact` matches only that exact path.
- `tls` names the Secret that holds the certificate for those hostnames. **TLS** is the encryption that turns HTTP into HTTPS.

The Secret has the special type `kubernetes.io/tls`, with two keys: `tls.crt` for the certificate and `tls.key` for its private key.

The file in your workspace also has two `annotations`.
An **annotation** is an extra note on an object, often read by one particular tool.
These two tell Traefik to serve this route on its HTTPS entry point only, so leave them as they are.

## What HTTPS actually checks

When you connect over HTTPS, the server first shows a **certificate**, before any web page is exchanged.
Your client checks two things:

1. It was issued by someone the client **trusts**.
2. It is for the **hostname** you asked for.

If either check fails, curl refuses to continue.
`--insecure` skips both checks.
The connection is still encrypted, but you no longer know who you are talking to, so never use it to “fix” a certificate problem.

```figure
tls-checks
```

## Inspect the starting state

```sh
kubectl get ingressclass
kubectl describe ingress dispatch
kubectl describe secret dispatch-tls
kubectl get service dispatch
```

The useful part of `describe ingress` looks like this:

```text
TLS:
  missing-certificate terminates dispatch.test
Rules:
  Host           Path  Backends
  ----           ----  --------
  dispatch.test
                 /   dispatch:9090 (10.244.0.8:8080,10.244.0.9:8080)
```

Compare two things with the other objects:

- The line under `TLS` names the Secret this Ingress asks for. Is that the Secret that exists?
- Under `Backends` is the Service and port, here `dispatch:9090`. Does the Service have that port?

Do not be reassured by the Pod addresses in brackets: they appear even when the port is wrong.

Fix `ingress.yaml`, then apply it with `sh run.sh`.

## Test it with certificate checks on

The lab made a practice certificate for `dispatch.test` and saved a copy at `$BRAINER_TLS_CERT`.
Your computer does not know that hostname, or trust that certificate, so the test uses extra curl options:

```sh
curl --noproxy '*' --fail --cacert "$BRAINER_TLS_CERT" \
  --resolve "dispatch.test:$BRAINER_TLS_PORT:127.0.0.1" \
  "https://dispatch.test:$BRAINER_TLS_PORT/healthz"
```

- `--cacert` tells curl to trust this one practice certificate, for this request only.
- `--resolve` says “for this request, `dispatch.test` means 127.0.0.1”, without changing your computer’s settings. curl still checks the certificate is for `dispatch.test`.
- `--noproxy '*'` ignores any proxy settings on your computer.
- `$BRAINER_TLS_PORT` is the port on your computer that leads to Traefik’s HTTPS entry point.

A working route prints Dispatch’s reply, containing `"service": "dispatch"`.

## Create one from the command line

```sh
kubectl create ingress demo --class=traefik --rule="dispatch.test/*=dispatch:8080,tls=dispatch-tls" --dry-run=client -o yaml
```

Read the rule as `HOST/PATH=SERVICE:PORT,tls=SECRET`.
The `*` at the end of the path produces `pathType: Prefix`.

Ingress is stable and very widely used.
The next lesson introduces **Gateway API**, its newer, more flexible successor, which the CKA exam also covers.

## If something goes wrong

- **`no alternative certificate subject name matches target hostname 'dispatch.test'`**: Traefik could not find the Secret, so it showed a stand-in certificate of its own. Check `secretName`, then apply again.
- **`The requested URL returned error: 404`**: the certificate is fine, but no working route matched. Check the backend’s Service name and port, and that `host` is still `dispatch.test`.
- **`self-signed certificate`**: curl was not told to trust the practice certificate. Add the `--cacert` option.
- **`Could not resolve host: dispatch.test`**: the `--resolve` option is missing or misspelled. It needs the hostname, the port, and the address, separated by colons.
