## Repair the API’s dependency address

The network and the alias `dependency` already work.
The API has `UPSTREAM_URL=http://127.0.0.1:8081/healthz`, which points into the API’s own container.

1. Inspect that setting and test the dependency name and correct URL from inside the API container.
2. Replace only the API, setting `UPSTREAM_URL` to `http://dependency:8080/healthz`.
3. Keep its name, lab label, network, image, and port mapping.
4. Request `/dependency` and confirm that the reply describes the dependency, then check your work.

Leave the dependency container running, and do not publish its port.
In your notes, explain what you would miss if you tested only with `curl` on your computer.
