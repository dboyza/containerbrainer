## What you’re walking into

After some maintenance on file permissions, Dispatch can still answer health checks and show its existing job.
But every attempt to save a new job fails.

Your job is to find the cause and restore saving, while keeping the original job.
The API must keep running as its ordinary user, user ID 10001.

## How to approach an incident

1. **Describe the symptom** in one sentence, in terms a user would notice.
2. **Collect evidence** before changing anything.
3. **Form a theory** that explains all of that evidence.
4. **Make the smallest fix** that addresses the cause.
5. **Check the result** the way a user would, by saving a new job.

Write each step in your notes as you go.
Hints and the reference solution are available, but using them marks this attempt as practice with help.

## Reading file permissions

`ls -ln` lists the files in a folder with their permissions and the numbers of their owner and group.
The first column looks like `-rw-r-----`.
After its first character come three groups of three: what the owner, the group, and everyone else may do.
`r` means read, `w` means write, and `-` means that permission is missing.

The `chmod` command changes these permissions, and `chown` changes the owner.
In `chmod g+r FILE`, `g` means the group and `+r` adds read permission.
Use `u` for the owner and `o` for everyone else.

The Linux primer in the Reference Desk explains permissions in more detail.
