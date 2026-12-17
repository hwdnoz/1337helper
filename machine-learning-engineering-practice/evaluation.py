"""Transparent sizing models. No database or model benchmark is implied."""
from math import ceil

LABELS = {
    'vectors': ('Embeddings', 'Dimensions'),
    'ann': ('Embeddings', 'p95 limit (ms)'),
    'sync': ('Changed chunks/min', 'Chunks/min per worker'),
    'ingest': ('Files/min', 'Files/min per worker'),
    'quality': ('Tokens per chunk', 'Context budget'),
    'agent': ('Reviews/hour', 'Reviews/hour per person'),
    'observe': ('Requests/min', 'Trace budget/min')
}


def workload(kind, case):
    return list(zip(LABELS[kind], [case['peak'], case['limit']]))


def capacity(kind, case, size, surge):
    n = case['peak'] * (3 if surge else 2) // 2
    limit = case['limit']
    used, available = n, limit
    if kind == 'vectors':
        used, available = ceil(n * limit * 4 / (1024 ** 2)), size
        label = 'Raw vector memory (MiB)'
        math = f'{n:,} × {limit:,} × 4 bytes ÷ 1,048,576, rounded up'
        advice = 'This excludes graph links, row overhead, replicas and build workspace. Measure resident memory before deciding.'
    elif kind == 'ann':
        # Fictional benchmark samples, per case and ordered by increasing ef.
        points = {
            'recall': [(80, 6), (91, 11), (96, 19), (98, 34)],
            'filters': [(72, 5), (86, 8), (95, 17), (97, 31)],
            'degree': [(85, 8), (93, 12), (96, 22), (99, 39)],
        }
        recall, latency = points[case['id']][[20,40,80,160].index(size)]
        return dict(label='Simulated search benchmark', fits=recall >= 95 and latency <= limit,
                    reason=f'At ef {size}, recall@10 is {recall}% and p95 latency is {latency} ms. '
                           f'The targets are at least 95% recall and at most {limit} ms.',
                    advice='Compare top-ten IDs against exact neighbors on the same queries. Searching more candidates can improve recall but costs latency. These are fictional samples.')
    elif kind in ('sync', 'ingest', 'agent'):
        available = size * limit
        label = {'sync':'Chunks per minute', 'ingest':'Files per minute', 'agent':'Reviews per hour'}[kind]
        math = f'{size} × {limit} per resource'
        advice = f'You need at least {ceil(n / limit)} at this rate. Allow headroom for variable processing times and interruptions.'
    elif kind == 'quality':
        used = n * size
        label = 'Evidence tokens'
        math = f'{n} tokens × {size} chunks'
        advice = 'Test recall and answer support together. Shorter chunks may lose context and irrelevant chunks can dilute strong evidence.'
    elif kind == 'observe':
        used = ceil(n * size / 100)
        label = 'Sampled traces per minute'
        math = f'{n:,} requests × {size}% sampled'
        advice = 'Uniform sampling may miss rare failures. Compare full outcome counters with sampled trace details.'
    else:
        raise ValueError('Unknown pattern.')
    return dict(label=label, used=used, available=available, formula=math, advice=advice,
                computed='capacity' if kind in ('sync', 'ingest', 'agent') else 'demand',
                fits=used <= available, traffic=n)
