"""Sea lion hospital: a hidden leptospirosis problem in one small rescue center. A 3-day trial.

Mesa decides everything here. The page only shows state() and sends actions.
SOURCED facts are listed in ../CONTRACT.md. Every number in RULES is ASSUMED, chosen so that
three days are enough to play, and is meant to be changed.
"""
import mesa

RULES = dict(
    days=3, hours=7, trust=50,
    pool=5, iso=3, pen=2,           # places: shared pool, isolation, and the going-home pen
    cast=('lepto', 'hidden', 'algae', 'hungry', 'hungry'),  # hidden: algae or hungry, and it also carries lepto
    first=3, later=(2, 0),          # animals on the beach on day 1, and how many more on days 2 and 3
    care=dict(lepto=1, algae=1, hungry=1),  # right treatments until an animal looks well. More in a longer game
    clear=.5,                       # chance per night that the bacteria are gone, once it had all its antibiotics
    catch=.25, catch_clean=.1,      # chance per night to catch lepto in the shared pool, and when the water was changed that day
    gear=1,                         # extra hours for the first visit to isolation each day
    waiting=3, home=4, caught=4, back=6,  # trust: a night on the beach, sent home, infected here, came back ill
    stars=2)                        # animals free of lepto, at home or ready to go, for the third star
CLUES = dict(folds=dict(lepto=.9, algae=.05, hungry=.05),   # flippers folded over the belly
             drinks=dict(lepto=.7, algae=.1, hungry=.1),
             bobs=dict(lepto=.05, algae=.9, hungry=.03),    # head bobbing, trembling
             thin=dict(lepto=.3, algae=.2, hungry=.95))
NAMES = ('Pepper', 'Olive', 'Kelp', 'Captain', 'Pearl', 'Sandy', 'Finley', 'Marina', 'Tuna', 'Shelly')
COST = dict(admit=1, lepto=1, algae=1, hungry=1, test=1, clean=1, pool=0, iso=0, pen=0, release=0)


class SeaLion(mesa.Agent):
    def __init__(self, model, name, kind):
        super().__init__(model)
        r = model.random
        self.name = name
        self.hidden = kind == 'hidden'
        self.cause = r.choice(('algae', 'hungry')) if self.hidden else kind
        self.sheds = self.hidden or kind == 'lepto'
        self.first_cause, self.brought = self.cause, self.sheds
        self.bold = r.random() < .5   # comes close, or keeps away. Only for the page
        self.place, self.ill, self.clues = 'beach', True, None
        self.cared = self.doses = 0   # right treatments, antibiotic treatments
        self.cared_today = self.last_care = self.test = None
        self.infected = None          # day it caught lepto in the pool
        self.brewing = 0              # nights until it looks ill
        self.sample = None            # result that comes tomorrow morning
        self.fresh = False            # not in the shared pool since the day of the last test
        self.pool_day = 0             # last day it was in the shared pool, also for a moment
        self.left = None              # day it was sent home
        self.returned = False

    def look(self):
        """What the vet sees up close."""
        self.clues = [c for c, chance in CLUES.items() if self.random.random() < chance[self.cause]] or ['quiet']

    def view(self, over):
        here = self.place in ('pool', 'iso', 'pen')
        v = dict(id=self.unique_id, name=self.name, bold=self.bold, place=self.place, ill=self.ill,
                 clues=self.clues, last_care=self.last_care, test=self.test, waiting=self.sample is not None, fresh=self.fresh, returned=self.returned,
                 left=self.left, can=self.model.can(self) if not over else [], cared_today=here and bool(self.cared_today))
        if over:
            v['truth'] = dict(cause=self.first_cause, hidden=self.hidden, brought=self.brought,
                              infected=self.infected, sheds=self.sheds or self.brewing > 0)
        return v


