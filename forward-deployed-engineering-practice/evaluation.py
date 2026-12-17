"""A fictional pilot expands only if it meets its agreed KPI and hard stop."""
def workload(kind, case):
    return [('Observed (%)', case['peak']), ('Target (%)', case['limit'])]


def capacity(kind, case, size, surge):
    passes = case['peak'] >= case['limit'] and case['incidents'] == 0
    decision = 'Expand one cohort' if passes else 'Hold expansion'
    reason = (f"{case['metric']} reached {case['peak']}% against a {case['limit']}% target. "
              f"Critical incidents recorded: {case['incidents']}.")
    if case['incidents']:
        advice = 'The hard stop overrides the business metric. Investigate the incident, fix the cause and repeat the affected evaluation.'
    elif not passes:
        advice = 'The pilot missed the agreed threshold. Look at failed cases with the owner and retest a change before expanding.'
    else:
        advice = 'The agreed conditions are met. Confirm sample quality and sign-off, then monitor the next cohort with a rollback owner.'
    return dict(label=decision, fits=bool(size) == passes, reason=reason, advice=advice)
