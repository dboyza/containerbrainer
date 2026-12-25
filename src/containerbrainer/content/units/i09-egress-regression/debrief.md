## Compare your diagnosis

There were two faults.
The DNS rule no longer allowed UDP on port 53, so name lookups failed.
The workers’ rule for Redis allowed the wrong port, 6380, while Redis listens on 6379.
Fixing DNS alone made the API look healthy while jobs still never finished; only fixing the queue rule too restored background processing.
Any narrow set of rules that restores these paths while keeping the blocked ones blocked is a valid fix.

Check your understanding:
How would an allow-everything policy have made the frontend test pass while breaking the requirements?
