"""Run a local practice submission in a short-lived Python process."""
import io
import json
import math
import sys
from contextlib import redirect_stdout
from typing import List, Optional


class Console(io.StringIO):
    def write(self, value):
        super().write(value[:max(0, 4000 - self.tell())])
        return len(value)


def matches(actual, expected, unordered=False):
    if isinstance(expected, bool) or isinstance(actual, bool):
        return actual is expected
    if isinstance(expected, int):
        return actual == expected
    if isinstance(expected, float):
        return isinstance(actual, (int, float)) and math.isclose(actual, expected, abs_tol=1e-6)
    if isinstance(expected, list):
        if not isinstance(actual, (tuple, list)) or len(actual) != len(expected):
            return False
        if unordered:
            remaining = list(actual)
            for value in expected:
                index = next((i for i, item in enumerate(remaining) if matches(item, value)), None)
                if index is None:
                    return False
                remaining.pop(index)
            return True
        return all(matches(a, b) for a, b in zip(actual, expected))
    return actual == expected


def run(data):
    console = Console()
    results = []
    name = data.get('function')
    with redirect_stdout(console):
        scope = {'__name__': 'practice' if name else '__main__', 'List': List, 'Optional': Optional}
        exec(compile(data['code'], 'solution.py', 'exec'), scope)
        if name:
            for case in data['cases']:
                try:
                    function = scope.get(name)
                    if function is None and 'Solution' in scope:
                        function = getattr(scope['Solution'](), name, None)
                    if not callable(function):
                        raise ValueError(f'Define {name} with the parameters shown in the problem.')
                    value = function(*case['args'])
                    results.append({'passed': matches(value, case['expected'], data.get('unordered')),
                                    'actual': repr(value)[:500]})
                except Exception as exc:
                    results.append({'passed': False, 'error': f'{type(exc).__name__}: {exc}'[:500]})
    return {'success': True, 'results': results, 'stdout': console.getvalue()}


if __name__ == '__main__':
    try:
        response = run(json.load(sys.stdin))
    except Exception as exc:
        response = {'success': False, 'error': f'{type(exc).__name__}: {exc}'[:500]}
    print(json.dumps(response))
