# Platform setup

ContainerBrainer runs on Apple Silicon Macs, on Linux, and on Windows through WSL 2, which runs Linux inside Windows.
The lessons are the same everywhere.
On Windows, install and run ContainerBrainer inside WSL 2, and use your usual Windows browser.
It does not run directly on Windows, and it does not teach Windows containers.

The advanced labs, from module 19 on, create Linux virtual machines (VMs) with a tool called Lima.
Their column in this table lists what they need in addition:

| Platform | ContainerBrainer and its shell | Container and cluster labs | VM labs |
| --- | --- | --- | --- |
| Apple Silicon macOS | macOS, Zsh | Docker Desktop and kind | Lima Virtualization.framework guests |
| Linux ARM64 or x86-64 | Linux, Bash | Local Docker Engine and kind | Lima QEMU guests with accessible KVM |
| Windows with WSL 2 | Selected Linux distribution, Bash | Docker Desktop WSL integration or a local Linux Docker Engine | Requires nested virtualization, QEMU, and accessible KVM inside the distribution |

The [platform validation record](platform-validation.md) lists which systems have been tested.
Intel Macs, WSL 1, and Docker running on another computer are not supported.

## What every platform needs

Install these first:

- **Docker**: a current version with Docker Compose v2 and Buildx. Docker Desktop includes both. The Docker Engine must offer API 1.49 or newer.
- **Git, curl, and Bash**, which many systems already have.
- **Node.js 22.12 or newer**, which includes npm.
- **[uv](https://docs.astral.sh/uv/getting-started/installation/)**, a tool that installs Python and Python packages.

Start Docker, then check it in the same terminal where you will run ContainerBrainer:

```sh
docker version
docker compose version
docker buildx version
```

`docker version` should print a Client part and a Server part, and the Server part shows the API version.
If the Server part is missing, Docker is not running yet.

The installer builds the web pages and installs Python packages inside the ContainerBrainer folder.
It downloads Python 3.14 if you do not have it.
See [terminal compatibility](terminals.md) for the terminals you can use with the labs.

The labs also need memory and disk space, which ContainerBrainer checks before it prepares one:

| Labs | Memory | Free disk |
| --- | --- | --- |
| Docker | 8 GiB | 2 GiB |
| Kubernetes in containers (kind) | 8 GiB | 10 GiB |
| VM labs with two machines | 10 GiB | 20 GiB |
| VM labs with three or four machines | up to 12 GiB | 20 GiB |

A computer with 16 GiB of memory or more is comfortable, because your browser and editor need some too.
If you use Docker Desktop, it also has its own memory limit, under **Settings → Resources**; a three-node practice cluster needs 6.5 GiB there.
If you run ContainerBrainer inside WSL or a VM, give it a little more than these figures, because it reports slightly less than you set.
Downloading everything in the course needs up to about 40 GiB more.

## macOS and Linux

Download the repository to a local disk, install, check the setup, and start:

```sh
git clone https://github.com/dboyza/containerbrainer.git
cd containerbrainer
./scripts/install.sh
./containerbrainer doctor
./containerbrainer
```

`doctor` lists anything that is missing, and the last command opens the workbench in your browser.

On Linux, Ubuntu 24.04 is the version that has been tested.
Set up Docker so that your ordinary user can run it, following your distribution's instructions.
Do not run ContainerBrainer as root or with `sudo`.

The VM labs on Linux need more software, which you can add later.
Install GNU coreutils, which most distributions include.
Then install `qemu-system-aarch64` on ARM64 or `qemu-system-x86_64` on x86-64, `qemu-img`, OpenSSH, and your distribution's matching UEFI firmware.
Package names vary by distribution; Ubuntu provides these through `qemu-system-arm` or `qemu-system-x86`, `qemu-utils`, `openssh-client`, and `qemu-efi-aarch64` or `ovmf`.
Turn on virtualization in the computer's firmware settings (BIOS or UEFI), and give your user read and write access to `/dev/kvm`.
**Lab manager** lists anything the VM labs still need; the other labs work without it.
ContainerBrainer downloads Lima, the VM images, and its other tools into its own folder.
It does not install system packages or change your user's groups.

## Windows and WSL 2

Install WSL 2 and a Linux distribution, such as Ubuntu 24.04, following [Microsoft's WSL installation guide](https://learn.microsoft.com/windows/wsl/install).
Use `wsl --list --verbose` in PowerShell to confirm the distribution uses version 2.
Configure Docker Desktop's WSL integration for that distribution, following [Microsoft's Docker guidance](https://learn.microsoft.com/windows/dev-environment/docker/overview), or configure Docker Engine directly inside it.
Use one of the two, not both.
Use Windows Terminal or another terminal with a WSL session, and install Git, curl, Bash, uv, Node, and npm inside Linux.

Open the distribution's terminal and keep the checkout in its Linux filesystem:

```sh
mkdir -p ~/code
cd ~/code
git clone https://github.com/dboyza/containerbrainer.git
cd containerbrainer
./scripts/install.sh
./containerbrainer doctor
./containerbrainer
```

Avoid `/mnt/c` and other Windows drive mounts for the checkout, profiles, caches, and VM disks.
The labs rely on Linux file permissions, which those folders do not fully support, and they are slower.
See [Microsoft's file system guidance](https://learn.microsoft.com/windows/wsl/filesystems).
ContainerBrainer opens your Windows browser if it can.
If it cannot, copy the one-time address it prints into your Windows browser.
WSL makes that address work from Windows, so you do not need to change any network settings.

If you prefer to start from PowerShell, these optional scripts run the same steps in the distribution you name:

```powershell
# Run these from a Windows-accessible copy of the repository.
# LinuxProjectPath points to the separate checkout inside WSL.
.\scripts\install-wsl.ps1 -Distribution Ubuntu -LinuxProjectPath '~/code/containerbrainer'
.\containerbrainer.ps1 -Distribution Ubuntu -LinuxProjectPath '~/code/containerbrainer'
.\containerbrainer.ps1 -Distribution Ubuntu -ContainerBrainerArguments @('doctor')
```

They do not install WSL, change PowerShell's execution policy, turn on virtualization, or alter Docker's settings.

The VM labs run virtual machines inside WSL, which is itself a virtual machine; this is called **nested virtualization**.
Inside WSL, your user also needs read and write access to `/dev/kvm`.
Whether this works depends on your Windows version, processor, and WSL settings.
See [Microsoft's WSL configuration reference](https://learn.microsoft.com/windows/wsl/wsl-config) and [Lima's VM provider documentation](https://lima-vm.io/docs/config/vmtype/).
ContainerBrainer tells you if it is missing; the other labs work without it.
If you install ContainerBrainer in more than one WSL distribution, run a cluster or VM lab in only one of them at a time.
One installation cannot see the labs of another.

## Where your data is kept

ContainerBrainer keeps your progress, labs, and downloads in one data folder, called a **profile**:

- macOS uses `~/.containerbrainer`.
- Linux and WSL use `~/.local/share/containerbrainer`, or `$XDG_DATA_HOME/containerbrainer` if you have set `XDG_DATA_HOME` to a full path.

To use another folder, set the environment variable `BRAINER_DATA`, or put `--data-dir PATH` right after `./containerbrainer` in each command.
For the VM labs, keep its path short and use a local disk, such as the ext4 disk that Linux and WSL normally use.
Lima cannot work with very long paths, and ContainerBrainer needs to see when a file was created.

## Move to another computer

Export your progress on the old computer and import it on the new one, as described in [Keep a portable history](user-guide.md#keep-a-portable-history).
Do not copy the data folder itself, because its labs and tools belong to the computer that made them.
The new computer prepares its own labs.
