"""The 7-day game: look at the dogs, listen for clues, choose whom to visit, then decide: play, swab or stay home.

Everything here reads what the player can see or has heard, except choices() at the very end.
"""
from collections import Counter
from random import Random

LOW = ('sleepy', 'picky')             # SOURCED: lethargy and less appetite are signs of flu (AVMA)
# ASSUMED: a healthy dog has a low mood on about 13% of days, so about 4 dogs a morning. A clue, never proof.
MOODS = dict(playful=.54, door=.2, cuddly=.18, sleepy=.04, picky=.04)
LOW_ILL, LOW_OTHER = .7, .4           # ASSUMED: chance with flu from the day before the cough, and with another cough
LOW_STAYS = .4                        # ASSUMED: chance that a low mood lasts another day
MISSES = (2, .5)                      # ASSUMED: days after a visit, and the chance that the dog misses the player
FORGET = dict(daycare=.1, park=.4)    # ASSUMED: names an owner does not remember
PAW_DAYS, PAWS = 7, 3                 # days that count, and the most paw prints shown
CALLS = 6                             # dogs that call for a visit in the morning
NIGHTS = 2                            # SIMPLIFIED: after 2 nights at home the swab is always right. Real tests can miss some
PLAY_TRUST, HOME_TRUST = 2, 2         # ASSUMED: gained once per dog, lost per healthy-looking dog at home each day
FEW_NEW, HAPPY = 1, 5                 # for the second and the third star


def feel(dog):
    """How the dog feels this morning. Its own dice, so moods do not change the outbreak.

    A dog that is infected without signs, or whose signs have not started, is like a healthy one."""
    m = dog.model
    r = Random(f'{m.seed_used}/{dog.n}/{m.day}/mood')
    roll, some = r.random(), r.choices(list(MOODS), MOODS.values())[0]
    coughed, dog.coughed = dog.coughed, dog.coughing()
    dog.mood_was = dog.mood
    gone = None if dog.visited is None else m.day - dog.visited
    flu = dog.onset is not None and -1 <= m.day - dog.onset <= 10
    if (flu or dog.coughing()) and roll < (LOW_ILL if flu else LOW_OTHER):
        dog.mood = r.choice(LOW)
    elif dog.coughing():
        dog.mood = 'cuddly'
    elif coughed:
        dog.mood = 'better'
    elif dog.mood in LOW and roll < LOW_STAYS:
        pass
    elif some in LOW:
        dog.mood = some
    elif dog.home_until is not None:
        dog.mood = 'bored'
    elif gone == 1:
        dog.mood = 'happy'
    elif gone is not None and gone >= MISSES[0] and roll > 1 - MISSES[1]:
        dog.mood = 'misses'
    else:
        dog.mood = some


def sick(m):
    """Dogs the player knows are sick."""
    return {d.n for d in m.dogs if d.confirmed() or d.coughing()}


def paws(m):
    """For each dog: on how many of the last days an owner said that it was with a dog that is now known to be sick."""
    ill, days = sick(m), {d.n: set() for d in m.dogs}
    for d in m.dogs:
        for day, _, met in d.report['log'] if d.report else ():
            if m.day - day < PAW_DAYS:
                for n in met:
                    if d.n in ill:
                        days[n].add(day)
                    if n in ill:
                        days[d.n].add(day)
    return {n: min(PAWS, len(x)) for n, x in days.items()}


def certain(dog):
    """Would a swab taken today be always right?"""
    return dog.home_since is not None and dog.model.day - dog.home_since >= NIGHTS


def cleared(dog):
    """A swab after 2 nights at home found nothing, and the dog is still at home."""
    return (dog.home_since is not None and bool(dog.tests) and not dog.tests[-1][1]
            and dog.tests[-1][0] >= dog.home_since + NIGHTS)


def can(m, d):
    """What the player can do with this dog now, and what it costs. A visit comes first."""
    if d.dead:
        return {}
    out = {} if d.visited == m.day else dict(visit=1)
    away = d.severe
    if d.home_until is not None and cleared(d) and not away:
        out['play'] = 0                 # straight from the morning envelope
    if d.visited == m.day:
        swabbed = d.sample is not None  # today: play, swab or stay home. A dog back from the ward stays home
        played = d.choice == 'play' and d.choice_day == m.day
        if not away and not d.confirmed() and not swabbed and (d.home_since is not None or d.home_until is None and d.choice != 'play'):
            out['play'] = 0
        if not away and d.home_until is None:
            out['home'] = 0
        if not swabbed and not played and not d.confirmed():
            out['test'] = 1
        if m.can_vaccinate(d):
            out['vaccinate'] = 1
    return {k: v for k, v in out.items() if v <= m.hours}


