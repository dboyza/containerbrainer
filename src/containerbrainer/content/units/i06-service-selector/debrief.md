## Compare your diagnosis

The release added an extra label to the Service’s selector that no Pod had.
A selector only matches Pods that have **all** of its labels, so the Service matched nothing even though every Pod was healthy.
You could fix it by removing that extra label from the selector, or by adding the label to the Pods.
Either way works, as long as the Service ends up selecting exactly the Dispatch API Pods.

Check your understanding:
Which command showed you the problem most directly?
Why would restarting the database, or the API Pods, have changed nothing?
