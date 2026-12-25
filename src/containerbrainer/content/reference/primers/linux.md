# Linux essentials

Containers are Linux processes with some extra isolation, and Kubernetes nodes are Linux machines.
This guide covers the Linux ideas the course relies on: users and permissions, processes, ports, services, and the isolation features that make containers work.

You can read it without running anything.
If you want to try the commands, `id`, `ls`, and `ps` work in any terminal on macOS or Linux.
`ss`, `systemctl`, and `journalctl` exist only on Linux, so on macOS try them later, inside a lab’s Linux machine.

## Users and groups

Every process runs as a **user**, and every user belongs to one or more **groups**.
Linux identifies them by number: the **UID** (user ID) and **GID** (group ID).
UID 0 is **root**, the all-powerful administrator.

```sh
id
```

`id` prints your UID, GID, and groups.
Linux checks the numbers, not the names.
So a container can run as UID 10001 even if no user with that number has a name.

## File permissions

```sh
ls -l
ls -ln
```

The first shows owner and group names; the second shows their numbers.
A typical line from `ls -ln` looks like this:

```text
-rw-r----- 1 10001 10001 12288 Sep 28 10:00 jobs.db
```

It describes `jobs.db`, a file owned by user 10001 and group 10001.
The first column is the **mode**.
Ignore its first character, which shows the type (`-` for a file, `d` for a directory).
The next nine characters are three groups of three:

| Characters | Who | Here |
| --- | --- | --- |
| `rw-` | the file’s owner | can read and write |
| `r--` | members of the file’s group | can read only |
| `---` | everyone else | no access |

`r` is read, `w` is write, `x` is execute (run it as a program), and `-` means that permission is missing.

For a **directory**, `r` lets you list its names, `w` lets you create and delete files in it, and `x` lets you go into it at all.

### Changing permissions and owners

`chmod` changes a file’s mode, and `chown` changes its owner and group.
These examples use a file called `jobs.db` and a folder called `/data`:

| Command | What it does |
| --- | --- |
| `chmod u+w jobs.db` | gives the owner (`u`) write permission |
| `chmod go-w jobs.db` | takes write permission away from the group (`g`) and others (`o`) |
| `chmod 600 jobs.db` | sets the whole mode at once: the owner can read and write, nobody else can do anything |
| `chown 10001:10001 /data` | makes user 10001 and group 10001 the owners of `/data` |

Numeric modes add up read = 4, write = 2, execute = 1 for each of owner, group, and others.
So `600` is owner read and write, and `755` is owner everything, everyone else read and enter.

```figure
file-mode-bits
```

You can change the mode of a file you own.
Giving a file to another user with `chown` needs root.

Resist `chmod 777`, which lets every user change the file.
Give the one user that needs access exactly what it needs.

## Processes

A **process** is a running program.
Each has a process ID, or **PID**, and a parent that started it.

```sh
ps -eo pid,ppid,user,comm
```

This lists every process with its PID, its parent’s PID, its user, and its command.
PIDs get reused, so a number only identifies a process while it is running.

## Ports and listening

A server **listens** on a port, waiting for connections.

```sh
ss -lnt
```

This lists listening TCP ports.
`-l` shows only listening ports, `-n` prints numbers instead of names, and `-t` keeps to TCP, the kind of connection web requests use.
A listening port shows that something accepts connections.
It does not prove the application behind it is ready to do useful work.

Programs on the same machine can also talk through a **Unix socket**, a special file such as `/run/containerd/containerd.sock`.

## Services and systemd

On most Linux servers, a program called **systemd** starts background services and restarts them if they fail.
The programs that run containers on a Kubernetes machine, such as `containerd`, are started this way.

```sh
systemctl status containerd --no-pager
sudo journalctl -u containerd -n 20 --no-pager
```

`systemctl status` shows whether a service is running and its recent log lines.
`journalctl -u NAME` shows that service’s logs, and `-n 20` keeps to the last 20 lines.
`--no-pager` prints the output and returns to the prompt, instead of showing one screen at a time.

- `systemctl start` / `stop` / `restart` changes whether it is running now.
- `systemctl enable` makes it start automatically at boot.
- After editing a service’s definition file, run `systemctl daemon-reload` so systemd reads the change.

“active (running)” means systemd sees the process running, not that the service is working correctly.

## What makes a container

The **kernel** is the core of an operating system: it runs processes and controls files, memory, and the network.
A container is not a small virtual machine with its own kernel; it shares the kernel of the Linux machine it runs on.
On macOS and Windows, Docker Desktop provides that Linux machine as a hidden virtual machine.

Two kernel features create the isolation:

- **Namespaces** give a process its own view of things such as the process list, network, and files. That is why a container sees only its own processes and has its own `localhost`.
- **cgroups** (control groups) limit and measure resources such as memory and CPU. That is how memory and CPU limits work.

```figure
container-shared-kernel
```

On Linux, the file `/proc/PID/cgroup` names the cgroup that a process belongs to, where `PID` is its number.

## Check the thing that matters

Linux often has several layers that can disagree.
A file can hold a new setting while the running program still uses the old one.
A certificate can be renewed on disk while the server still presents the previous one until it restarts.
After a change, check the running process or a real request, not just the file.

```figure
file-vs-running
```

## Check your understanding

What does `-rw-------` mean, and which command would let the owner write to a file showing `-r--------`?
A service shows “active (running)”. What else would you check before calling it healthy?
