## Trying a new release on a little traffic first

A rolling update replaces every Pod with the new version.
Sometimes you want to be more careful: run the new version alongside the old one, send it a small share of real traffic, and watch before going further.
Two common patterns do this with the Deployments and Services you already know.

The new version you are testing is called the **candidate**, and the version users rely on is the **stable** release.

## Canary releases

A **canary** runs a few Pods of the candidate next to the stable Pods.
You use two Deployments, told apart by a label such as `track`:

| Deployment | Runs | Pod labels |
| --- | --- | --- |
| `dispatch` | the stable release | `app=dispatch`, `track=stable` |
| `dispatch-canary` | the candidate | `app=dispatch`, `track=canary` |

Each Deployment’s selector includes its `track`, so each manages only its own Pods.
The main `dispatch` Service selects only `app=dispatch`, so it sends traffic to *both* tracks.
A second Service, `dispatch-preview`, selects `track=canary`, so you can test the candidate directly.

```figure
canary-split
```

With two stable Pods and one canary Pod, about a third of connections reach the canary.
It is only roughly a third.
A Service spreads connections, not individual requests, and a client that keeps its connection open keeps reaching the same Pod.
For exact percentages, you need a routing layer that supports them, such as the `weight` setting on an HTTPRoute’s `backendRefs`.

## Start the canary

Prepare has already built the candidate image, whose release is `dispatch-release-2`.
But `dispatch-canary` asks for zero replicas, and `dispatch-preview` selects the stable track instead of the canary.

```sh
kubectl get deployments
kubectl get pods -l app=dispatch -L track
kubectl get endpointslices -l kubernetes.io/service-name=dispatch
kubectl get endpointslices -l kubernetes.io/service-name=dispatch-preview
```

`-L track` adds a column showing each Pod’s `track` label.
Before your fix, both Services list the same two stable Pods.

After editing `canary.yaml` and `preview.yaml`, apply everything and wait for the canary to warm up:

```sh
sh run.sh
kubectl rollout status deployment/dispatch-canary --timeout=120s
```

`run.sh` also builds the candidate image again, so it takes a little longer than usual.

Run the `get` commands again.
The main Service should now list three addresses, and the preview Service only the canary’s.

## Ask each Service who answers

```sh
kubectl exec deployment/dispatch -c api -- python -c 'import urllib.request; print(urllib.request.urlopen("http://dispatch-preview:8080/healthz").read().decode())'
```

The `release` in the reply should be `dispatch-release-2`.
The main Service should reach both releases.
This command sends it thirty requests and counts the releases that answer:

```sh
kubectl exec deployment/dispatch -c api -- python -c 'import json, urllib.request as r; from collections import Counter; print(Counter(json.loads(r.urlopen("http://dispatch:8080/healthz").read())["release"] for n in range(30)))'
```

Run it more than once.
Release 1 should answer about twice as often as release 2, but the counts change each time.

## Decide whether to promote

Before you start a canary, decide what would make you stop: errors, slow responses, wrong data, or alerts.

- To **promote** the candidate, move the stable Deployment to the new image, wait for its rollout, then scale the canary to zero.
- To **abort**, scale the canary to zero. The stable Pods never stopped serving.

## Blue-green releases

**Blue-green** is the other pattern.
It keeps two complete copies: blue, the current version, and green, the new one.
The Service’s selector points at one of them.
After testing green, you change the selector, and all new traffic moves at once.
Switching back is just as quick, but you need room for two full copies.

```figure
blue-green
```

## If something goes wrong

- **The preview request ends with `Connection refused`**: the preview Service has no ready Pod. Check that the canary shows `1/1`, and wait if it is still warming up.
- **The preview Service’s ENDPOINTS shows `<unset>`**: its selector matches no Pod. Compare it with the labels in `kubectl get pods --show-labels`, and check that `canary.yaml` asks for one replica.
- **The preview reports `dispatch-release-1`**: its selector still includes `track: stable`.
- **Build warnings that mention `InvalidDefaultArgInFrom`**: these are expected, as in module 2.