class Hospital(mesa.Model):
    def __init__(self, seed, **rules):
        super().__init__(rng=seed)
        self.seed_used, self.rules = seed, RULES | rules
        p = self.rules
        self.day, self.hours, self.trust, self.over = 1, p['hours'], p['trust'], None
        self.dirty = self.geared = False
        self.cleaned = None           # day of the last clean
        self.news = []
        kinds = list(p['cast'])
        while True:                   # day 1 always has one sick with lepto
            self.random.shuffle(kinds)
            if 'lepto' in kinds[:p['first']]:
                break
        names = self.random.sample(NAMES, len(kinds))
        self.coming = list(zip(names, kinds))
        self.arrive(p['first'])
        self.news = []

    def arrive(self, n):
        for name, kind in self.coming[:n]:
            self.news.append(dict(what='arrived', id=SeaLion(self, name, kind).unique_id))
        self.coming = self.coming[n:]

    def at(self, *places):
        return [a for a in self.agents if a.place in places]

    def homeless(self):
        """Animals that need another place before the night: on the exam table, or in the pen without a right to it."""
        return self.at('exam') + [a for a in self.at('pen') if not self.may_wait(a)]

    def may_wait(self, a):
        """The pen is for an animal that looks well and waits for a result, or has a clean one."""
        return not a.ill and (a.sample is not None or bool(a.test) and not a.test['positive'])

    def price(self, action, animal=None):
        """Hours an action takes now."""
        gear = self.rules['gear'] if action in ('lepto', 'algae', 'hungry', 'test') and animal.place == 'iso' and not self.geared else 0
        return COST[action] + gear

    def can(self, a):
        """Actions the page may offer for one animal. Hours are checked too."""
        p, out = self.rules, []
        if a.place == 'beach':
            out = ['admit'] if len(self.at('pool', 'iso', 'exam', 'pen')) < p['pool'] + p['iso'] else []
        elif a.place != 'sea':
            out = [x for x in ('pool', 'iso') if x != a.place and len(self.at(x)) < p[x]]
            if a.place != 'pen' and len(self.at('pen')) < p['pen'] and not a.ill and a.sample is not None:
                out.append('pen')
            if a.place in ('pool', 'iso'):
                out += [] if a.cared_today else ['lepto', 'algae', 'hungry']
                out += ['test'] if a.sample is None else []
            out += [] if a.ill or a.place == 'exam' else ['release']
        return [x for x in out if self.price(x, a) <= self.hours]

    def act(self, action, target=None):
        if self.over:
            raise ValueError('over')
        if action == 'clean':
            if self.hours < COST['clean']:
                raise ValueError('hours')
            self.hours -= COST['clean']
            self.dirty, self.cleaned = False, self.day
            return
        a = next((a for a in self.agents if a.unique_id == target), None)
        if a is None or action not in self.can(a):
            raise ValueError(action)
        self.hours -= self.price(action, a)
        if a.place == 'iso' and action in ('lepto', 'algae', 'hungry', 'test'):
            self.geared = True
        if action == 'admit':
            a.place = 'exam'
            a.look()
        elif action in ('pool', 'iso', 'pen'):
            a.place = action
            if action == 'pool':
                a.pool_day, a.fresh = self.day, False
        elif action == 'test':
            a.sample, a.test, a.fresh = a.sheds or a.brewing > 0, None, True
        elif action == 'release':
            a.place, a.left, a.sample = 'sea', self.day, None
            self.trust += self.rules['home']
        else:
            self.care(a, action)

    def care(self, a, kind):
        a.cared_today = True
        a.doses += kind == 'lepto'
        helped = None if not a.ill else kind == a.cause
        if helped:
            a.cared += 1
            a.ill = a.cared < self.rules['care'][a.cause]
        a.last_care = dict(day=self.day, kind=kind, helped=helped)

    def step(self):
        """The night, then the next morning."""
        if self.over:
            raise ValueError('over')
        if self.homeless():
            raise ValueError('homeless')
        p, r, self.news = self.rules, self.random.random, []
        for a in self.at('pool'):
            a.pool_day = self.day
        pool = [a for a in self.agents if a.pool_day == self.day and a.place != 'sea']
        spreads = any(a.sheds for a in pool)
        catch = p['catch'] if self.dirty or spreads and self.cleaned != self.day else p['catch_clean'] if spreads else 0
        self.dirty = self.dirty or spreads and self.cleaned != self.day
        for a in self.agents:         # caught on an earlier night: now it shows
            if a.brewing:
                a.brewing = 0
                a.sheds = a.ill = True
                a.cause, a.cared, a.doses = 'lepto', 0, 0
                if a.place != 'sea':
                    a.look()
                    self.trust -= p['caught']
                    self.news.append(dict(what='sick', id=a.unique_id))
        for a in pool:
            a.fresh = False
            if not a.sheds and r() < catch:
                a.brewing, a.infected = 1, self.day
        for a in self.agents:
            if a.sheds and a.doses >= p['care']['lepto'] and a.place != 'sea' and r() < p['clear']:
                a.sheds = False
            if a.place == 'beach':
                self.trust -= p['waiting']
                self.news.append(dict(what='waited', id=a.unique_id))
            if a.place == 'sea' and a.sheds and self.day > a.left:
                a.place, a.ill, a.returned, a.cause = 'beach', True, True, 'lepto'
                a.cared = a.doses = 0
                a.clues = a.test = None
                self.trust -= p['back']
                self.news.append(dict(what='back', id=a.unique_id))
            a.cared_today = None
            if a.sample is not None:
                a.test, a.sample = dict(day=self.day, positive=a.sample), None
                self.news.append(dict(what='result', id=a.unique_id))
        self.trust = max(0, self.trust)
        self.hours, self.geared = p['hours'], False
        if self.trust == 0:
            self.over = 'trust'
        elif self.day == p['days']:
            self.over = 'end'
        else:
            self.day += 1
            self.arrive(p['later'][self.day - 2] if self.day - 2 < len(p['later']) else 0)

    def result(self):
        """Loose: animals that can still spread lepto on the beach, in the shared pool or in the sea."""
        sick = lambda a: a.sheds or a.brewing > 0
        loose = [a.unique_id for a in self.at('beach', 'pool', 'sea') if sick(a)]
        caught = [a.unique_id for a in self.agents if a.infected]
        safe = [a.unique_id for a in self.at('sea') if not sick(a)]
        ready = [a.unique_id for a in self.at('pen') if self.may_wait(a) and not sick(a)]  # its clean result came this last morning
        won = self.over == 'end' and not loose
        return dict(won=won, loose=loose, caught=caught, safe=safe, ready=ready,
                    treating=[a.unique_id for a in self.at('iso', 'pen') if sick(a)],
                    stars=[won, won and not caught, won and len(safe) + len(ready) >= self.rules['stars']])

    def hint(self):
        """One good next step, from what the player can see. Never uses hidden facts."""
        def suspect(a):
            return a.test['positive'] if a.test else bool({'folds', 'drinks'} & set(a.clues or ()))

        def kind(a):
            if a.test and a.test['positive'] and not a.ill:
                return 'lepto'
            order = [k for k, c in (('lepto', 'folds'), ('algae', 'bobs'), ('lepto', 'drinks'), ('hungry', 'thin')) if c in a.clues] or ['hungry']
            failed = a.last_care and a.last_care['helped'] is False and a.last_care['kind']
            return next((k for k in order + ['hungry', 'algae', 'lepto'] if k != failed), 'lepto')

        last = self.day == self.rules['days']
        here = self.at('pool', 'iso')
        doubt = any(a.test and a.test['positive'] and a.pool_day for a in self.agents)  # a carrier was in the shared pool
        clean = lambda a: bool(a.test) and not a.test['positive'] and (a.fresh or not doubt)
        done = lambda a: a.doses >= self.rules['care']['lepto']
        ideas = []
        for a in self.homeless():
            first = 'iso' if suspect(a) or last and not a.test else 'pool'
            ideas += [(first, a, 'suspect' if suspect(a) else 'looks_clear'), ('pool', a, 'full'), ('iso', a, 'full')]
        ideas += [('iso', a, 'suspect') for a in here if a.place == 'pool' and suspect(a)]
        ideas += [('release', a, 'negative') for a in self.at('pool', 'iso', 'pen')
                  if not a.ill and clean(a)]
        ideas += [('pen', a, 'result_soon') for a in here if a.sample is not None]
        ideas += [('admit', a, 'waiting') for a in self.at('beach')]
        if self.positive_in_pool():
            ideas.append(('clean', None, 'positive_in_pool'))
        ideas += [(kind(a), a, 'treat') for a in sorted(here, key=lambda a: a.place == 'iso')
                  if a.ill or a.test and a.test['positive'] and not done(a)]
        if last:                      # nobody unknown stays in the shared pool: isolation, or a test and then the pen
            ideas += [(x, a, 'unknown') for a in self.at('pool') if not clean(a) for x in ('iso', 'test')]
        else:
            ideas += [('test', a, 'before_sea') for a in sorted(here, key=lambda a: a.place == 'iso')
                      if not a.ill and (not done(a) or a.last_care['day'] < self.day)
                      and not (a.test and (a.test['day'] == self.day - 1 and a.test['positive'] and not done(a) or clean(a)))]
        for action, a, why in ideas:
            if a is None and self.hours >= COST[action] or a is not None and action in self.can(a):
                return dict(action=action, target=a and a.unique_id, why=why)
        return dict(action='next', target=None, why='done')

    def positive_in_pool(self):
        """A test found lepto in an animal that was in the shared pool, and the water was not changed since."""
        return any(a.test and a.test['positive'] and a.pool_day and (self.cleaned or 0) <= a.pool_day for a in self.agents)

    def state(self):
        p = self.rules
        s = dict(seed=self.seed_used, day=self.day, days=p['days'], hours=self.hours, hours_max=p['hours'],
                 trust=self.trust, over=self.over, room=dict(pool=p['pool'], iso=p['iso'], pen=p['pen']), geared=self.geared,
                 cost=COST | dict(gear=p['gear']), cleaned=self.cleaned, can_clean=not self.over and self.hours >= COST['clean'],
                 news=self.news, homeless=[a.unique_id for a in self.homeless()], animals=[a.view(bool(self.over)) for a in self.agents], hint=None if self.over else self.hint())
        if self.over:
            s['result'] = self.result()
        return s
