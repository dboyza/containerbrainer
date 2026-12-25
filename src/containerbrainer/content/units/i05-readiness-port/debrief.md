## Compare your diagnosis

The startup probe passed, so Dispatch had started.
The readiness probe named its port instead of giving a number.
Kubernetes looks a name up in the container’s own `ports` list, and that name now belonged to a port where nothing listened.
Every readiness check got “connection refused”, so the Pods were never added to the Service.
Pointing readiness back at the real listener on 8080 fixed it while keeping the `/readyz` check of the database and queue in place.

Check your understanding:
Which observation ruled out slow startup, and which ruled out a database problem?
Why were the Pods not restarted, even though readiness kept failing?
