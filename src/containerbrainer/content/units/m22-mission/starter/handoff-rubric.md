# Check your infrastructure handoff

- Did you separate each symptom from the cause you proved?
- Did you record what you saw for packet forwarding, the Pod's DNS policy, and where the database was placed?
- Did you explain why Ready nodes did not prove that packets were delivered?
- Did you name the original claim and its CSI volume, and say how you checked that the original database row is still there?
- Did you say which test with a new Service showed that kube-proxy is working now?
- Did you say why storage on a single worker does not protect against losing that worker?
