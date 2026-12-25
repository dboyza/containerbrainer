## Restore Dispatch and keep it running

Dispatch does not answer requests, because its container exits straight after a successful launch message.
Find out why, then fix the cause.

- Your workspace holds the files the image is built from. You may change any of them except `app.py`.
- Keep this lab’s container name, label, and port mapping on `127.0.0.1:$BRAINER_PORT`.
- Rebuild `$BRAINER_IMAGE` from the workspace after your change, and replace the stopped container.
- Leave Dispatch running and answering `/healthz`.

In your notes, record the symptom, the evidence that pointed to the cause, your fix, and how you confirmed it.
Docker can also restart a container automatically whenever it stops.
Explain why that, or a different port, would not fix the cause.
