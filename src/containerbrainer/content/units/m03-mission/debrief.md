## Explain the whole request path

Your computer can reach the API’s published port, and the API can reach its dependency by name on the shared network.
The dependency needs no published port, because only the API calls it.

Sketch those two connections, and label where each request starts: your computer, or the API’s container.
Then predict what would happen if the dependency had the wrong alias while both containers kept running.
Which tests from the diagnosis lesson would find that mistake?
