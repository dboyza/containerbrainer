## Build, check, and run in separate stages

The supplied `app.py` and `VERSION` are ready to use.
Edit the existing Dockerfile rather than changing the application.

1. Keep the `BASE_IMAGE` argument and use it in both stages.
2. In a named first stage, copy `app.py` and `VERSION` into `/source` and run `python -m py_compile app.py`.
3. Begin a fresh final stage, copy only those two application files into `/app`, and make a non-root user their owner.
4. Set that user and keep `python app.py` as the container’s main command.
5. Build and run the assigned image with the usual lab label and local port mapping.
6. Confirm that the user ID is not 0, that `/source` does not exist, and that `/healthz` reports `dispatch-1`.

Check work tests the running user, the packaged files, and the response.
It cannot see how you built the image, so explain in your notes why each stage exists.
