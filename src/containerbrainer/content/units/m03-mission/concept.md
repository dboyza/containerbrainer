## Make the service relationship work from scratch

You now know how to build an image, publish an API port, connect containers, and diagnose a dependency address.
This mission starts with only Dispatch’s files: no image, network, or containers.
Use those skills to create one service that your computer can reach and one that only the API can reach.

Both containers run the same image, which can play either role.
The dependency’s reply includes its `hostname`, so you can check that the API really called that container.
Connect the services by name, not by an address you saw during setup.

Plan the request path before running commands: your terminal to the API’s published port, then the API to the dependency over the shared network.
Check each part separately if the complete request fails.
