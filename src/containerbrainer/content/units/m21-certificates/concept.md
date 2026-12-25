## Renewing the API server’s certificate

Most certificates that kubeadm creates expire after one year.
When one expires, clients stop trusting the component that uses it, and the cluster breaks.
Renewing certificates in time is routine maintenance, and a CKA topic.

This lesson renews the API server’s **serving certificate**, which proves to clients that they have reached the real API server.
It has a few parts worth knowing:

- its **serial number**, which is different for every certificate, even two with the same name;
- its **issuer**, the cluster’s **CA**, which signed it;
- its **subject alternative names (SANs)**, the names and addresses it is valid for;
- its **private key**, a separate file that never leaves the control-plane node.

Renewing creates a new certificate with a new serial number, signed by the same CA, for the same names.
Clients trust the CA, so they accept the new certificate without any change.
Replacing the CA itself is a much bigger job, because every client must learn to trust the new one.

In this lab the certificate is still valid.
You renew it early, as you would on a maintenance schedule.

## Look at the current certificate

```sh
limactl shell --workdir=/tmp "$BRAINER_CONTROL_PLANE"
sudo kubeadm certs check-expiration
sudo openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -serial -dates -issuer -ext subjectAltName
```

`check-expiration` lists the certificates that kubeadm manages and when each one expires.
You met `openssl x509` in module 19; here it prints the serial number, the validity dates, the issuer, and the names.
Write down the serial number.
Never copy private keys or administrator kubeconfigs into your notes.

## Renew it

Still inside the control-plane VM:

```sh
sudo kubeadm certs renew apiserver
sudo openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -serial -issuer
```

The serial number should have changed, and the issuer should be the same.
`sudo kubeadm certs renew all` would renew every certificate in the list at once.

## Is the running server using it?

A new file on disk is not proof that a running program uses it.
Many programs read their certificate once, when they start, and keep it in memory.
So always ask the server itself:

```sh
echo | openssl s_client -connect 127.0.0.1:6443 2>/dev/null | openssl x509 -noout -serial
```

`openssl s_client` connects to the API server’s port and shows the certificate it receives.
`echo |` ends the connection straight away, `2>/dev/null` hides the messages, and the second `openssl` prints the serial number.
Compare it with the serial number of the file.

In this lab the two should already match.
This version of the API server watches the file, and starts using a new serving certificate within moments.
The figure compares it with a program that reads its certificate only once:

```figure
cert-renewal
```

Not every component reloads every certificate by itself.
That is why kubeadm’s guide says to restart the control-plane Pods after a renewal, and why you do it here too.

## Restart the API server

The API server is a static Pod, so the kubelet starts a new container whenever the old one stops.
Find the container, and put its ID in place of `CONTAINER_ID`:

```sh
sudo crictl ps --name kube-apiserver
sudo crictl stop CONTAINER_ID
sudo crictl ps --name kube-apiserver
exit
```

After a few seconds, the list shows a new ID, and `ATTEMPT` has gone up by one.
Deleting the API server’s Pod with `kubectl` would not help.
As you saw in module 19, that Pod is only a mirror of the real one.

From your lab terminal, wait until this prints `ok`:

```sh
kubectl get --raw=/readyz
```

`kubectl` checks the server’s certificate on every connection, so `ok` also shows that the new one is trusted.
**Check work** then compares the certificate that the API server sends with the renewed file.

This lab renews only one certificate.
The kubelet has its own, and so does each kubeconfig file.
Check which certificate is expiring before you choose what to renew.

## If something goes wrong

- **`couldn't load the private key file`, with `permission denied`**: you left out `sudo`. Only root can read the CA’s private key.
- **`Unable to connect to the server: EOF`, or an `InternalError`, just after the restart**: the API server is still starting. Wait a few seconds and try again.
- **The container ID has not changed after `crictl stop`**: `crictl` prints back whatever ID you give it, even a wrong one. Copy the ID from `crictl ps` again.
- **The serial number is still the old one**: check that you ran `kubeadm certs renew apiserver`, then compare the file with what the server sends.
