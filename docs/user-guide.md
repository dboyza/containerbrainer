# Using ContainerBrainer

See [platform setup](platforms.md) for macOS, Linux, and Windows through WSL 2.

## Choose your starting point

Launch `./containerbrainer` from the repository after installation.
It starts the workbench on this computer only, then opens it in your browser and signs you in.
The sign-in link works once and for a short time; if you need another, run `./containerbrainer` again.
Other computers cannot reach the workbench, and other browsers cannot control your labs without signing in.

If you already know some Docker or Kubernetes, open **Your course → Find your starting point**.
A **mission** is a larger task at the end of a module.
Try one to see which topics need practice.
Every lesson stays open, and later modules start from supplied files, so you can begin anywhere.
**Reference desk** holds six short background guides, called primers, and a searchable glossary.
If the terminal is new to you, read its first primer, Terminal basics, before your first lab.
Each lesson and primer figure lists its key terms beneath it.
Select one to read its glossary entry.
Then use **Back to the figure** to return to the same figure and step.

## Meet Dispatch

Dispatch is the supplied application you will learn to run.
It grows from an API that answers health requests into a background job service with a queue, worker, and database.
The worker changes submitted text to uppercase and records a result; it is deliberately small so you can focus on operating the system.
You do not need to write its Python code.
The Overview page explains the project before you start.

Each phase of the course has its own color, and each module is a numbered container in that color.
The yard on the Overview page is your course: practiced modules are solid, and the crane holds the module that comes next.
Select a container to open its lessons.

The sidebar has five main pages: Overview, Your course, Practice, Your progress, and Lab manager.
Your course includes the starting-point check, Practice holds troubleshooting and exams, and Your progress holds reviews and saved projects.
Reference desk and Settings and data stay at the bottom of the sidebar.
Find a lesson or glossary term using the search field at the top of the page.
Press `/` from anywhere to jump to the search field, and press Escape to clear it.
Matching glossary terms appear above the lessons, with the closest names first.
Each page, lesson, exam, primer, and glossary entry has its own address, so the browser's Back and Forward buttons, reloading, and bookmarks keep your place.
If ContainerBrainer has restarted since you signed in, a bookmark asks you to run `./containerbrainer`; its sign-in link then opens the bookmarked page.
The sidebar shows how many labs exist on this computer, so a forgotten lab is easy to spot.

## Complete a lab

A lesson is one page: **Understand** explains the idea, and **Your task** says what to do.

1. Read **Understand**, choose an answer to its prediction question, and select **Check prediction** to compare it with the explanation.
2. Select **Prepare lab**; a terminal opens on the right, in the lab's own folder, called its **workspace**.
3. The explanation stays on the left, with **Your task** in a panel beneath it, so the steps and the commands they refer to are in view together.
   Drag the edge of the panel to resize it, or hide it with the arrow in its corner.
4. Type commands and edit files in that terminal, or open the same lab in your own terminal application from its menu.
5. Select **Check work**; the panel switches to **Results**.
   Start with any item marked Needs attention, and open Check details to see the expected and observed values.
6. Write what you noticed in the notes box under the task, then read the debrief, which explains why the fix worked.
   Your notes save when you click out of the box, or with **Save observations**.
7. Once the check passes, select **Next lesson** or **Next mission** at the foot of the lesson, or use the arrows beside its title to move through the course in order.

The top bar shows where the lesson sits in the course.
It also lists the labs that exist on this computer, so you can return to one or stop it from any page.
The sidebar always offers the lesson to continue with, and how far you are through its module.
After you pass a lesson, it offers the next one.
A quick look at another lesson does not move your place.
Staying on a lesson, writing a note, or preparing its lab does.
Before you prepare a lab, its card says how much it still has to download.

Command blocks have no copy button, so you type each command yourself.
Typing builds the habits a real terminal needs.

## Use the lab terminal

