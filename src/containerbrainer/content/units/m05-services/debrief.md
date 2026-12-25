## What just happened?

Your Compose file describes the same containers, network, and storage that you used to create by hand.
Anyone with the file can now start all of Dispatch with one command.
Your finished job passed through every part: the API accepted it, PostgreSQL stored it, and the worker completed it.

Check your understanding:
Why does the worker need the same `environment` settings as the API, but no `ports`?
Which command would stop Dispatch for the night, and which one would delete its jobs?

In this lab the worker had to keep retrying until the database was ready.
The next lesson makes Compose wait for the database and queue instead.
