"""Capacity calculations are explicit teaching models, not load measurements."""
from math import ceil


def workload(kind, case):
    peak, limit = case['peak'], case['limit']
    labels = {
        'cache': ('Peak reads/s', 'Database reads/s'),
        'balance': ('Peak requests/s', 'Requests/s per host'),
        'queue': ('Incoming jobs/s', 'Jobs/s per worker'),
        'shard': ('Peak writes/s', 'Writes/s per shard'),
        'replica': ('Background reads/s', 'Reads/s per replica'),
        'rate': ('Active callers', 'Total requests/s'),
        'index': ('Updates/s', 'Updates/s per worker')
    }
    return list(zip(labels[kind], [peak, limit]))


def capacity(kind, case, size, surge):
    peak = case['peak'] * (3 if surge else 2) // 2
    limit = case['limit']
    used = peak
    available = limit
    if kind == 'cache':
        used = ceil(peak * (100 - size) / 100)
        label = 'Database reads/s'
        math = f'{peak:,} reads/s × {100-size}% misses'
        advice = f'This traffic needs at least {ceil(100 * (peak-limit)/peak)}% hits. Verify that against real key popularity.'
    elif kind in ('balance', 'replica'):
        unit = 'servers' if kind == 'balance' else 'replicas'
        available = (size - 1) * limit
        label = 'Requests/s with one offline' if kind == 'balance' else 'Reads/s with one offline'
        math = f'{size-1} surviving {unit} × {limit:,}/s'
        advice = f'Allow at least {ceil(peak/limit)+1} {unit} including the spare. Check how quickly traffic moves off a failed host.'
    elif kind in ('queue', 'index'):
        available = size * limit
        label = 'Jobs/s' if kind == 'queue' else 'Document updates/s'
        math = f'{size} workers × {limit:,}/s'
        backlog = max(0, peak-available) * 60
        advice = f'After a minute, {backlog:,} new items would be waiting. At least {ceil(peak/limit)} workers keep pace.'
    elif kind == 'shard':
        used = ceil(peak * 1.5 / size)
        label = 'Busiest shard writes/s'
        math = f'{peak:,} writes/s × 1.5 ÷ {size} shards, rounded up'
        advice = f'Use at least {ceil(peak*1.5/limit)} shards for this skew. A single very hot key may still need a different partition key.'
    elif kind == 'rate':
        used = peak * size
        label = 'Sustained requests/s'
        math = f'{peak:,} callers × {size} requests/s'
        advice = f'An equal share allows up to {limit//peak} requests/s per caller. Smaller limits leave more capacity unused.'
    else:
        raise ValueError('Unknown pattern.')
    return dict(label=label, used=used, available=available, formula=math, advice=advice,
                computed='demand' if kind in ('cache', 'shard', 'rate') else 'capacity',
                fits=used <= available, traffic=peak)
