# Terminal compatibility

Each lab's shell opens in the browser, beside the lesson.
It is a real shell on this computer, so Docker, Kubernetes, editors, and command-line tools run normally.
You can also open the same lab in your own terminal application.
The lessons and checks work the same way in both.

## The built-in terminal

Prepare a lab, and a terminal opens on the right.
The explanation stays on the left, with **Your task** in a panel beneath it.
The shell starts in the lab's own folder, its workspace, and is already set up to use the lab's Docker, cluster, and tools.
Its prompt shows the lab's ID, the current folder, and the Git branch if there is one.
If the last command failed, its exit code appears in red before the `❯`.
The font with the prompt's icons is included, so you do not need to install one.

Shells keep running when you change pages or reload the browser.
When you return, each shell reconnects and replays its recent output.
Stopping ContainerBrainer closes every built-in shell, as closing a terminal window would.
Reset, Independent retake, and cleanup close that lab's shells, because its old workspace moves to a backup.
A fresh shell then opens in the restored workspace.

| Action | How |
| --- | --- |
| Open another shell | Select **+** beside the tabs, up to six per lab |
| Close a shell | Select its **×**, or press Delete on a focused tab |
| Find text | Cmd+F on macOS, Ctrl+Shift+F elsewhere |
| Copy and paste | Cmd+C and Cmd+V on macOS, Ctrl+Shift+C and Ctrl+Shift+V elsewhere |
| Clear earlier output | Cmd+K on macOS, or the terminal menu |
| Move between lesson and terminal | Ctrl+` |
| Resize | Drag the divider, or focus it and use the arrow keys |

Links such as `http://127.0.0.1:8080` open in a new browser tab.
The terminal menu changes text size, stops, resumes, resets, or cleans up the lab, and shows the workspace folder under **Workspace location**.
If a new shell prints nothing for 10 seconds, the terminal says so and offers another shell.
Several browser tabs share one automatically opened shell rather than each starting their own.
Only the browser you signed in with can use these shells.

## Open your own terminal

Open the terminal menu, expand **Use your own terminal**, choose **Terminal application**, and select **Open terminal**.
ContainerBrainer remembers the application you chose once it has opened successfully.
**Automatic** prefers the terminal you started ContainerBrainer from, then the first one it finds in this table.
The terminal always opens on the computer where ContainerBrainer runs.

| Computer | Terminals it can open |
| --- | --- |
| macOS | Terminal, iTerm2, Ghostty, WezTerm, kitty, Alacritty |
| Linux desktop | System default through `xdg-terminal-exec`, WezTerm, Ghostty, kitty, Alacritty, GNOME Terminal, GNOME Console, Konsole, Xfce Terminal, Tilix, MATE Terminal, foot, xterm, system `x-terminal-emulator` |
| Windows through WSL 2 | Windows Terminal, Windows WezTerm, Windows Alacritty; Linux desktop terminals when a graphical session is available |

On Linux, the terminal must be installed, its command must be on your `PATH`, and you must be using a graphical desktop.
Ghostty on macOS must be version 1.3 or newer.
macOS may ask for permission to control iTerm2 or Ghostty the first time.
ContainerBrainer does not change your terminal's settings, your default applications, or your shell configuration.

On Windows, the terminal opens in the same WSL distribution that runs ContainerBrainer.
This needs WSL's Windows interoperability, which is on by default.
If the path of your data folder contains a semicolon, Windows Terminal cannot open it, so copy the lab command as described below.
PowerShell and Command Prompt cannot run a lab; open a WSL session first.

## Use an existing session

In the same **Use your own terminal** section, expand **Use an existing terminal**, then select **Copy lab command**.
Paste the command into a shell on the computer running ContainerBrainer.
It works from any folder, and it opens the lab's workspace with the lab's tools and settings.
Run `exit` to return to your original shell.

This works in integrated editor terminals such as VS Code, other terminal applications such as Warp, Hyper, and Tabby, and session managers such as tmux and GNU Screen.
It also works over SSH into the computer that runs ContainerBrainer.
On Windows, paste it inside the correct WSL distribution.
Paste it into Bash, Zsh, or a similar shell, not into PowerShell.
ContainerBrainer runs the lab itself in Zsh on macOS or Bash on Linux/WSL.

If ContainerBrainer finds no terminal it can open, it shows this command straight away.
If the copy button does not work, select the command and copy it yourself.
Like any terminal you open, these shells can do anything your user account can do.

## What has been tested

This section is for people who maintain ContainerBrainer.

The built-in terminal has automated real-PTY coverage for size, input, exit codes, hang-up, scrollback replay, and origin and session checks.
An installed browser journey types into it and confirms the command ran in the lab workspace with the lab's settings.
The terminal adapters have automated coverage for argument boundaries, unusual paths, discovery, selection, launch errors, and authenticated API behavior.
Real terminal launches are checked separately from those contracts.
The [terminal validation record](terminal-validation.md) lists the environments exercised for this change.
An implemented launcher is not a claim that every version of that application has been tested.

Adapter references: [Windows Terminal](https://learn.microsoft.com/en-us/windows/terminal/command-line-arguments), [iTerm2 scripting](https://iterm2.com/documentation-scripting.html), [Ghostty scripting](https://ghostty.org/docs/features/applescript), [kitty invocation](https://sw.kovidgoyal.net/kitty/invocation/), and [Konsole options](https://docs.kde.org/trunk_kf6/en/konsole/konsole/command-line-options.html).