def calls(s):
    """Dogs that call for a visit this morning: [dog, why]. Different reasons before more of the same."""
    dogs = [d for d in s['dogs'] if d['place'] not in ('ward', 'gone')]
    positive = lambda d: any(result for _, result in d['tests'])
    home = lambda d: d['until'] is not None
    done = lambda d: positive(d) or d['waiting'] or d['cough'] is not None and home(d) and any(t >= d['cough'] for t, _ in d['tests'])
    groups = dict(
        out=[d for d in dogs if positive(d) and not home(d)],
        coughs=[d for d in dogs if d['cough'] is not None and not done(d)],
        ready=[d for d in dogs if d['certain'] and not done(d) and not d['cleared']],
        paws=sorted((d for d in dogs if d['paws'] and not done(d) and not home(d)), key=lambda d: -d['paws']),
        low=[d for d in dogs if d['mood'] in LOW and not done(d) and not home(d)],
        misses=[d for d in dogs if d['mood'] == 'misses'],
        door=[d for d in dogs if d['mood'] in ('door', 'cuddly') and d['cough'] is None and not home(d)])
    found = {}
    for _ in range(CALLS):
        for why, group in groups.items():
            group = [d for d in group if d['id'] not in found]
            if group and len(found) < CALLS:
                pick = group[0] if why in ('out', 'coughs', 'ready', 'paws') else group[s['day'] * 7 % len(group)]
                found[pick['id']] = why
    return [[n, why] for n, why in found.items()]


def effect(m):
    """One small thing this morning that follows from an earlier choice: (what, dog, day of the choice, playmates).

    Only things the player can see now. Which dog is told does not depend on hidden infections."""
    yesterday = m.day - 1
    log = lambda d, day: next((met for t, _, met in d.log if t == day), [])   # only names the owner remembers
    new_cough = lambda d: d.cough_day() == m.day
    result = lambda d: d.tests and d.tests[-1][0] == yesterday and d.sampled_by_player
    groups = [
        ('found', [d for d in m.dogs if result(d) and d.tests[-1][1]]),
        ('home_coughs', [d for d in m.dogs if new_cough(d) and d.home_until is not None and d.choice == 'home']),
        ('play_coughs', [d for d in m.dogs if new_cough(d) and d.choice == 'play']),
        ('cleared', [d for d in m.dogs if result(d) and cleared(d)]),
        ('early', [d for d in m.dogs if result(d) and not d.tests[-1][1] and yesterday in d.early and not d.sampled_coughing]),
        ('unsure', [d for d in m.dogs if result(d) and not d.tests[-1][1] and yesterday in d.early and d.sampled_coughing]),
        ('played', [d for d in m.dogs if d.choice == 'play' and d.choice_day == yesterday
                    and not d.coughing() and d.mood not in LOW and d.home_until is None]),
        ('at_home', [d for d in m.dogs if d.choice == 'home' and d.choice_day == yesterday and d.home_until is not None]),
        ('visited', [d for d in m.dogs if d.visited == yesterday])]
    for what, group in groups:
        group = [d for d in group if d.place not in ('ward', 'gone')]
        if group:
            d = Random(f'{m.seed_used}/{m.day}/effect').choice(group)
            mates = []
            if what in ('found', 'play_coughs', 'played') and d.log:
                ill = sick(m)
                for t in range(m.day - 1, m.day - (2 if what == 'played' else 4), -1):
                    mates += [n for n in log(d, t) if n not in mates and n not in ill]
            day = d.choice_day if what in ('home_coughs', 'play_coughs', 'played', 'at_home') else yesterday
            return what, d.n, day, mates[:2]
    return None


def stars(m, new):
    """Three separate stars: the win, few new infections, and healthy dogs that could play."""
    happy = sum(d.sent_out and d.infected is None for d in m.dogs)
    won = m.over == 'contained'
    return dict(won=won, few=won and new <= FEW_NEW, happy=won and happy >= HAPPY), happy


