"""One sensible next step for a player who is stuck.

It reads only the visible state, so it cannot give away a hidden infection. It can be wrong,
just like a real investigator who knows the same things.
"""
from collections import Counter

from . import week

RETEST = 3      # ASSUMED: days before a dog with a negative test is worth testing again
SHOT_DAY = 3    # ASSUMED: the first days are for the outbreak
LOW_TRUST = 20  # ASSUMED: time to give the owners some relief


def hint(s):
    """The action, its target, and a short code for the reason."""
    if s['over']:
        return None
    if not s['places']:
        return week.hint(s)
    dogs, cost, rules = s['dogs'], s['cost'], s['rules']

    def step(action, target, why):
        return dict(action=action, target=target, why=why)

    def can(action):
        return s['hours'] >= cost[action]

    confirmed = [d for d in dogs if any(positive for _, positive in d['tests'])]
    free = [d for d in dogs if d['until'] is None and d['place'] not in ('ward', 'gone')]
    # A cough with a negative test after it began is probably something else
    coughing = [d for d in dogs if d['cough'] is not None and d['place'] != 'gone' and d not in confirmed
                and not any(day >= d['cough'] for day, _ in d['tests'])]
    named = Counter(n for d in confirmed if d['report'] for _, _, met in d['report']['log'] for n in met)
    contacts = [dogs[n] for n, _ in named.most_common() if dogs[n] in free and dogs[n] not in confirmed]

    if can('isolate'):
        for group, why in ((confirmed, 'out'), (coughing, 'coughs')):
            for d in group:
                if d in free:
                    return step('isolate', d['id'], why)
    if can('ask'):
        for d in confirmed:
            if not d['report'] and d['place'] != 'gone':
                return step('ask', d['id'], 'quiet')
    for d in dogs:
        if d['cleared'] and d['cough'] is None and d['place'] not in ('ward', 'gone'):
            return step('release', d['id'], 'cleared')
    ready = lambda group: [d for d in group if not d['waiting']]
    table = s['table']
    dirty = table and table['sick'] and s['hours'] > table['cost']  # clean before the next dog that looks well
    for d in ready(coughing):  # before the rules: the result takes a day, and it opens the next clue
        if can('exam') and (not d['exam'] or d['exam']['day'] < s['day']) and s['hours'] >= cost['test']:
            return step('exam', d['id'], 'coughs')  # first look, then swab
        if s['hours'] >= d['test_cost']:
            return step('test', d['id'], 'coughs')
    if can('clinic') and rules['clinic'] == 'open':
        return step('clinic', 'car', 'places')
    if can('daycare'):
        if rules['daycare'] != 'open' and s['trust'] <= LOW_TRUST:
            return step('daycare', 'open', 'trust')
        if rules['daycare'] == 'open' and s['trust'] > 2 * LOW_TRUST:
            return step('daycare', 'groups', 'places')
    # Dogs that met a confirmed dog stay home for two nights, then a swab can let them out
    kept = [d for d in ready(dogs) if d['home'] is not None and d['place'] == 'home' and d not in confirmed and d['cough'] is None
            and s['day'] - d['home'] >= 2]
    for d in kept:
        if s['hours'] >= d['test_cost']:
            return step('clean', None, 'table') if dirty else step('test', d['id'], 'ready')
    if can('isolate') and s['trust'] > 2 * LOW_TRUST:
        for d in contacts:
            if not any(s['day'] - day < RETEST for day, _ in d['tests']):
                return step('isolate', d['id'], 'linked')
    if can('test'):
        if dirty:
            return step('clean', None, 'table')
        never = lambda group: [d for d in ready(group) if not d['tests']]
        older = [d for d in ready(contacts) if d['tests'] and s['day'] - d['tests'][-1][0] >= RETEST]
        others = sorted(never(free), key=lambda d: -d['social'])
        if not never(contacts) and s['day'] >= SHOT_DAY and not any(d['shot'] for d in dogs):  # once a game
            for d in others:
                if d['can_shot'] and d not in contacts:
                    return step('vaccinate', d['id'], 'prevent')
        for group, why in ((never(contacts), 'linked'), (older, 'again'), (others, 'unchecked')):
            if group:
                return step('test', group[0]['id'], why)
    return step('next', None, 'silent' if s['hours'] else 'hours')
