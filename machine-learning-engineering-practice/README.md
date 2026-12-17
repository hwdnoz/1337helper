# Machine Learning Engineering Practice

Run `make machine-learning` from the root. Choose [Systems](http://127.0.0.1:3201/#machine-learning) or [Math & losses](http://127.0.0.1:3201/#machine-learning/math). Each section has seven topics, 21 exercises and its own progress count.

## Practice the math

Start with [loss functions](http://127.0.0.1:3201/#machine-learning/math/losses). Move the residual from 1 to 3. The absolute error triples and the squared error grows ninefold. Try the three exercises to compare MSE, MAE and Huber loss.

The other topics cover binary and softmax cross-entropy, gradients and backpropagation, regularization, probability, vector math and model evaluation. Every question asks for a calculation and a conceptual explanation. Enter a decimal rounded to three places or a simple fraction. **Check answer** scores each part separately. Use **Formula hint** or **Show solution** if you get stuck. The scratch pad is for your own working and is only sent with an optional coach request.

**Math quiz** draws one exercise from each topic. Each question allows one attempt. The score counts questions where both parts were correct. Quiz attempts leave exercise progress unchanged. [Questions and scoring](./math_questions.py) run locally without a model.

## Practice ML systems

The systems section covers vector storage, HNSW tuning, incremental RAG, S3 ingestion, retrieval quality, agent control and observability.

## A retrieval interview in five steps

1. Count chunks and dimensions. [HDFS](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html) can hold original documents. RAG combines retrieval with generation. A query index is one component of that pipeline.
2. For 1,000 one-chunk documents in an existing SQL application, start by measuring exact search with [pgvector](https://github.com/pgvector/pgvector#querying). Check tail latency at expected concurrency. Use exact neighbors as a retrieval baseline.
3. At a million embeddings, 1,536 float32 coordinates each occupy 6,144,000,000 bytes in total, about 5.72 GiB before graph links, metadata and replicas. Compare exact search on filtered subsets, HNSW inside Postgres and a separately operated service. Consider freshness, access filtering, recall, isolation, operational burden and cost. Volume alone cannot pick a database.
4. In [HNSW tuning](http://127.0.0.1:3201/#machine-learning/ann/recall), vary search breadth. A full scan takes O(n × d) work for n vectors of dimension d. The [HNSW paper](https://arxiv.org/abs/1603.09320) reports favorable logarithmic scaling. Validate behavior on the actual data. The exercise uses fictional recall and latency samples. See the [Faiss index selection guide](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index).
5. For ongoing ingestion, [S3 notifications](https://docs.aws.amazon.com/AmazonS3/latest/userguide/NotificationHowTo.html) can repeat. Queue changes, check object versions, update stable chunk IDs, delete stale chunks and reconcile against a manifest. [Incremental synchronization](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-data-source-sync-ingest.html) and a versioned full rebuild solve different problems.

[Curriculum](./curriculum.py) holds the briefs. [Evaluation](./evaluation.py) contains the numerical checks and synthetic benchmark points. The track runs locally without connecting to S3, a vector database or a model.
