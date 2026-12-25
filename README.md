<p align="center">
  <img src="docs/assets/containerbrainer.svg" width="88" height="88" alt="ContainerBrainer logo: a yellow shipping container">
</p>
<h1 align="center">ContainerBrainer</h1>
<p align="center"><strong>Learn Docker and Kubernetes by operating a real system.</strong></p>
<p align="center">A personal learning workbench for macOS, Linux, and Windows through WSL 2, with browser lessons beside a real terminal and an evolving Dispatch application.</p>
<p align="center"><a href="#start-learning">Start learning</a> · <a href="docs/user-guide.md">User guide</a> · <a href="docs/curriculum.md">Curriculum</a> · <a href="docs/runtime-evidence.md">Runtime evidence</a></p>

[![The ContainerBrainer overview: the course drawn as a yard of stacked containers, with a crane lifting the next module](docs/assets/overview.png)](docs/assets/overview.png)

## Start learning

You need Docker, Git, Node.js with npm, and uv.
See [platform setup](docs/platforms.md) for the exact versions and for macOS, Linux, and Windows instructions.
Then download, install, check the setup, and start:

```sh
git clone https://github.com/dboyza/containerbrainer.git
cd containerbrainer
./scripts/install.sh
./containerbrainer doctor
./containerbrainer
```

Everything is installed inside this folder; your shell configuration and Docker settings do not change.
The last command opens the workbench in your browser and signs you in.
Choose **Your course → Find your starting point** if you already work with containers, or **Start learning** for the complete sequence.
Select **Prepare lab** in a lesson, and its terminal opens beside the text; when you finish the task, select **Check work**.
Prefer your own terminal, an editor terminal, or tmux?
The terminal menu opens the same lab shell there; see [terminal compatibility](docs/terminals.md) for details.
Tools and images download when a lab needs them; **Lab manager** can download a whole module or track in advance.
Each lab says how much it still has to download, and ContainerBrainer removes downloads once nothing needs them.
Images that only clusters use stay out of your own `docker images` list.

[![A passing ContainerBrainer lesson beside its real lab terminal, in the dark theme](docs/assets/workbench.png)](docs/assets/workbench.png)

## The learning loop

Read a short explanation, predict what will happen, try it on a real system, and check the result.
The explanation, the task, and the terminal stay in view together, and the workbench always shows where you are in the course.
Checks look at your files and at what is really running, not at which commands you typed.
Hints and solutions are there when you want them, and your progress shows which missions you passed without them.

The course contains 129 teaching labs and missions across 31 modules, 12 incident scenarios, and six original timed practice exams oriented to the CKA, CKAD, and CKS.
It begins with illustrated container foundations.
Then it introduces Dispatch, which grows from one process into a distributed application.
Along the way you learn Compose, Kubernetes, delivery automation, security, native kubeadm administration, and cluster and workload hardening.
The [objective map](docs/sources/objective-map.md) connects the published objectives to explanations, practice, and assessment.

Each mission you pass saves a copy of your files.
You can carry files into later missions, download them as a portfolio, and return to older skills through scheduled reviews.
You can also export your progress and import it on another computer.

No AI service, account, telemetry, cloud credentials, or paid infrastructure is required.
The labs run on one computer, so they cannot show every way a large production system fails, and the practice exams have no proctor.

## Working locally

You can prepare, check, and clean up labs from the browser or from the command line, with the same results.
Lab terminals can do anything your user account can do, so use them only for the lab.
ContainerBrainer removes only what it created itself, and it runs one cluster or VM lab at a time to save memory.

Lessons and saved progress work offline.
**Lab manager** shows what is already downloaded and which steps still need the internet.
See [operation and recovery](docs/user-guide.md#operate-your-labs) before resetting or cleaning a lab.

## Development

```text
containerbrainer/
├── frontend/                 React workbench and installed-browser journeys
├── src/containerbrainer/
│   ├── content/              Canonical lessons, checkpoints, objectives, and pins
│   ├── probes/               Observations used by behavior checks
│   ├── runtimes/             Owned Docker, kind, and Lima lifecycle adapters
│   ├── service.py            Shared browser and CLI operations
│   └── web.py                Authenticated loopback API
├── tests/                    Contracts and real-runtime integration gates
├── scripts/                  Installation, the fast check script, and contract generation
├── docs/                     Learning, operation, and verification guides
└── pyproject.toml            Python package and development configuration
```

Run `./scripts/check.sh` for every fast check, including lint, types, tests, the structural audit, and dependency advisories.
The [interface design guide](docs/design.md) explains the look of the workbench and the rules behind it.
Use the [maintenance guide](docs/maintenance.md) for source setup, generated contracts, real-runtime suites, and release checks.
The [platform validation](docs/platform-validation.md) records cross-platform checks and remaining verification limits.
The [original release validation](docs/release-validation.md) preserves the macOS baseline.
The [runtime evidence log](docs/runtime-evidence.md) records the underlying staged observations.

For help, include the activity ID, the action you took, the diagnostic shown, and the output of `./containerbrainer doctor`, which includes the app version.
Exclude kubeconfigs, credentials, private keys, and raw lab databases.

## License

ContainerBrainer is available under the [MIT License](LICENSE).
The bundled fonts use the SIL Open Font License: [JetBrains Mono Nerd Font](frontend/src/fonts/OFL-JetBrainsMono.txt), [Archivo](frontend/src/fonts/OFL-Archivo.txt), and [Atkinson Hyperlegible Next](frontend/src/fonts/OFL-AtkinsonHyperlegibleNext.txt).
The CSI teaching manifests keep their [Apache 2.0 license](src/containerbrainer/content/runtime/csi/LICENSE).
