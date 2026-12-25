## Separate starting from being ready

The API and worker now start only after the database and queue pass a real test.
Your finished job shows that the whole application works once they do.

Predict what `/healthz` and `/readyz` would each report if PostgreSQL stopped five minutes after startup.
Which part of that problem can `depends_on` handle, and which part must the application handle?
