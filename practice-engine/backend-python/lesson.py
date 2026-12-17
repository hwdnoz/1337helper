def case(slug, name, brief, peak, limit, targets, twist):
    return dict(id=slug, name=name, brief=brief, peak=peak, limit=limit,
                targets=targets, followup=twist)


def choice(label, first, second):
    # The short name labels the diagram. The explanation is shown during review.
    return dict(label=label, options=[dict(name=n, reason=r) for n, r in (first, second)])


def pattern(slug, name, idea, steps, nodes, sizing, choices, quiz, cases):
    label, unit, start, end, initial, hint = sizing
    return dict(id=slug, name=name, idea=idea, steps=steps, nodes=nodes,
                sizing=dict(label=label, unit=unit, min=start, max=end, initial=initial, hint=hint),
                choices=choices, quiz=quiz, cases=cases)
