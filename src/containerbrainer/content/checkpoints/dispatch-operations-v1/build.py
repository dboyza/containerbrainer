"""Build the supplied Dispatch application and transfer its native image."""

import os
import subprocess
import sys

subprocess.run(
    [
        "docker",
        "build",
        "--build-arg",
        "BASE_IMAGE=" + os.environ["BRAINER_PYTHON_IMAGE"],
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
    [sys.executable, "-m", "containerbrainer.native", "load-image", os.environ["BRAINER_IMAGE"]],
    check=True,
    timeout=420,
)
