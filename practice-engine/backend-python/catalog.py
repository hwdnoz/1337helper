"""Each sibling project provides a curriculum and its own numerical check."""
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TRACKS = {
    'system-design': ('System Design', 'system-design-practice'),
    'machine-learning': ('ML Engineering', 'machine-learning-engineering-practice'),
    'fde': ('Forward Deployed Engineering', 'forward-deployed-engineering-practice')
}


def load(directory, name):
    spec = spec_from_file_location(name, ROOT / directory / f'{name}.py')
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


LESSONS = {}
BY_CASE = {}
for track, (title, directory) in TRACKS.items():
    rules = load(directory, 'evaluation')
    lessons = []
    for p in load(directory, 'curriculum').PATTERNS:
        if p['id'] == 'ann':
            p['sizing']['values'] = [20, 40, 80, 160]
        cases = []
        for case in p['cases']:
            if case['id'] in BY_CASE:
                raise ValueError(f"Duplicate scenario {case['id']}")
            BY_CASE[case['id']] = (p, case, rules, title)
            cases.append({k:v for k,v in case.items() if k in ('id', 'name', 'brief', 'incidents', 'metric', 'evidence')}
                         | {'load':rules.workload(p['id'],case)})
        choices = [dict(label=c['label'], options=[o['name'] for o in c['options']])
                   for c in p['choices']]
        lessons.append({**p, 'cases': cases, 'choices': choices})
    LESSONS[track] = dict(name=title, patterns=lessons)


math_questions = load(TRACKS['machine-learning'][1], 'math_questions')
MATH_BY_ID = {item['id']: item for topic in math_questions.TOPICS for item in topic['cases']}
LESSONS['machine-learning']['math'] = math_questions.public_topics()
