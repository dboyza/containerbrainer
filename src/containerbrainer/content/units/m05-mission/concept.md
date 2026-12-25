## Bring the application up as a complete project

You have practiced each part separately: describing services, waiting for dependencies, and running multiple workers.
Now build a Compose file that combines them without a prepared working stack.
The supplied Python application and Dockerfile are complete.

Think through the path of a job before you write anything.
The API accepts it, PostgreSQL stores it, Redis announces it, and a worker saves the result.
Only the API needs a port on your computer.

Use the tests you have learned at each point in that path.
A list of running containers is a good start, but a finished job is what the user needs.
