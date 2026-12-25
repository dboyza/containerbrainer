## Knowing what you run

An image name such as `dispatch:1.0` says nothing about who built it.
Tags can be moved to different content, registries can be compromised, and a laptop build can end up in production.
Two practices close those gaps:

- **Signing**: whoever produces a release signs its digest, the checksum that identifies exactly that content.
  They sign with a **private key**, which only they hold.
  Anyone with the matching **public key** can later check that the image is unchanged and was signed by that private key.
- **Admission rules**: the cluster only accepts images from approved registries, referenced by digest, so nothing else can be deployed by accident or on purpose.

```figure
image-signing
```

## Signing with cosign

**cosign**, from the Sigstore project, signs and verifies container images.
It stores each signature in the same registry, beside the image it signs.
This lab uses a key pair you create, which works entirely offline:

```sh
export COSIGN_PASSWORD=choose-a-password
cosign generate-key-pair
```

Choose your own password in place of `choose-a-password`.
`export` makes it available to every `cosign` command in this terminal, so cosign does not have to ask for it.

`generate-key-pair` writes `cosign.key`, the private key, encrypted with the password, and `cosign.pub`, the public key you can share.
Keep the private key secret; in a real team it would live in a key management service.

The release is already in this lab's registry, whose address is in `registry.txt`, as `dispatch:1.0`.
Find the digest the tag points to right now:

```sh
curl -sI -H 'Accept: application/vnd.oci.image.manifest.v1+json' -H 'Accept: application/vnd.docker.distribution.manifest.v2+json' "http://$(cat registry.txt)/v2/dispatch/manifests/1.0" | grep -i docker-content-digest
```

- `curl -I` asks only for the reply's headers, the lines of information that come before its content. `-s` hides the progress display.
- Each `-H 'Accept: ...'` part names an image format we can read. Without them, this registry answers `404 Not Found`.
- `$(cat registry.txt)` puts the registry's address into the URL.

The answer is one line that ends in `sha256:` and 64 characters.
Sign and verify that digest:

```sh
cosign sign --key cosign.key --use-signing-config=false --tlog-upload=false --yes "$(cat registry.txt)/dispatch@sha256:DIGEST"
cosign verify --key cosign.pub --insecure-ignore-tlog=true "$(cat registry.txt)/dispatch@sha256:DIGEST"
```

Replace `DIGEST` with the 64 characters after `sha256:`.
`--key` names the key file, and `--yes` answers cosign's confirmation question.
Normally cosign also records each signature in a public **transparency log**, Rekor, so anyone can see what was signed and when.
That needs the internet, so the other flags skip it; on a real project you would keep it.

Because of those flags, `sign` prints a note about a deprecated flag, and `verify` warns that skipping the log is insecure.
Both are expected here.
A good result from `verify` includes this line:

```text
  - The signatures were verified against the specified public key
```

## Deploy by digest

A Deployment that names `dispatch:1.0` gets whatever the tag points to when a node pulls it.
A Deployment that names `registry/dispatch@sha256:...` gets exactly the content you verified, every time.

## Admitting only release images

A ValidatingAdmissionPolicy, which you met in module 17, can check every image in a request:

```yaml
variables:
- name: containers
  expression: "object.kind == 'Pod' ? object.spec.containers : object.spec.template.spec.containers"
validations:
- expression: "variables.containers.all(c, c.image.startsWith('REGISTRY/') && c.image.contains('@sha256:'))"
  message: Production images must come from the release registry, pinned by digest.
```

- `variables` names an expression so a rule can reuse it.
- `CONDITION ? A : B` means "A if the condition is true, otherwise B". A Pod lists its containers directly, while a Deployment lists them inside its Pod template.
- The rule then requires every image to start with your registry's address and to contain a digest.

Replace `REGISTRY` with the address in `registry.txt`.
In `matchConstraints`, list `deployments` in the `apps` API group and `pods` in the core group, `""`, for `CREATE` and `UPDATE`.
Then write a binding with `Deny` for the `production` namespace only, as you did in module 17.

```figure
release-admission
```

This policy checks ordinary containers only; a real one would cover `initContainers` and `ephemeralContainers` too.
It enforces where images come from and that they are pinned, but it cannot check signatures itself.
Production clusters add an admission controller that verifies signatures, such as Sigstore's policy-controller or Kyverno, which needs access to keys and, usually, the transparency log.
Here, verification happens in your release step, before you deploy.

## Fix it

1. Generate a key pair, then sign and verify the release by its digest.
2. Write `release-policy.yaml` with the policy and binding for `production`, and apply it.
3. Change the image in `production.yaml` to the release by digest, and apply with `sh run.sh`.
4. Test the policy with `kubectl create deployment test -n production --image=busybox --dry-run=server`, which should be refused.

## If something goes wrong

- **`decryption failed`**: `COSIGN_PASSWORD` is not the password you used when you made the key pair. Export the right one, or make a new pair and sign again.
- **`could not parse reference`**: the image name is malformed. `sha256:` must appear exactly once, followed by all 64 characters.
- **`no signatures found`**: this digest has not been signed yet. Check that you signed the same digest you are verifying.
- **`accepted signatures do not match threshold`**: the signature was made with another key. This happens if you generated the key pair again; sign again with the new key.
- **`Production images must come from the release registry, pinned by digest.`**: your policy refused the image. In `production.yaml`, use the address from `registry.txt`, `/dispatch@sha256:`, and the digest. If that is right, check that you replaced `REGISTRY` in the policy.
- **The new Pod shows `InvalidImageName` or `ImagePullBackOff`**: the digest is incomplete, or the registry has no such image. Copy the digest again.
