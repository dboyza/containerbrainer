## Compare your diagnosis

`launch.sh` started Dispatch in the background with `&`, printed its message, and finished.
The shell running the script was the container’s main process, so when it finished, Docker stopped the container and took Dispatch with it.
The fix is to run the server in the foreground, without the `&`.
The best form is `exec python app.py`: `exec` replaces the shell with the server, so Dispatch becomes the main process.
It then receives Docker’s stop signal directly, and the container lives as long as Dispatch runs.

Restarting the container automatically would only repeat the same short launch, and changing ports would not affect it at all.

Check your understanding:
Which piece of evidence first pointed you at the script rather than the network?
What could a team watch for so they notice this kind of failure before users do?
