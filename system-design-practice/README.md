# System Design Practice

Run `make system-design` from the repository root and open [the system design track](http://127.0.0.1:3201/#system-design).

Seven short walkthroughs cover caching, load balancing, queues, partitioning, replication, rate limiting and indexing. Each includes three exercises. In **URL shortener**, start at 70% cache hits and predict the database load. At 20,000 reads per second, 6,000 miss the cache. The database can serve 2,000. Try 90% and then increase traffic by 50%.

In [Random logouts](http://127.0.0.1:3201/#system-design/balance/random-logouts), requests move between application hosts. Each process has a different in-memory session map. Compare the failing and successful requests using a correlation ID and host identifier. Check session storage, signing key consistency, expiry and cookies. Avoid recording credentials or raw session tokens. [Session affinity](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html) can keep requests together while a host is healthy. A shared session store better fits the exercise’s immediate revocation requirement.

[Curriculum](./curriculum.py) contains the scenarios. [Evaluation](./evaluation.py) calculates demand and capacity using the exercise assumptions. These are simplified estimates. In a real service you would verify throughput, skew, failover and tail latency under load.
