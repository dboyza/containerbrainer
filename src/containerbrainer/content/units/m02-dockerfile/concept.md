## Put the application inside its image

In module 1, you mounted `app.py` from your computer into a general Python image.
That works for experiments, but anyone else who wanted to run Dispatch would need a copy of your folder too.
In this lesson you’ll build an **application image**: one that already contains Dispatch’s files and knows how to start it.

Dispatch now has two files.
`app.py` is its code, and `VERSION` holds one line, the name of this release: `dispatch-1`.
Dispatch includes that name in its health reply, so you can always tell which release is answering.

Building an image and running a container are two separate steps.
You build once, then run as many containers from that image as you like.

## The Dockerfile

A **Dockerfile** is a plain text file containing the recipe for an image.
Docker follows it from top to bottom.
These are its most common instructions, and today you need all of them except `RUN`:

- `FROM` picks the starting image, here one that already contains Python.
- `WORKDIR` sets the folder that later instructions, and the running program, work in.
- `COPY` copies files from your folder into the image.
- `RUN` runs a command while the image is being built, for example to install something.
- `CMD` records the command a container should run when it starts. Nothing runs during the build.

Remember that an image is a stack of read-only layers.
Each instruction that changes files adds one more layer to the stack.
The next lesson shows how Docker reuses layers to make rebuilds faster.

## Edit the Dockerfile

The workspace already contains a `Dockerfile` with a single comment in it.
Open it in any text editor and save your changes there.
If you are using a terminal editor, `nano Dockerfile` is a simple choice: Control-O then Enter saves, and Control-X exits.
Check what you saved with `cat Dockerfile`.
**Terminal basics**, in the Reference desk, shows another way to write a file if no editor is installed.

## A worked example

Here is a Dockerfile for a different program, a one-off `report.py` script:

```dockerfile
ARG BASE_IMAGE
FROM ${BASE_IMAGE}
WORKDIR /tool
COPY report.py ./
CMD ["python", "report.py"]
```

`ARG BASE_IMAGE` declares a value you supply at build time, and `FROM ${BASE_IMAGE}` uses it.
ContainerBrainer supplies a specific Python image so everyone builds on exactly the same starting point.

In `COPY report.py ./`, the first name is a file in your folder, and `./` means the current `WORKDIR` inside the image.
To copy two files at once, name both of them before the `./`.

`CMD` is written as a list.
Each part of the command goes in its own double quotes, with commas between them.

Your Dispatch Dockerfile will follow the same pattern, but with `/app`, both of Dispatch’s files, and Dispatch’s start command.

Step through the worked example to see what each instruction contributes to the image.

```figure
dockerfile-layers
```

## Build your image

Once your own Dockerfile is saved, build it from the workspace folder:

```sh
docker build --build-arg "BASE_IMAGE=$BRAINER_PYTHON_IMAGE" -t "$BRAINER_IMAGE" .
docker image ls "$BRAINER_IMAGE"
```

`--build-arg` supplies the `BASE_IMAGE` value, and `-t` gives the new image a name, called a **tag**.
Docker may show a warning called `InvalidDefaultArgInFrom`, because `BASE_IMAGE` has no default value.
That is expected here, because you always supply it.
Read the last lines before you run anything.
A failed build ends with a line that starts with `ERROR`.
After a successful one, `docker image ls` shows your new image.

## Which files can a build see?

The final `.` in the build command is the **build context**: the folder whose files Docker is allowed to copy.
`COPY` can only use files inside it.
A `.dockerignore` file in that folder lists files to leave out, such as passwords, caches, or large folders the image does not need.

```figure
build-context
```

## Ports are still chosen at run time

A Dockerfile can include `EXPOSE 8080`.
That only documents which port the application uses; it does not make it reachable from your computer.
You still publish the port with `-p` when you run the container, exactly as in module 1.

## Run a container from your image

Your image now holds the application’s files and the command that starts them.
That makes your `docker run` command shorter than the one in module 1:

- Leave out `-v`, because the files are already in the image.
- Leave out `-w`, because `WORKDIR` already chose the folder.
- Leave out `python app.py`, because `CMD` already recorded it.
- End with `"$BRAINER_IMAGE"`, your own image, instead of the Python image.

You still need `-d`, `--name`, `--label`, and `-p`.
Those describe one container, not the image, so you choose them each time you run one.

Then request `/healthz`, as you did in module 1.
The reply is longer now; look for these three values in it:

```text
{"service": "dispatch", "status": "ok", "release": "dispatch-1", ...
```

## If something goes wrong

Messages from a failed build:

- **`failed to read dockerfile`**: your terminal is in another folder, or the file has a different name. Run `cd "$BRAINER_WORKSPACE"`, then `ls`, and look for a file called exactly `Dockerfile`.
- **`file with no instructions`**: Docker found only comments. Save your changes, then check them with `cat Dockerfile`.
- **`base name (${BASE_IMAGE}) should not be blank`**: the build did not receive a starting image. Check that `ARG BASE_IMAGE` comes before `FROM`, and that your command includes `--build-arg`.
- **`requires 1 argument`**: the final `.` is missing from the build command.
- **`unknown instruction`**: an instruction is misspelled. The message names the line.
- **`not found` after a file name**: `COPY` names a file that is not in your folder. Compare the name with the output of `ls`, including capital letters.

Problems after a successful build:

- **The container is missing from `docker ps`**: it stopped. Read `docker logs "$BRAINER_CONTAINER"`. `can't open file '/app/app.py'` means `app.py` was not copied into `/app`. `[python,: not found` means `CMD` uses single quotes where it needs double quotes.
- **`Empty reply from server`**: Dispatch may still be starting, so wait a moment and try again. If it keeps happening, read the logs. An error naming `/app/VERSION` means that file was not copied.
- **`is already in use by container`**: a container from an earlier try still exists. Remove it with `docker rm -f "$BRAINER_CONTAINER"`, then run your command again.
