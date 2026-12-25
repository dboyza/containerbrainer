## Only publish what passed its tests

A **delivery pipeline** is an automated sequence that turns source code into something you can deploy: build it, test it, publish it.
The important word is **gate**: a failed step must stop everything after it.
A build that succeeds proves only that the image was assembled, not that the application inside works.

## This lab’s pipeline

The workspace has a small pipeline in one file, `pipeline.py`.
Real teams usually run theirs on a delivery server, but the steps are the same.
It does four things in order:

1. Builds the Dispatch image.
2. Runs real HTTP tests, `test_release.py`, inside that image. The test container has no network access and runs as the image’s ordinary user.
3. Pushes the image to this lab’s registry.
4. Records the registry’s **digest** for the image, plus **fingerprints** of the source files, in `release.json`. A fingerprint is a short value calculated from a file’s content, so any edit changes it.

Each step checks the previous one’s exit status and stops on failure.
But `pipeline.json` has a switch, `run_tests`, and it is currently `false`: the tests are skipped and anything that builds gets published.

```figure
pipeline-gate
```

Set the switch to `true` in `pipeline.json`, then run the pipeline and read its record:

```sh
cat pipeline.json
python pipeline.py
python -m json.tool release.json
```

Before the push, the output should now include the test results:

```text
Ran 2 tests in 0.509s

OK
```

The last line is the image’s full name: the registry’s address, the image, and the digest, as in `127.0.0.1:63760/dispatch@sha256:b4d239f6...`.

`python -m json.tool` prints a JSON file neatly.
In the record, `tested` should be `true`, and `image` should be the same name the pipeline printed.

The same idea in a plain shell script, for a different service, looks like this:

```sh
set -eu
docker build -t report-service:candidate .
docker run --rm --network=none report-service:candidate python -m unittest
docker tag report-service:candidate "$PRIVATE_REGISTRY/report-service:reviewed"
docker push "$PRIVATE_REGISTRY/report-service:reviewed"
```

`set -eu` makes the script stop at the first failing command, so a failing test means nothing gets pushed.

## Prove the gate really stops things

Do not just trust that the gate works; see it fail.
Copy the tests, break one assertion in the copy, and run both against the published image:

```sh
IMAGE=$(python -c "import json; print(json.load(open('release.json'))['image'])")
docker run --rm -i --network=none "$IMAGE" python - < test_release.py; echo "exit $?"
cp test_release.py broken_test.py
docker run --rm -i --network=none "$IMAGE" python - < broken_test.py; echo "exit $?"
rm broken_test.py
```

The first line reads the image’s full name, digest included, out of `release.json`.
`python -` runs a script read from input, and `< file` supplies the file, so the tests run inside the image without copying anything into it.
`echo "exit $?"` prints the exit status of the command before it.

After the `cp`, open `broken_test.py` and change one `assertEqual` so it expects a wrong value, then run the rest.
For example, `test_health_identifies_built_release` expects the service to be called `"dispatch"`; make it expect `"wrong"`.
The first run should end with `OK` and `exit 0`; the second should report `FAIL` and `exit 1`.
Leave `test_release.py` itself unchanged: `release.json` records its fingerprint, and changing it would make the published release out of date.

## Tags, digests, and records

A tag such as `:reviewed` is a label that can be moved later.
The digest recorded in `release.json` names the exact content that passed the tests, so later steps deploy by digest.
These local records are useful for reproducing what happened; they are not signed proof of where the image came from, which real supply chains add.

## Local shortcuts

The practice registry uses plain HTTP on a local port and inside the cluster’s Docker network, with no password.
That is acceptable for a disposable local lab, and never for a real registry.
ContainerBrainer configures the cluster’s nodes to trust it without changing Docker Desktop’s own settings.

## If something goes wrong

- **`JSONDecodeError: Expecting value`**: `pipeline.json` is not valid JSON. Write `true` in small letters, as JSON requires, not `True`.
- **The pipeline succeeds, but `tested` is still `false`**: the tests did not run. The value must be `true` without quotation marks; `"true"` is text, and the pipeline does not accept it.
- **The pipeline prints `FAILED (failures=1)` and stops**: the gate worked. Nothing was pushed, and `release.json` still describes the last published image. Read the `AssertionError` line to see what the test expected.
- **Both runs of the proof end with `OK`**: your edit to `broken_test.py` was not saved, or it changed something the tests do not compare.
- **Check work says the release is out of date**: a source file or `test_release.py` changed after you published. Undo the change, or run the pipeline again.
