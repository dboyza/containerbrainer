# Terminal basics

A **terminal** is a window where you type commands instead of clicking.
The program that reads what you type and runs it is called the **shell**.

When the shell is ready, it prints a short piece of text called the **prompt** and waits.
Type your command after the prompt, then press Enter.
The command’s output appears below it, and then a new prompt.

You start other programs from the shell.
This course uses two of them all the time: `docker`, which controls containers, and later `kubectl`, which controls Kubernetes.

```figure
shell-role
```

When you prepare a lab, ContainerBrainer opens a terminal beside the lesson.
Its prompt shows the lab’s name and the folder you are in, and ends with `❯`.
The `❯` is green after a command that worked, and red after one that reported a problem.
If you open the lab in your own terminal application, the prompt ends with `%` or `$` instead.

The figures in this course draw the prompt as `$`.
Do not type the `$` or the `❯`; type only what follows it.

Two keys save a lot of typing:

- The Up arrow brings back an earlier command, so you can change it and run it again.
- Tab completes a file name once you have typed its first letters.

## Where am I?

```sh
pwd
ls -la
```

**Directory** is another word for folder.
`pwd` prints the folder you are in, called the **working directory**.
`ls` lists the files there; `-la` adds hidden files, whose names start with a dot, and details such as sizes and permissions.

A **path** is a file’s location.
`app.py` on its own means “the file called app.py in the current folder”; this is a **relative path**.
A path starting with `/`, such as `/tmp/example`, is an **absolute path**: it means the same place wherever you are.
`cd notes` moves into a folder called `notes`, and `cd ..` moves up one level.
A new lab terminal starts in the lab’s own folder, called its **workspace**.
If you get lost, `cd "$BRAINER_WORKSPACE"` takes you back there.

Your home folder, which holds your own files, is under `/Users` on macOS and `/home` on Linux.

```figure
relative-absolute-paths
```

## Reading and writing files

`cat notes.txt` prints the contents of the file `notes.txt`.

To change a file, open it in any text editor, save it, then check it with `cat`.
If you prefer to stay in the terminal, `nano notes.txt` opens a simple editor: Control-O then Enter saves, and Control-X exits.

You can also write a short file directly from the shell:

```sh
cat > practice.txt <<'EOF'
This is the first line.
This is the second line.
EOF
cat practice.txt
```

`cat > practice.txt` writes to the file instead of the screen.
`<<'EOF'` means “read the lines I type next, until a line that says only `EOF`”.
The prompt changes to `heredoc>` in Zsh or `>` in Bash while you type those lines.
The closing `EOF` must be on its own line with nothing before it.
Be careful: `>` replaces a file that already exists, so check the name first.

A few more commands work with files:

| Command | What it does |
| --- | --- |
| `mkdir notes` | makes a folder called `notes` |
| `cp a.txt b.txt` | copies `a.txt` to `b.txt`, replacing any file already called `b.txt` |
| `mv a.txt b.txt` | renames `a.txt` to `b.txt`, also replacing any existing `b.txt` |
| `rm a.txt` | deletes `a.txt` at once; there is no trash folder to recover it from |

## Variables

The shell can store named values called **variables**.
Values the shell passes on to every program it starts are called **environment variables**.
Writing `$NAME` inserts a variable’s value into a command:

```sh
echo "$BRAINER_WORKSPACE"
```

`echo` prints whatever you give it, so this shows the path of the lab’s workspace.

ContainerBrainer sets variables such as `$BRAINER_CONTAINER` and `$BRAINER_PORT` in its lab terminals.
Type them exactly as shown in the lessons; the shell fills in the real values for you.

Put variables inside double quotes, as in `"$BRAINER_PORT"`.
Double quotes keep the value together as one piece even if it contains spaces.
Single quotes, as in `'$HOME'`, stop the shell replacing anything, so the text is used exactly as typed.

## The parts of a command

In `kubectl get pods -n dispatch`:

- `kubectl` is the program.
- `get` and `pods` are **arguments**: words passed to the program.
- `-n dispatch` is an **option**, a setting that starts with a dash. Here it means “in the dispatch namespace”, a named area inside Kubernetes, not a folder on your computer.

Some commands contain a **placeholder**, a word that stands for a value only you know.
Lessons write placeholders in capitals, such as `POD_NAME`, or in angle brackets, such as `<container name>`.
Replace the whole placeholder, including any angle brackets.
The shell treats `<` and `>` specially, so never type them literally.

```figure
command-anatomy
```

A long command can be split over several lines by ending each line with a backslash, `\`.
Press Enter after each backslash and keep typing; the command runs after the last line.
The backslash must be the very last character on its line, with no space after it.
While the shell waits for more, its prompt changes to `>`.

If you see that prompt when you did not expect it, the shell thinks the command is unfinished.
Bash always shows `>`, while Zsh also names what is still open, such as `quote>`, `dquote>`, or `pipe>`.
The usual causes are a missing closing quote, an apostrophe in ordinary text, or an extra backslash.
Press Control-C to cancel, then type the command again.

## Output, errors, and chaining commands

Programs print normal output and error messages on two separate channels, called **standard output** and **standard error**.

- `command > file` saves the output to a file, replacing it.
- `command >> file` adds the output to the end of a file.
- `command 2>&1` sends error messages to the same place as normal output.
- `first | second` passes the output of the first command into the second. This is called a **pipe**.

```sh
printf 'worker\napi\n' | sort
```

This prints two lines, and `sort` puts them in alphabetical order, so `api` comes first.

Every command finishes with an **exit status**, a number the shell keeps.
Zero means success; anything else means the program reported a problem.
`echo $?` shows the status of the command you just ran.
`first && second` runs the second command only if the first succeeded.

```figure
shell-streams
```

A command reporting success does not always mean the result is what you wanted.
Check the file, container, or response you care about.

## Stopping a command

Control-C stops the command that is running now.
It does not undo anything the command already created, so check the lab’s state before trying again.
Some commands show long output one screen at a time and end with `:` or `(END)`; press `q` to leave them.

## When a command fails

Read the first error message before changing anything.
These are the most common ones:

- **`command not found`**: the shell knows no program with that name. Check the spelling, and check you are in the lab terminal, which has the lab’s tools.
- **`No such file or directory`**: the path does not lead to a file. Run `pwd` and `ls` to see where you are and what is there.
- **`parse error near`** in Zsh or **`syntax error near unexpected token`** in Bash: the shell could not read the line. Look for a placeholder you have not replaced, or a missing quote.
- **`Permission denied`**: the file exists, but your user may not use it that way. The Linux essentials primer explains permissions.

## Which computer am I on?

Some later labs use Linux **virtual machines** (VMs), complete computers simulated inside yours.
A command such as `limactl shell --workdir=/tmp "$BRAINER_WORKER"` takes you inside one of them, and everything you type runs there until you type `exit`.
`sudo` runs a single command with administrator rights.
Inside a lab machine that affects only the lab machine; on your own computer it affects your computer, so use it only where a lesson asks.

The lab terminal runs with your normal user permissions.
Its variables point commands at the lab’s resources, but nothing stops a command from changing other files on your computer.

## Check your understanding

`kubectl get pods -n dispatch` and `ls dispatch` both mention “dispatch”. What is each one looking at?
Before running a command that changes something, can you say which program it runs, what it changes, and what you expect to see afterwards?
