def validate(pattern, data):
    if not isinstance(data, dict):
        return False
    size = data.get('size')
    picks = data.get('picks')
    sizing = pattern['sizing']
    return (type(size) is int and sizing['min'] <= size <= sizing['max']
            and type(data.get('surge')) is bool
            and ('values' not in sizing or size in sizing['values'])
            and not (pattern['id'] == 'ann' and data['surge'])
            and not (sizing['label'] == 'Rollout' and data['surge'])
            and isinstance(picks, list) and len(picks) == len(pattern['choices'])
            and all(type(i) is int and 0 <= i < len(c['options'])
                    for i, c in zip(picks, pattern['choices'])))


def review(pattern, case, data, rules):
    numbers = rules.capacity(pattern['id'], case, data['size'], data['surge'])
    checks = []
    for choice, selected, target in zip(pattern['choices'], data['picks'], case['targets']):
        options = choice['options']
        checks.append(dict(label=choice['label'], fits=selected == target,
                           selected=options[selected], suggested=options[target]))
    return dict(capacity=numbers, checks=checks, followup=case['followup'])
