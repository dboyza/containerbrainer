## What survived, and why?

You replaced the container, but its database stayed in the folder on your computer.
The image, the container, and the data are three separate things, and you can remove one without losing the others.

Was the job’s `id` the same before and after the replacement?
Predict what `/jobs` would show if the replacement mounted a new, empty folder at the same path.
A mount at the right path is not enough if it points to the wrong storage.
