## Gateway API: routing with clear ownership

**Gateway API** is the newer way to route traffic into a cluster, and the CKA exam now includes it.
Ingress puts the entry point and the routes in one object.
Gateway API splits them into three, so that different people can own different parts:

| Object | Who usually owns it | What it says |
| --- | --- | --- |
| **GatewayClass** | the cluster’s administrators | which controller carries the traffic, here Traefik |
| **Gateway** | the team that runs the shared entry point | which ports and protocols to listen on, and which routes may attach |
| **HTTPRoute** | an application team | which hostnames and paths go to which Service |

## Two links to get right

A request passes through two links on its way to Dispatch:

- An HTTPRoute **attaches** to a Gateway through `parentRefs`. That Gateway is the route’s **parent**.
- It sends traffic to a Service through `backendRefs`. That Service is its **backend**.

Either link can be broken on its own.
Here are the important parts of this lab’s two objects, as they should be:

```yaml
kind: Gateway
metadata:
  name: dispatch-gateway
spec:
  gatewayClassName: traefik
  listeners:
  - name: web
    protocol: HTTP
    port: 8080
    allowedRoutes:
      namespaces:
        from: Same
---
kind: HTTPRoute
metadata:
  name: dispatch
spec:
  parentRefs:
  - name: dispatch-gateway
  hostnames:
  - gateway.dispatch.test
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /
    backendRefs:
    - name: dispatch
      port: 8080
```

- `listeners` are the doors the Gateway opens: here, one for HTTP on port 8080.
- `from: Same` lets only routes in the Gateway’s own namespace attach.
- `hostnames` and `matches` choose the requests this route handles: `gateway.dispatch.test`, with any path.
- The `port` under `backendRefs` is the **Service’s** `port`, not a node port or the container’s port.

A route that uses a Service in another namespace also needs a **ReferenceGrant** there to allow it.
This lab keeps everything in `dispatch`, so it does not need one.

## Conditions tell you which link is broken

Gateways and HTTPRoutes report **conditions**: short statements about their state, each `True` or `False` with a reason.

- **Accepted**: on a Gateway, its configuration is valid. On a route, the Gateway let it attach.
- **ResolvedRefs**: everything it refers to, such as the backend Service and its port, exists and is allowed.
- **Programmed**: on a Gateway, the settings have reached the proxy that carries traffic.

```sh
kubectl get gatewayclass,gateway,httproute
kubectl describe gateway dispatch-gateway
kubectl describe httproute dispatch
```

In `describe httproute`, look under **Status**, then **Parents**, for the conditions and their messages.
If the route names a Gateway that does not exist, there is no Status section at all.
No controller has picked the route up, so nothing reports on it.
A missing status is itself the clue to check `parentRefs`.

```figure
gateway-api
```

Fixing the parent can reveal a second problem, because only an attached route has its backend checked.
For a wrong port, `ResolvedRefs` is `False` with a message such as `service port 9090 not found`.
Read the conditions again after each change.

A condition can also be out of date for a moment after you apply a change.
Each edit raises the object’s `Generation`, and a condition’s `Observed Generation` says which edit it describes.
When the two numbers match, the condition is current.

## Test with real requests

Apply your changes with `sh run.sh`.
The Gateway’s listener is connected to `$BRAINER_PORT` on your computer.

A browser puts the site’s name in every request, in a header called `Host`.
The route uses that header to match hostnames, so you can set it yourself with `-H`:

```sh
curl --fail -H 'Host: gateway.dispatch.test' "http://127.0.0.1:$BRAINER_PORT/healthz"
curl -i -H 'Host: unmatched.dispatch.test' "http://127.0.0.1:$BRAINER_PORT/healthz"
```

The first should reach Dispatch and print its reply.
In the second, `-i` also prints the status line, which should be `404 Not Found`.
That shows the route matches its own hostname instead of sending everything to Dispatch.

Do not fix a broken link by allowing every namespace or adding a wildcard hostname such as `*.dispatch.test`.
That hides the mistake, and opens the route to requests it should not serve.

## If something goes wrong

- **The first request also returns 404**: no route matched. Either the route is not attached, or the `Host` header is not exactly `gateway.dispatch.test`. Look for Parents in `kubectl describe httproute dispatch`.
- **The first request returns 500**: the route is attached, but its backend is wrong. Read the message on the `ResolvedRefs` condition.
- **The second request reaches Dispatch**: the route matches too much. Its `hostnames` list must contain only `gateway.dispatch.test`.
- **`Accepted` is `False`**: the Gateway refused the route. Check that you did not change the Gateway’s listener or the route’s namespace.