The terminal is a real shell on this computer, not a simulation.
Docker and Kubernetes commands in it use only this lab's settings.
Select **+** to open another shell, up to six per lab.
Shells keep running when you visit another page or reload, and they reopen with their recent output.
Drag the divider to resize the lesson and terminal, or press Ctrl+` to move between them.
Use the maximize button for more room, or select **Hide the terminal** and bring it back from the right edge.
On a narrow screen, switch between **Lesson** and **Terminal** at the top.
Find text with Cmd+F on macOS or Ctrl+Shift+F elsewhere.
The menu changes text size, and it stops, resets, or cleans up the lab.
**Workspace location** in the menu shows where the lab's folder is.
**Clean up lab** removes the lab's resources and closes its shells; your progress stays.

A shell always belongs to the lab it was opened for, even when you look at another lesson.
Reset and Independent retake close a lab's shells and open a fresh one in the restored workspace.
A check looks at your files and at what is really running, so wait for it to finish before you change anything.
If the lab is stopped or unavailable, the check reports that it is blocked; that is not counted as a mistake.

Hints appear one at a time, each more specific than the last.
A reference solution stays hidden until you choose to see it.
After you open a hint or a solution, that attempt is marked as supported.
**Independent retake** lets you try again without help.
It backs up your workspace, restores the starting files, and begins a new attempt; earlier results are kept.
Your progress lists missions passed without in-app help separately.
A pass records the lab’s behavior at the time of the check.
It does not grade your explanation, prove retention, or detect help used outside ContainerBrainer.

## Grow the Dispatch project

Passing a mission saves a **checkpoint**: a copy of your files, the check results, your notes, and whether you used help.
Later edits do not change it.
Open **Your progress → Saved projects** to download a checkpoint or a portfolio containing the latest checkpoint from each completed mission.

To continue earlier work, expand **Continue in a later mission**, select an unstarted mission, and compare files.
Nothing is selected automatically.
Carry only the files you want to adapt; the remaining files are the new mission's own starting files.
Earlier files may not fit a later version of Dispatch, so review the differences before you carry them forward.
Creating the workspace does not start a lab or run any script.
It never replaces a mission workspace that already exists.
If you used help for the earlier mission, the new one is also marked as supported until an independent retake.

Each download lists the files that were left out, and the files that had parts removed because they held passwords.
Databases, backups, private keys, cluster login files, and images are never part of a portfolio.
Recovery labs teach database backup and restore separately.

## Practice incidents and timed exams

Open **Practice → Troubleshooting** to investigate a broken application in a separate lab.
These scenarios, called incidents, do not touch your saved mission files.
Each one asks you to find the cause, fix it, and show that the fix worked.
Once its check passes, select **Next incident** at the foot of the page to open the next scenario.

Open **Practice → Exam practice** for two original task sets each for CKAD, CKA, and CKS.
Prepare the exam's lab first, then start its 120-minute timer.
The exam page shows each task's points, which reference material you may use, and the time left.
Read **Before any task** first, because its rules apply to the whole exam.
You can flag a task to return to it later.
Afterwards, a saved report lists common gaps and links to the lessons worth revisiting.
While an attempt is running, the remaining time also appears in the top bar on every other page.
The tasks are worth 100 points together, and a task with several parts can earn part of its points.

Reloading the browser does not reset the timer.
When time runs out, ContainerBrainer grades your work even if the browser is closed.
Keep ContainerBrainer itself running, though.
If it is not running at the deadline, or the lab is too broken to grade, the attempt is marked invalid and gets no score.
If Pods are still starting or stopping when you submit, grading waits and checks again.
It waits for up to about a minute before deciding the lab is too unsettled to score.
Hints and solutions are not available while the timer runs.
To take the same exam again, select **Independent retake** first, which restores its starting state.
These exams have no proctor, and a score does not predict your result in a real one.

## Operate your labs

Lab manager lists the labs that exist on this computer, with Stop all when several are running, and reports Docker's health, your processor type, memory, and free disk space.

Clusters use a lot of memory, so only one lab with a Kubernetes cluster or virtual machines (VMs) runs at a time.
Starting another one stops the one before it.
If that lab had failed, it is stopped too, and its error is still there when you return to it.
A **profile** is one data folder with its own progress and labs; most people have only one.
A cluster in another profile must be stopped or cleaned up from that profile first.
A lab that is still preparing, checking, stopping, or cleaning must finish first.
ContainerBrainer never stops containers of your own to make room.

Every container lab uses its own Docker network, and Docker can create only a limited number of them.
When none are left, preparing a lab cleans up the stopped lab you used longest ago and tries again, up to eight times.
That lab's files and progress are kept, it shows why it was removed, and preparing it again reapplies your files.
Running and failed labs are never removed this way.

| Action | Effect |
| --- | --- |
| Prepare | Creates the lab's files and whatever it runs on, such as containers or a cluster. Files you already have are kept. |
| Check | Looks at your files and at what is really running. |
| Stop | Stops the lab's containers or VMs and keeps their data and your files. |
| Resume | Starts a stopped lab again and confirms that it is ready. |
| Reset | Backs up your workspace, then restores the lab's starting state. |
| Independent retake | Does a reset and starts a new attempt with no help recorded. |
| Clean up | Removes the lab's containers, clusters, VMs, volumes, and images. Your files and history are kept. Downloads that no lab still needs are removed too. |

Closing the browser does not stop a lab, so stop it yourself when you finish for the day.
A lab terminal can do anything your user account can do on this computer.
Use it only for the lab, not for other projects or real servers.

## Download labs ahead of time

Labs download what they need when you prepare them.
To work offline later, or on a slow connection, download it in advance.

1. Open **Lab manager** and choose one lesson, a module, a track, or the full course.
2. Select **Inspect cache** to see what is already downloaded and what is missing.
3. Select **Prefetch dependencies** to download the rest.

If you cancel, finished downloads are kept and the next attempt continues from there.
ContainerBrainer aims to stay under 40 GiB of downloads and tells you how much it is using; it does not enforce that figure.

## Where downloads are kept

Docker's own image list holds only the images Docker itself runs for your labs.
Those are Python, PostgreSQL, Redis, BusyBox, Git, the image registry, and the node image a practice cluster starts from.
Each is stored by its **digest**, a fingerprint of its content, so its tag shows as `<none>`.
Images that only clusters use, such as databases and add-ons inside a cluster, never appear in `docker images`.
ContainerBrainer keeps those as private files and loads them straight into each cluster.

ContainerBrainer removes a download when nothing needs it any more.
It only removes images it downloaded itself, never ones Docker already had.
Another ContainerBrainer profile on this computer keeps any image it still needs.
A download stays while a lab that uses it exists, and while you are studying its module.
Anything you prefetched in Lab manager also stays until you free the space.
Cleaning up your last lab on a topic removes that topic's downloads, so returning later downloads them again.
After an update, downloads for versions ContainerBrainer no longer uses are removed the next time it starts.
Lab manager shows what is downloaded, lets you keep everything instead, and can free the space at once.

Some steps can still need the internet after everything is downloaded.
Building an image may fetch Python packages again, and creating or upgrading a VM cluster may fetch Kubernetes images.
**Inspect cache** lists these steps.
A lab that is already prepared keeps working offline.

## Keep a portable history

Open **Settings and data** to download a backup, or to load one on this or another computer.
A backup holds your progress, check results, exam attempts, notes, saved mission files, and unfinished lab files.
It does not include running labs or the practice passwords that labs create.

Before an import changes anything, ContainerBrainer checks the file for damage, shows what it contains, and asks you to confirm.
It then backs up your current progress and merges the two.
Your existing notes and lab files are never overwritten; anything that conflicts goes into a separate import folder.
An exam that was unfinished in the backup is marked invalid, with no score.
Importing the same backup twice changes nothing the second time.
If a lesson has changed since you passed it, your old result is kept and the lesson is suggested for review.

## Start fresh

**Settings and data → Start fresh** erases everything ContainerBrainer has saved about your learning, so you can begin again as on your first launch.
ContainerBrainer first cleans up every lab it created, including containers, clusters, and VMs.
It then erases progress, check results, exam attempts, notes, saved mission files, backups, and lab workspaces.
Your theme and the tools ContainerBrainer downloaded are kept, and so are its images, so labs start quickly again.

You confirm by typing `erase`, and the change cannot be undone, so download a backup first if you might want this history later.
Wait for any lab that is still preparing, and finish any timed exam, before you reset.
If any lab cannot be cleaned up, ContainerBrainer stops and erases nothing, so it never loses track of what it created.
From a terminal, `./containerbrainer reset` shows what would be erased and `./containerbrainer reset --yes` performs it.

## Use the command line

Everything the browser does with a lab also works from a terminal.
Run these from the ContainerBrainer folder; `m01-processes` is an activity ID, which appears in the address of a lesson's page.
Each line is a separate example, not a sequence to run from top to bottom:

```sh
./containerbrainer doctor
./containerbrainer lab prepare m01-processes
./containerbrainer lab shell m01-processes
./containerbrainer lab check m01-processes
./containerbrainer lab stop m01-processes
./containerbrainer lab status
./containerbrainer cache status module:1
./containerbrainer cache prepare track:1
./containerbrainer cache clean
./containerbrainer progress export ./my-learning.zip
./containerbrainer progress import ./my-learning.zip
./containerbrainer progress import ./my-learning.zip --yes
./containerbrainer portfolio ./dispatch-portfolio.zip
./containerbrainer reset
```

`progress export` and `portfolio` refuse to replace a file that already exists.
`progress import` only shows what it would do; add `--yes` to merge the backup.
`cache status module:1` and `cache prepare track:1` accept a module, a track, or an activity ID.
`lab status` without an activity lists every lab in the profile.
`cache clean` lists the container images ContainerBrainer downloaded, in Docker and in its private files; add `--yes` to remove them.
Most commands print a readable summary; add `--json` for scripts.
Use `--data-dir PATH` before the subcommand for a separate profile.
Keep that path short if you use the VM labs, because their connection files have a length limit.
The default profile is `~/.containerbrainer` on macOS and `~/.local/share/containerbrainer` on Linux and WSL.
ContainerBrainer never edits your own `~/.kube/config`.

## Recover from an interrupted operation

Read the message first; it usually names what is missing.

- **A download or preparation stopped**: check your connection and free disk space, then select **Prepare lab** again.
- **ContainerBrainer closed in the middle of an operation**: start it again and repeat the action. It picks up what it had created.
- **Another tab is already working on the lab**: wait for that operation to finish; two cannot run at once.
- **A tool or image is missing**: open **Lab manager**, then select **Inspect cache** and **Prefetch dependencies**.
- **A port is already in use**: another program is using the lab's port, and a lab always keeps the same one. Close that program if you can, then select **Prepare lab** again.

To report a problem, include the activity ID, what you did, the message you saw, and the output of `./containerbrainer doctor`.
Never include passwords, keys, or kubeconfig files.

## Remove ContainerBrainer

1. Back up anything you want to keep with `./containerbrainer progress export containerbrainer-backup.zip`.
2. Remove every lab's containers, clusters, networks, volumes, images, and VMs with `./containerbrainer lab clean --all --yes`.
   It only touches resources ContainerBrainer recorded as its own.
3. Remove the container images ContainerBrainer downloaded, such as Python and PostgreSQL, with `./containerbrainer cache clean --yes`.
   It keeps any image a container still uses and any tag you added yourself.
   Cleaning up every lab usually leaves nothing for this step to remove.
4. Delete the data folder that `./containerbrainer doctor` lists as **Data**.
   It holds your progress, notes, lab workspaces, and the tools and VM images ContainerBrainer downloaded for that profile.
5. Delete the ContainerBrainer folder you installed from, which also removes its private `.runtime` and `.tools` folders.

ContainerBrainer never edits your shell configuration, Docker settings, or default kubeconfig, so there is nothing to undo there.
