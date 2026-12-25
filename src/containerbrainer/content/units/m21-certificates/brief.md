## Renew the API server’s certificate

1. In the control-plane VM, write down the serial number and the issuer of the API server’s certificate.
2. Renew it with `sudo kubeadm certs renew apiserver`. Confirm that the serial number changed and the issuer did not.
3. Restart the API server by stopping its container. Then ask the server which serial number it sends, as shown in Understand.
4. In your lab terminal, wait until `kubectl get --raw=/readyz` prints `ok`.
5. Choose **Check work**.

Do not turn off certificate verification or replace the CA.
The cluster and its data must stay intact, and a new job must complete.
In your notes, explain why you check the certificate the server sends, and not only the file.
