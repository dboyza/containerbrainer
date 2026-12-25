## A broken client, a healthy cluster

The control plane was fine all along; the operator client was aimed at the wrong place.
Reading the error first pointed you at the client rather than the cluster.

Check your understanding:
Which message would you expect for each of these: a wrong port, an untrusted certificate, a rejected token, and a missing permission?
Why must a kubeconfig that contains a private key have mode `600`?
