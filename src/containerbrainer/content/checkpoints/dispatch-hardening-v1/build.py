"""Build the authored source using the already verified local teaching fixture."""

import json
import os
import subprocess
from pathlib import Path

config = json.loads(Path("build.json").read_text())
legacy = config["include_legacy_dependency"]
if not isinstance(legacy, bool):
    raise SystemExit("include_legacy_dependency must be a JSON boolean.")
subprocess.run(
    [
        "docker",
        "build",
        "--build-arg",
        "BASE_IMAGE=" + os.environ["BRAINER_PYTHON_IMAGE"],
        "--build-arg",
        "INCLUDE_LEGACY=" + str(legacy).lower(),
        "--build-context",
        "fixture=" + str(Path(os.environ["BRAINER_STORAGE"]) / "packages"),
        "--label",
        "io.brainer.lab=" + os.environ["BRAINER_LAB"],
        "-t",
        os.environ["BRAINER_IMAGE"],
        ".",
    ],
    check=True,
    timeout=300,
)
subprocess.run(
    [
        "kind",
        "load",
        "docker-image",
        os.environ["BRAINER_IMAGE"],
        "--name",
        os.environ["BRAINER_CLUSTER"],
    ],
    check=True,
    timeout=180,
)
