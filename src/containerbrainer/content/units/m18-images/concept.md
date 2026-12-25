## What is inside your image?

An image contains far more than your own code: an operating system’s packages, a language runtime, and libraries.
Any of them can have known security flaws.
Two tools help you see them:

- A **software bill of materials (SBOM)** lists the components in an image.
- A **vulnerability scanner** compares that list with a database of published problems, identified by **CVE** numbers, and reports matches.

Treat the results as evidence, not a verdict.
A reported flaw only matters if the vulnerable code can actually be reached and exploited in how you run it.
And an image with no findings is not proven safe: the database only knows about problems published so far.
That is why the database’s date belongs in every report: the same image scanned against a newer database can show new findings.

## This lab

This version of Dispatch deliberately installs an old library it never uses, PyJWT 1.7.1, which has a known flaw, CVE-2022-29217.
Dispatch does not import it, so the flaw cannot be reached.
Even so, a later change could start using it, and it adds noise to every scan.
Removing what you do not need is one of the simplest ways to reduce risk.

The lab uses the **Trivy** scanner with a fixed, downloaded database so results are repeatable.
For a different service, typical commands look like this:

```sh
trivy image --scanners vuln --format json --output findings.json report-service:5
trivy image --format cyclonedx --output inventory.json report-service:5
```

The first looks for vulnerabilities and writes them as JSON.
The second writes an SBOM in **CycloneDX**, a standard format that other tools can read.

The supplied helpers wrap these for the lab, working offline:

- `python scan.py before` or `after` scans the current image.
  It writes `scan-PHASE.json` (the findings) and `sbom-PHASE.json` (the inventory).
  It also writes `scan-evidence-PHASE.json`, which records the image’s identity and the vulnerability database’s date under `database.updated_at`.
- `build.json` has one setting, `include_legacy_dependency`, which controls whether the old library is installed.
- `sh repair-image.sh` rebuilds the image, restarts the API and worker so they run the new image, and scans again as `after`.

Restarting matters: building a new image changes nothing that is already running.

```figure
sbom-scan
```

## Reading the results

The reports are long, so search them instead of reading from the top:

```sh
python scan.py before
grep -A 12 CVE-2022-29217 scan-before.json
grep -i pyjwt sbom-before.json
grep updated_at scan-evidence-before.json
```

`-A 12` also prints the twelve lines after each match, and `-i` ignores capital letters.
The first match in the scan contains these lines, among others:

```text
"VulnerabilityID": "CVE-2022-29217",
"PkgName": "PyJWT",
"InstalledVersion": "1.7.1",
"FixedVersion": "2.4.0",
```

Each finding names the package, the version you have, and the version that fixes it.
Here you do not need the fixed version, because you can remove the package.

Prepare already made one `before` scan, so repeating it now changes nothing.
Do not run it again after the repair, because it would replace your evidence of the starting point.

After `sh repair-image.sh`, run the same searches on `scan-after.json` and `sbom-after.json`.
Both should print nothing.
Other findings in the base image will remain.
They are real and deserve review, but they are not this lesson’s task, so a pass here is not a clean bill of health for the whole image.

You may notice two different `sha256:` values in `scan-evidence-before.json`.
`image_manifest` identifies the list of layers, and `image_configuration` identifies the settings.
Each part of an image has its own digest, so only compare digests of the same kind.

## If something goes wrong

- **`include_legacy_dependency must be a JSON boolean`**: write `false` without quotation marks in `build.json`.
- **The library is still in the `after` reports**: `build.json` was not saved, or you ran `scan.py after` without rebuilding. Run `sh repair-image.sh`.
- **`grep` prints nothing for the `after` files**: that is the result you want. A search with no matches prints nothing.
- **Your `before` reports no longer mention PyJWT**: `scan.py before` ran after the repair and replaced them. Choose **Reset lab** in the terminal’s options menu to start again.
- **Lines with `WARN` or `INFO` appear during the scan**: these are the scanner’s progress messages, not errors.
