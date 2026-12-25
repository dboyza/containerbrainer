## Build the connection between the services

The API’s `/healthz` works, but `/dependency` reports that it cannot reach the other service.
The application files and both containers are already supplied.

1. Create `$BRAINER_NETWORK` with this lab’s `io.brainer.lab` label.
2. Attach the API and `$BRAINER_CONTAINER-dependency` to it.
3. Give the dependency the network alias `dependency`.
4. Test name lookup from the API container, then request the API’s `/dependency` route.
5. Leave both containers connected and running for Check work.

Do not publish a port for the dependency.
In your notes, explain what a successful name lookup proves, and what the request to `/dependency` proves in addition.
