## Finding problems before they are deployed

Most security mistakes in Kubernetes are written down long before they run:

- `privileged: true`, copied from a forum answer, which gives a container nearly all of the node's power;
- a `hostPath` volume, added "just in case", which shows a container the node's own files;
- a container with no resource limits.

**Static analysis** reads manifests without running them and reports risky settings, so a reviewer, or a pipeline, can catch them before they reach a cluster.

This lesson uses two widely used analyzers, both installed in your lab terminal:

- **KubeLinter** checks manifests against a list of rules and reports each problem with a remediation. It exits with an error when it finds any, which makes it easy to use as a pipeline gate.
- **kubesec** gives each workload a **risk score**.
  Good settings earn points, and critical problems such as privileged containers cost a large penalty.
  It also gives advice on what would raise the score.

```figure
static-analysis
```

## Analyze what you deploy

Your workspace manifests contain placeholders such as `${BRAINER_IMAGE}`, which `render.py` fills in when you deploy.
Analyze the rendered result, because that is what the cluster receives; both tools read a manifest from standard input when given `-`:

```sh
python render.py resizer.yaml | kube-linter lint -
python render.py resizer.yaml | kubesec scan -
```

Run against the raw file, KubeLinter would complain that `${BRAINER_IMAGE}` is not a valid image name, a finding about the template rather than the workload.

## Reading the findings

KubeLinter prints one finding per problem.
Each names the object, the container, the check, and a remediation, for example `container "resizer" is privileged (check: privileged-container, ...)`.
The last line gives the count: `Error: found 7 lint errors` at the start, and `No lint errors found!` when you finish.

kubesec prints a JSON report for each object in the file.
It scores only workloads, so skip the Namespace, which it calls "not supported", and find the one for `Deployment/resizer.media`.
There, `score` is the total, which starts at `-30`.
`critical` lists what caused large penalties, and `advise` lists improvements with their points.

```figure
risk-score
```

The resizer's findings fall into a few groups:

- **Privilege**: remove `privileged: true`, set `allowPrivilegeEscalation: false`, and drop all Linux capabilities. The resizer needs none of these powers.
- **Host access**: the `hostPath` volume mounts the node's whole filesystem. Remove both the volume and its `volumeMounts` entry.
- **Identity**: run as a non-root user with `runAsNonRoot: true` and `runAsUser: 10001`, which this image supports.
- **Immutability**: set `readOnlyRootFilesystem: true`. The existing `emptyDir` at `/work` stays writable for the thumbnails.
- **Resources**: requests and limits for CPU and memory, so one container cannot starve the node.
- **API access**: a dedicated ServiceAccount with `automountServiceAccountToken: false`, because the resizer never calls the API.

## Tools are input, not truth

Analyzers lag behind Kubernetes and hold one set of opinions.
For example, this version of kubesec still advises `SeccompAny`, its name for "add a seccomp profile", even when the Pod sets `type: RuntimeDefault`.
It looks for an older way of writing that setting.
Read each finding, fix the real problems, and know which remaining advice you are choosing to ignore and why.

## Fix it

1. Run both tools on the rendered `resizer.yaml` and read every finding.
2. Rewrite `resizer.yaml` until KubeLinter reports no errors and kubesec scores the Deployment at least 10 with no critical findings.
3. Deploy it with `sh run.sh`, and confirm the resizer keeps making thumbnails: `kubectl logs -n media deploy/resizer`.

## If something goes wrong

- **KubeLinter reports `non-existent-service-account`**: a `serviceAccountName` refers to an account that is not in the same file. Add the ServiceAccount to `resizer.yaml`.
- **The new Pod's log shows `Read-only file system: '/work'`**: the writable volume at `/work` is missing. Keep the `emptyDir` volume and its `volumeMounts` entry when you remove the `hostPath` ones.
- **kubesec still scores below 10**: read the `advise` list for the Deployment; each entry names a setting and the points it is worth.
