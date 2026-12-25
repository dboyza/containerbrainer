## Compare your diagnosis

The last argument of `docker build` is the build context, the folder whose files Docker may copy.
`release.sh` named `staged-context`, an old folder left over from a previous packaging step.
The `VERSION` you edited was in the workspace folder, which that build never looked at.
The cache was doing its job correctly: the files it was given had not changed.
Building from the workspace folder, `.`, fixes the cause.
The `--no-cache` option, which tells Docker to ignore its cache, would only rebuild the same old files more slowly.

Check your understanding:
Which observation showed you the build was reading a different folder?
How could a team catch this before release, for example by checking the release reported by a freshly built image?
