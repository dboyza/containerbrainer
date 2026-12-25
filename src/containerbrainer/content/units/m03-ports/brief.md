## Fix the port mapping

The prepared container runs a working Dispatch image, but your assigned port leads to the wrong port inside the container.

1. Look at the container’s status, its recent logs, and its port mapping.
2. Write down which side of the mapping disagrees with the port Dispatch listens on.
3. Replace only `$BRAINER_CONTAINER` with a mapping from `127.0.0.1:$BRAINER_PORT` to port 8080 inside it.
4. Keep the lab label and the supplied image, `$BRAINER_IMAGE`, and do not mount the workspace.
5. Check that `/healthz` returns `dispatch-1`, then check your work.

In your notes, explain why changing only the port on your computer would not fix the original mismatch.
Check work tests the repaired mapping; your explanation is for you to review.
