## Where Secrets really live

A Kubernetes Secret looks protected: `kubectl get secret` shows its values only as base64, and RBAC controls who may read it.
But base64 is an encoding, not encryption, and the API server stores every object, Secrets included, in **etcd**, the cluster's database on the control-plane node.
By default it stores Secrets there as plain data.
Anyone who can read etcd's files or a copy of its backups can read every password in the cluster.

**Encryption at rest** makes the API server encrypt Secrets before writing them to etcd, and decrypt them when they are read back.
Applications and `kubectl` see no difference.
For Secrets, etcd and its backups then hold only **ciphertext**, data that is unreadable without the key.

```figure
encryption-at-rest
```

## Seeing what etcd holds

You can read the raw stored value with `etcdctl`, the etcd client, which runs inside the etcd container on the control plane.
This prints only the first characters of the stored value, so no password appears on screen:

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE" sudo sh -c 'crictl exec $(crictl ps --name "^etcd$" -q) etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key get /registry/secrets/dispatch/dispatch-database --print-value-only | head -c 24 | od -c | head -2'
```

The command is long, but each part has one job:

- `crictl ps --name "^etcd$" -q` finds the etcd container's ID, and `crictl exec` runs `etcdctl` inside it.
- `--cacert`, `--cert`, and `--key` name the certificate files `etcdctl` uses to prove who it is to etcd.
- `get /registry/secrets/dispatch/dispatch-database` names the stored object: a Secret, its namespace, and its name.
- `head -c 24` keeps the first 24 bytes, and `od -c` prints them one character at a time. A `\0` is a zero byte.

An unencrypted Secret starts with `k8s` followed by a zero byte, the start of Kubernetes' plain storage format.
An encrypted one starts with `k8s:enc:aescbc:v1:key1:`, naming the provider and key that encrypted it, followed by unreadable bytes.

## The encryption configuration

The API server reads an **EncryptionConfiguration** file, passed with `--encryption-provider-config`:

```yaml
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
- resources:
  - secrets
  providers:
  - aescbc:
      keys:
      - name: key1
        secret: BASE64_OF_32_RANDOM_BYTES
  - identity: {}
```

- `resources` says which kinds of objects to encrypt; here, Secrets.
- `providers` is an ordered list. The **first** provider encrypts every new write. When reading, the API server tries each provider until one succeeds.
- `aescbc` encrypts with AES, a standard cipher, using the key given. `keys` may list several: the first encrypts, and any of them can decrypt.
- `identity` means "no encryption". Listed last, it lets the API server still read Secrets written before encryption was turned on. Listed first, it would turn encryption off.

Other providers exist.
The Kubernetes documentation rates `secretbox` as stronger than `aescbc`, which it calls weak against one kind of attack.
Production clusters often use `kms`, which keeps the key in a separate **key management service** instead of a file on the node.
This lab uses `aescbc` because it needs only one key in one file; the other steps are the same for every provider.

## Creating the file without showing the key

The file holds the key itself, so keep it readable only by root, and never let the key appear on your screen or in your workspace.
Open a shell on the control-plane node with `limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"`, and create a private folder:

```sh
sudo mkdir -p -m 700 /etc/kubernetes/enc
sudo nano /etc/kubernetes/enc/encryption-config.yaml
```

Type the configuration above, leaving the word `BASE64_OF_32_RANDOM_BYTES` in place, and save it.
Then make a key and swap it in, in one step:

```sh
sudo sh -c 'sed -i "s|BASE64_OF_32_RANDOM_BYTES|$(head -c 32 /dev/urandom | base64)|" /etc/kubernetes/enc/encryption-config.yaml'
sudo chmod 600 /etc/kubernetes/enc/encryption-config.yaml
```

- `/dev/urandom` is a file Linux fills with random bytes. `head -c 32` takes 32 of them, and `base64` writes them as text.
- `sed -i "s|OLD|NEW|"` replaces `OLD` with `NEW` inside the file.
- `mkdir -m 700` and `chmod 600` let only root enter the folder and read the file.

## Wiring it into the API server

This is the same pattern as the authentication configuration in module 26: add the flag, and mount the file into the API server's static Pod.
This time the mount is the whole folder.
Add this to the `command` list:

```yaml
- --encryption-provider-config=/etc/kubernetes/enc/encryption-config.yaml
```

Add these to the existing `volumeMounts` and `volumes` lists:

```yaml
volumeMounts:
- name: enc
  mountPath: /etc/kubernetes/enc
  readOnly: true
volumes:
- name: enc
  hostPath:
    path: /etc/kubernetes/enc
    type: DirectoryOrCreate
```

## Existing Secrets are still plain

Turning encryption on affects only what the API server writes from now on.
Secrets already in etcd stay plain until something writes them again.
Rewrite every Secret, unchanged, so each one passes through the new first provider:

```sh
kubectl get secrets -A -o json | kubectl replace -f -
```

The first command reads every Secret, and `kubectl replace` writes each one back.
The pipe passes them straight across, so nothing appears on screen except one `replaced` line for each Secret.

```figure
reencrypt-secrets
```

## Fix it

1. Read the start of `dispatch-database`'s stored value with the `etcdctl` command above and see that it is plain.
2. On the control plane, create `/etc/kubernetes/enc/encryption-config.yaml` with a new `aescbc` key, followed by `identity`, as shown above.
3. Add the flag and the folder mount to the API server's manifest, and wait for `kubectl get --raw=/readyz` to print `ok`.
4. Rewrite all Secrets, then read the stored value again; it should start with `k8s:enc:aescbc:v1:key1:`.

## If something goes wrong

- **`kubectl` does not answer again within two minutes**: the API server is not starting. On the control plane, run `sudo crictl ps -a --name kube-apiserver`, then `sudo crictl logs` with the newest container's ID, and read the last line.
- **`error reading encryption provider configuration file` and `no such file or directory`**: the container cannot see the file. Check the `enc` volume and its mount, and the path in the flag.
- **`secret is not of the expected length`**: the key is not 32 random bytes in base64. Put `BASE64_OF_32_RANDOM_BYTES` back in its place, and run the `sed` command again. Do this only before you rewrite the Secrets, because a lost key cannot be recovered.
- **New Secrets are still plain**: `identity` is listed first, or the API server has not restarted with the flag.
- **Pods cannot read their Secrets afterwards**: the configuration lost `identity`, so Secrets written before encryption cannot be read. Keep it last until every Secret is rewritten.
