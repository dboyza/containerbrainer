## Maintenance without losing capacity

The new budget allowed one eviction at a time.
The Deployment replaced the evicted copy on the other worker, and the database never moved.

Check your understanding:
Why could the drain not finish while the budget required both copies?
What would stop the replacement Pod from starting if the API *required* its copies to be on separate nodes?