def choices(m, rel):
    """At the end: up to 3 decisions, what the player knew then, and what was true.

    fair: the clues of that day supported the choice, whatever came of it."""
    told = []
    for day, n, what, prints, looked_ill, sure in m.choices:
        d = m.dogs[n]
        ill = d.infected is not None and d.infected <= day
        # A decision counts from that evening until the next one for the same dog
        until = min((c[0] for c in m.choices if c[1] == n and c[0] > day), default=m.day)
        passed = sum(o.source is d and day < o.infected <= until for o in m.dogs)
        suspect = looked_ill or prints >= 2
        told.append(dict(day=rel(day), dog=n, what=what, paws=prints, looked_ill=looked_ill, infected=ill, passed=passed,
                         fair=suspect if what == 'home' else sure or not suspect))
    # The telling ones first: a sick dog kept in, a sick dog that went out, a healthy dog that could play
    order = [lambda c: c['what'] == 'home' and c['infected'], lambda c: c['what'] == 'play' and c['infected'],
             lambda c: c['what'] == 'play' and not c['infected'], lambda c: c['what'] == 'home']
    picked = []
    for _ in range(3):
        for test in order:
            c = next((c for c in told if test(c) and c['dog'] not in [p['dog'] for p in picked]), None)
            if c and len(picked) < 3:
                picked.append(c)
    return sorted(picked, key=lambda c: c['day'])


def hint(s):
    """The next sensible step: finish with the dogs visited today, then choose whom to visit."""
    step = lambda action, target, why: dict(action=action, target=target, why=why)
    dogs = [d for d in s['dogs'] if d['place'] not in ('ward', 'gone')]
    positive = lambda d: any(result for _, result in d['tests'])
    home = lambda d: d['until'] is not None
    flu = lambda d: bool(d['exam']) and d['exam']['reading'] == 'flu' and s['day'] - d['exam']['day'] < 3
    # It acts unlike itself. Hiding is normal for a shy dog
    odd = lambda d: bool(d['exam']) and d['exam']['day'] == s['day'] and (
        d['exam']['sign'] in ('still', 'no_treat') or d['exam']['sign'] == 'hides' and d['social'] > 1)
    # Swabbed after 2 nights at home, or sent out only lately: other dogs come first
    fresh = lambda d: any(t not in d['early'] for t, _ in d['tests']) or bool(d['report']) and s['day'] - d['report']['day'] < 2
    swabbed = lambda d: any(d['cough'] is None or t >= d['cough'] for t, _ in d['tests'])
    for d in dogs:                      # letting a dog out is free
        if d['cleared'] and 'play' in d['can']:
            return step('play', d['id'], 'cleared')
    for d in dogs:
        if not d['visited']:
            continue
        ill = positive(d) or d['cough'] is not None or flu(d) or odd(d)
        if 'home' in d['can'] and d['choice_today'] is None and (ill or d['paws'] >= 2 and s['trust'] > 30):
            return step('home', d['id'], 'out' if positive(d) else 'coughs' if d['cough'] is not None else 'fever' if flu(d) else 'sign' if odd(d) else 'paws')
        if 'test' in d['can'] and (d['certain'] or d['cough'] is not None and not swabbed(d) or d['paws'] == 1 and not d['tests'] and not home(d)):
            return step('test', d['id'], 'ready' if d['certain'] else 'coughs' if d['cough'] is not None else 'paws')
        if 'play' in d['can'] and not home(d) and not ill and d['paws'] < 2 and d['choice_today'] is None:
            return step('play', d['id'], 'well')
    new = [d for d in dogs if 'visit' in d['can']]
    low = lambda d: d['mood'] in LOW
    groups = [([d for d in new if positive(d) and not home(d)], 'out'),
              ([d for d in new if d['cough'] is not None and not home(d)], 'coughs'),   # at home it is safe
              # A healthy-looking dog should not stay at home longer than needed
              ([d for d in new if d['certain'] and d['cough'] is None and not positive(d) and not d['waiting'] and not d['cleared']
                and s['hours'] > 1], 'ready'),
              (sorted((d for d in new if not home(d) and not positive(d) and not d['waiting'] and not fresh(d)
                       and (d['paws'] > (0 if not d['choice'] else 1) or low(d))),
                      key=lambda d: (-d['paws'] - low(d), bool(d['choice']), -d['social'])), None),
              (sorted((d for d in new if not home(d) and not positive(d) and not d['waiting'] and not d['choice']),
                      key=lambda d: -d['social']), 'unchecked')]
    for group, why in groups:
        if group:
            d = group[0]
            return step('visit', d['id'], why or ('paws' if d['paws'] else 'mood'))
    return step('next', None, 'silent' if s['hours'] else 'hours')
