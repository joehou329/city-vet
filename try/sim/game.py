"""City vet investigator: a hidden canine flu (H3N2) outbreak in one small neighborhood.

SOURCED values come from the pages listed in ../README.md. ASSUMED values were chosen
so the game plays well. They are not measurements. Any number without a label is ASSUMED too.
"""
from collections import Counter
from random import Random

import mesa

from . import week
from .hint import hint

DAYS = 14
GRADES = (.5, .7, .85)                # ASSUMED: share of new infections avoided. Luck alone often reaches .3
CLEAR_DAYS = 2                        # days with no dog able to spread it freely = contained
WEEK_COST = dict(visit=1, play=0, home=0, test=1, vaccinate=1)
COST = dict(ask=0, exam=1, test=2, vaccinate=1, isolate=1, release=0, clean=1, daycare=1, park=1, clinic=1)
RULES = dict(daycare=('open', 'groups', 'closed'), park=('open', 'closed'), clinic=('open', 'car'))
UPSET = dict(daycare=dict(open=0, groups=3, closed=7), park=dict(open=0, closed=4),
             clinic=dict(open=0, car=0))  # ASSUMED: trust lost per day
EXAM_SAVES = 1                        # ASSUMED: hours saved when the swab is taken in the same visit as the exam
EXAM_COUNTS = 3                       # ASSUMED: days for which owners accept a fever as a reason to isolate
SHOTS_BADGE = 3                       # ASSUMED: first doses for the badge
UPSET_HEALTHY, UPSET_LINKED = 8, 2    # ASSUMED: trust lost by isolating a dog that looks well
# What a level changes. All ASSUMED and chosen for play. SOURCED values are the same on every level.
# healthy: trust lost by isolating a dog that looks well. More on short, where blind isolation would often win.
# home: trust lost per day for each dog that looks well and has to stay home.
# table: chance that a dog catches the virus from the clinic table or the vet's hands, per contagious dog before it.
#        The same as a close contact in the waiting room, so that cleaning matters. Not a measurement.
# loose: trust lost per day for each dog with a positive swab that is not kept at home.
# spread: how easily a contact infects. opening: fewest and most infected dogs when the player arrives.
# week: the 7-day rules in week.py. The game runs all days and is judged at the end. No place rules, and no dog dies.
LEVELS = dict(short=dict(days=7, hours=6, week=True, test=1, groups=2, spread=.4, opening=(3, 3), healthy=0),
              easy=dict(days=DAYS, hours=8, test=1, groups=2, spread=.6, opening=(5, 9), healthy=UPSET_HEALTHY, loose=5, home=1, table=0),
              hard=dict(days=DAYS, hours=7, test=2, groups=3, spread=1, opening=(4, 9), healthy=UPSET_HEALTHY, loose=8, home=1, table=.17))
NEXT_RUNS, NEXT_DAYS, NEXT_START = 30, 28, 2  # ASSUMED: runs, days and first sick dogs of the next outbreak
NEXT_ENOUGH = 10                      # MEASURED: with fewer shots the whole neighborhood differs only by luck
TIRED, ALMOST = 30, 2                 # ASSUMED: trust that counts as worn out, and dogs still spreading that count as nearly done
CLINIC_END = 3                        # ASSUMED: dogs infected at the clinic that, with a third of the new ones, make it the story of a lost game
SHUT_DAYS = 3                         # days of closing that the end compares with doing nothing
SHOT_TRUST = 2                        # ASSUMED: owners are glad that their dog is safer next time
HOME_DAYS = 2                         # ASSUMED: owners accept this many days without complaint
TABLE_DAYS = 2                        # SOURCED: up to 48 hours on surfaces
ISOLATE_SICK, ISOLATE_EXPOSED = 28, 14  # SOURCED: LA County, March 2026

SIGNS = .8                            # SOURCED: AVMA, about 20% show no signs
SIGNS_VAX = .4                        # ASSUMED: vaccine makes illness milder
INCUBATION = (2, 3, 3, 3, 4, 4, 5, 6, 8)  # SOURCED range 2-8 days (AVMA), ASSUMED weights
COUGH = (10, 21)                      # SOURCED: AVMA
SEVERE = .15                          # SOURCED range 10-20% (AVMA), before the age weight below
SEVERE_DEATH = .2                     # ASSUMED, overall fatality stays inside AVMA's 1-5%
VAX_SHED = .4                         # ASSUMED size. SOURCED: reduces shedding, does not block infection
NORMAL_TEMP = 102.5                   # SOURCED: Merck, a healthy dog has 99.5 to 102.5 F
FEVER = (103.4, 105)                  # SOURCED: often 104-105 F (AVMA), low-grade in mild cases (Cornell). Lower end ASSUMED
FEVER_DAYS = (-1, 5)                  # ASSUMED: from the day before the cough
# ASSUMED: chance of (fever, thick nose, runny nose). SOURCED: flu can bring fever and thick nasal discharge (AVMA),
# and an exam alone cannot tell it from other coughs (AVMA, Cornell).
FINDINGS = dict(flu=(.85, .6, .3), mild=(.4, .2, .4), other=(.08, .08, .4), well=(.01, .01, .06))
# What each breed does when it is well, in the order corgi, golden, border collie, poodle, dachshund, husky.
# SOURCED: short legs and a long body (AKC), heavy shedding (VCA), reserved with strangers (AKC standard),
# likely to bark (AKC), howls and "talks" (AKC). README has the links.
BREED_SIGNS = ('low', 'sheds', 'reserved', 'barks', 'low', 'howls')
CHANGES = ('still', 'no_treat')       # SOURCED: lethargy and less appetite are signs of flu (AVMA)
CHANGED = dict(flu=.7, mild=.35, other=.15, well=.04)  # ASSUMED: chance that a dog acts unlike itself
# SOURCED: with kennel cough a gentle touch on the throat easily sets off a cough (Merck).
THROAT = dict(cough=.8, well=.03)      # ASSUMED: chance of that, and that a flu cough does it as often
HIDES = .4                            # ASSUMED: a shy dog that is well hides this often
RIGHT_TRUST = 1                       # ASSUMED: owners like a vet who knows their dog
EYE_BADGE = 3                         # ASSUMED: right answers for the badge
BETA = dict(daycare=.3, park=.17, clinic=.17)  # ASSUMED: chance per close contact
MEET = dict(daycare=2.6, park=1.7, clinic=1.2)  # ASSUMED: close contacts started per visit
GROUPS = 4                            # ASSUMED: daycare rooms when dogs are split up
OTHER_COUGH = .007                    # ASSUMED: coughs per dog per day that are not flu

SAYS, NAMED, SEEN, LEADS = 3, 2, 2, 3  # days an owner talks about, names a day, dogs only described, leads shown at once
STORIES = ('toy', 'drawing', 'trick', 'treat', 'nap', 'song', 'mud')  # small happy moments, told by the page

NAMES = ('Mochi Biscuit Taco Luna Bear Pepper Waffle Olive Coco Rocky Maple Ziggy Nori Peanut Daisy Bruno '
         'Pickle Hazel Tofu Scout Poppy Gus Churro Willow Otis Bao Juniper Milo Ruby Cookie Finn Sesame '
         'Penny Atlas Clover Boba').split()


def shedding(age):
    """How contagious a dog is, by days since infection.

    SOURCED: peak on days 3-4 and shedding seen up to day 24 (Cornell). Shape ASSUMED."""
    if age < 1 or age > 24:
        return 0
    return {1: .3, 2: .7, 3: 1, 4: 1, 5: .9, 6: .7, 7: .6, 8: .5}.get(age, .25 if age < 15 else .08)


class Dog(mesa.Agent):
    def __init__(self, model, number):
        super().__init__(model)
        r = model.random
        self.n = number
        self.name = NAMES[number]
        self.breed = number % 6
        self.age = r.choices(('puppy', 'adult', 'senior'), (2, 6, 2))[0]
        self.social = r.choices((.5, 1, 1.7), (3, 4, 3))[0]
        self.vax = r.random() < .25
        self.daycare = r.choice((0, .75))
        self.park = r.uniform(.15, .55)
        self.travel = False
        # Hidden from the player until the end
        self.infected = self.source = self.where = self.onset = self.cough_end = None
        self.severe = self.dead = False
        self.cough_from = None
        self.loose = []                 # days it was out although the player knew it was sick
        self.other = None               # (first day, last day) of a cough that is not flu
        # What the player learns
        self.place = 'home'
        self.log = []                   # (day, place, contacts the owner can name)
        self.unnamed = []               # (day, place, a dog the owner saw but cannot name)
        self.home_until = self.home_since = None
        self.sample = None              # result waiting for the lab
        self.sampled_coughing = False
        self.coughing_swabs = []        # days
        self.tests = []
        self.report = None
        self.exam = None
        self.helped = None              # (day, action) of the player's last visit
        # Only used by the 7-day game
        self.visited = None             # day of the last visit
        self.mood = self.mood_was = 'playful'
        self.coughed = False            # was it coughing yesterday?
        self.choice = self.choice_day = None  # the player's last decision: play or home
        self.sent_out = False           # did the player ever send it to play?
        self.early = []                 # days of swabs that came too early to be sure
        self.sampled_by_player = False
        self.right = 0                  # right answers about how this dog acts
        self.shot = None                # day of the first vaccine dose given by the player

    def coughing(self):
        d = self.model.day
        flu = self.onset is not None and self.onset <= d <= self.cough_end
        return not self.dead and (flu or bool(self.other and self.other[0] <= d <= self.other[1]))

    def looks_sick(self):
        return self.coughing() or self.confirmed() or self.exam_days(EXAM_COUNTS) and self.exam['reading'] == 'flu'

    def confirmed(self):
        return any(positive for _, positive in self.tests)

    def exam_days(self, days=1):
        """Was the last exam in the last few days? 1 means today."""
        return self.exam is not None and self.model.day - self.exam['day'] < days

    def cough_day(self):
        """The first day of this cough. A flu cough that joins another cough does not show."""
        return self.cough_from if self.coughing() else None

    def findings(self):
        """What the player's hands, thermometer and stethoscope find today.

        A dog that never shows signs, or was infected only lately, is like a healthy one."""
        m = self.model
        r = Random(f'{m.seed_used}/{self.n}/{m.day}')  # its own dice: looking at a dog does not change the outbreak
        since = None if self.onset is None else m.day - self.onset
        kind = 'other' if self.coughing() else 'well'
        if since is not None and FEVER_DAYS[0] <= since <= COUGH[0]:
            kind = 'mild' if self.vax else 'flu'
            fever, thick, runny = FINDINGS[kind]
            if since > FEVER_DAYS[1]:
                fever = 0
            if since < 0:
                thick = 0
        else:
            fever, thick, runny = FINDINGS[kind]
        temp = round(r.uniform(*FEVER) if r.random() < fever else r.uniform(100.4, NORMAL_TEMP), 1)
        roll = r.random()
        nose = 'thick' if roll < thick else 'runny' if roll < thick + runny else 'clean'
        # ASSUMED: pneumonia can be heard two days before the dog needs the ward
        crackles = self.severe or since is not None and self.will_be_severe and 2 <= since <= 10
        reading = ('flu' if temp > NORMAL_TEMP or nose == 'thick' or crackles
                   else 'unclear' if nose == 'runny' or self.coughing() else 'normal')
        # How it acts. Hiding is normal for a shy dog and a change for one that plays with everyone.
        if r.random() < CHANGED['well' if since is not None and since < 0 else kind]:
            sign = r.choice(CHANGES + ('hides',) * (self.social > 1))
        else:
            sign = 'hides' if self.social < 1 and r.random() < HIDES else BREED_SIGNS[self.breed]
        throat = r.random() < THROAT['cough' if self.coughing() else 'well']
        chest = 'crackles' if crackles else 'throat' if throat else 'clear'
        if throat and reading == 'normal':
            reading = 'unclear'
        return dict(day=m.day, temp=temp, nose=nose, chest=chest, reading=reading, sign=sign, answer=None, since=None)

    def changed(self):
        return self.exam['sign'] in CHANGES or self.exam['sign'] == 'hides' and self.social > 1

    def contagious(self):
        if self.infected is None or self.dead:
            return 0
        return shedding(self.model.day - self.infected) * (VAX_SHED if self.vax else 1)

    def isolated(self):
        return self.severe or self.home_until is not None

    def free_virus(self):
        """Infected, can still spread, and not isolated."""
        return (self.infected is not None and not self.dead and not self.isolated()
                and self.model.day - self.infected <= 24)

    def infect(self, source=None, where=None):
        r, m = self.model.random, self.model
        self.infected, self.source, self.where = m.day, source, where
        if r.random() < (SIGNS_VAX if self.vax else SIGNS):
            self.onset = m.day + r.choice(INCUBATION)
            self.cough_end = self.onset + r.randint(*COUGH)
            weight = 1.6 if self.age != 'adult' else .8  # ASSUMED: young and old dogs get sicker
            self.will_be_severe = not self.vax and r.random() < SEVERE * weight
        else:
            self.will_be_severe = False

    def step(self):
        """Morning: health changes, then choose where to go."""
        r, m = self.model.random, self.model
        if self.dead:
            return
        if self.home_until is not None and m.day > self.home_until:
            self.home_until = self.home_since = None
            m.tell('released', self)
        if self.other and m.day > self.other[1]:
            self.other = None
        if not self.other and self.onset is None and r.random() < OTHER_COUGH:
            self.other = (m.day, m.day + r.randint(4, 8))
        if not self.coughing():
            self.cough_from = None
        elif self.cough_from is None:
            self.cough_from = m.day
            m.tell('cough', self)
        if self.onset is not None and self.will_be_severe and m.day == self.onset + 4:
            self.severe = True
            m.tell('severe', self)
        if self.severe and m.day == self.onset + 10:
            self.severe = False
            if r.random() < SEVERE_DEATH and not m.week:
                self.dead = True
                m.trust -= 5
                m.spent['died'] += 5
                m.tell('died', self)
            else:
                self.home_until = max(self.home_until or 0, self.onset + ISOLATE_SICK)
                m.tell('recovering', self)
        self.place = self.choose()

    def choose(self):
        r, m = self.model.random, self.model
        if self.dead:
            return 'gone'
        if self.severe:
            return 'ward'
        if self.home_until is not None:
            return 'home'
        since = self.cough_day()
        if since is not None:
            if m.day == since + 1 and r.random() < .6:
                return 'clinic'
            if r.random() < .5:             # ASSUMED: half of owners keep a coughing dog home
                return 'home'
        if r.random() < .03:                # routine visit
            return 'clinic'
        if r.random() < self.daycare and m.rules['daycare'] != 'closed':
            return 'daycare'
        if r.random() < self.park and m.rules['park'] != 'closed':
            return 'park'
        return 'home'


class City(mesa.Model):
    def __init__(self, seed=1, branch=None, opening=None, level='easy', later=None):
        super().__init__(rng=seed)
        if level not in LEVELS:
            raise ValueError('level')
        self.level = level
        self.setting = LEVELS[level]
        self.week = self.setting.get('week', False)
        self.choices = []               # (day, dog, play or home, paw prints, did it look ill, was it cleared?)
        self.effect = None              # what this morning shows of an earlier choice
        self.cost = WEEK_COST if self.week else COST | dict(test=self.setting['test'])
        self.upset = UPSET | dict(daycare=UPSET['daycare'] | dict(groups=self.setting['groups']))
        self.table = None               # nobody is counted before the player arrives
        self.branch = branch
        self.spent = Counter()          # why trust was lost
        self.used = set()               # place rules the player has tried
        self.badges = {}                # kind: day
        self.finds = 0                  # dogs the player's own tests confirmed
        self.seed_used = seed
        if later is not None:           # another outbreak among the same dogs, see next_time()
            self.again(later)
            return
        if opening:                     # skip the openings that were thrown away
            self.random.setstate(opening)
        self.opening = self.random.getstate()
        while not self.prologue():
            self.opening = self.random.getstate()
        self.start = self.day
        self.trust = 100
        self.hours = self.setting['hours']
        self.clear = 0
        self.over = None
        self.table = []                 # (day, dog, how contagious then): who was handled at the clinic since it was cleaned
        self.cleaned = self.day
        self.story = None               # the truth, worked out once at the end
        self.suspect = None
        self.known_at_start = self.infected_count()
        self.events = [e for e in self.events if e[1] in ('cough', 'positive') and e[2].cough_day() is not None]
        if branch is not None:
            self.random.seed(f'{seed}/{branch}')

    def prologue(self):
        """Let the virus spread unseen until a clinic finds the first positive dog."""
        for a in list(self.agents):
            a.remove()
        self.day = 0
        self.events = []
        self.trust = 100
        self.rules = dict(daycare='open', park='open', clinic='open')
        self.dogs = [Dog(self, i) for i in range(len(NAMES))]
        travelers = self.random.sample(self.dogs, 4)
        for d in travelers:
            d.travel = True
        self.zero = travelers[0]
        self.zero.vax = False
        self.zero.daycare = .75
        self.zero.infect()
        while self.day < 14:
            self.live()
            found = [d for d in self.dogs if d.onset is not None and d.onset <= self.day and d.place == 'clinic']
            if found:
                index = found[0]
                index.tests.append((self.day, True))
                self.tell('positive', index)
                low, high = self.setting['opening']
                return index is not self.zero and self.day >= 6 and low <= self.infected_count() <= high
        return False

    def tell(self, kind, dog):
        self.events.append((self.day, kind, dog))

    def infected_count(self):
        return sum(d.infected is not None for d in self.dogs)

    def live(self):
        """One day in the neighborhood."""
        self.day += 1
        self.today = dict(self.rules)
        self.agents.shuffle_do('step')
        meetings = {d: set() for d in self.dogs}
        for place in BETA:
            here = [d for d in self.dogs if d.place == place]
            if place == 'clinic' and self.rules['clinic'] == 'car':
                here = [d for d in here if not d.coughing()]
            if place == 'daycare' and self.rules['daycare'] == 'groups':
                # The same groups every day
                rooms = [[d for d in here if d.n % GROUPS == g] for g in range(GROUPS)]
            else:
                rooms = [here]
            for room in rooms:
                self.mix(room, place, meetings)
        for d in self.dogs:
            # ASSUMED: daycare and clinic keep records. In the park an owner misses some dogs. Memory has its own dice.
            memory = Random(f'{self.seed_used}/{d.n}/{self.day}/memory')
            forget = (week.FORGET if self.week else dict(park=.25)).get(d.place, 0)
            known = [o.n for o in sorted(meetings[d], key=lambda o: o.n) if memory.random() >= forget]
            d.log.append((self.day, d.place, known))
            missed = [o.n for o in sorted(meetings[d], key=lambda o: o.n) if o.n not in known]
            if missed:                  # its own dice, so the outbreak stays the same
                d.unnamed.append((self.day, d.place, memory.choice(missed)))
            if self.week:
                week.feel(d)
        if self.table is not None and self.setting.get('table'):
            self.table = [(t, d, v) for t, d, v in self.table if self.day - t < TABLE_DAYS]
            for d in self.dogs:
                if d.place == 'clinic' and not (self.today['clinic'] == 'car' and d.coughing()):
                    self.handle(d)

    def mix(self, room, place, meetings):
        pairs = {}
        for d in room:
            others = [o for o in room if o is not d]
            if not others:
                continue
            wanted = MEET[place] * d.social
            count = int(wanted) + (self.random.random() < wanted % 1)
            for o in self.random.choices(others, [o.social for o in others], k=count):
                pairs[min(d.n, o.n), max(d.n, o.n)] = None
        for pair in pairs:
            a, b = (self.dogs[n] for n in pair)
            meetings[a].add(b)
            meetings[b].add(a)
            for giver, taker in ((a, b), (b, a)):
                if taker.infected is None and self.random.random() < BETA[place] * self.setting['spread'] * giver.contagious():
                    taker.infect(giver, place)

    # The player's turn

    def step(self):
        if self.over:
            return
        loose = [d for d in self.dogs if d.confirmed() and not d.isolated() and not d.dead]
        self.live()
        self.hours = self.setting['hours']
        for d in loose:
            d.loose.append(self.day)
        for d in self.dogs:
            if d.sample is not None:
                positive = d.sample
                if positive:
                    self.found(d)
                d.tests.append((self.day - 1, positive))
                d.sample = None
                if d.home_until is not None and positive:
                    d.home_until = max(d.home_until, self.day - 1 + ISOLATE_SICK)
                self.tell('positive' if positive else 'negative', d)
        if self.week:
            lost = sum(week.HOME_TRUST for d in self.dogs if d.home_until is not None and not (d.coughing() or d.confirmed()))
        else:
            why = dict(places=sum(self.upset[place][rule] for place, rule in self.rules.items()),
                       loose=self.setting['loose'] * len(loose), home=self.setting['home'] * len(self.unhappy()))
            self.spent.update(why)
            lost = sum(why.values())
        if lost:
            self.trust -= lost
        elif self.trust > 0:            # at 0 the owners have already had enough
            self.trust = min(100, self.trust + 1)
        self.clear = 0 if any(d.free_virus() for d in self.dogs) else self.clear + 1
        if self.trust <= 0:
            self.end('trust')
        elif self.clear >= CLEAR_DAYS and not self.week:
            self.end('contained')
        elif self.day - self.start >= self.setting['days']:
            self.end('contained' if self.week and not self.clear == 0 else 'time')
        elif self.week:
            self.effect = week.effect(self)

    def unhappy(self):
        """Dogs that look well and have been kept at home for longer than their owners accept."""
        return [d for d in self.dogs if d.home_since is not None and not d.severe and not d.dead and not d.looks_sick()
                and self.day - d.home_since > HOME_DAYS]

    def blamed(self):
        """A dog that began to cough today, and the sick dog that was let out and met it. Only what the owners know."""
        for d in self.dogs:
            if d.cough_day() == self.day and not d.confirmed():
                for o in self.dogs:
                    for t, _, met in reversed(o.log):
                        if t in o.loose and d.n in met and 2 <= self.day - t <= max(INCUBATION):
                            return d.n, o.n, t

    def end(self, how):
        self.over = how
        self.trust = max(0, self.trust)
        if self.suspect is self.zero:
            self.badges['zero_found'] = self.day
        if how == 'contained':
            self.badges['chain_broken'] = self.day
        if how != 'trust' and not any(d.dead for d in self.dogs):
            self.badges['all_safe'] = self.day

    def found(self, dog):
        """Badges for the player's own positive tests. Call before the result is added."""
        if dog.confirmed():
            return
        self.finds += 1
        self.badges.setdefault('first_find', self.day)
        if not dog.sampled_coughing:
            self.badges.setdefault('silent_find', self.day)
        if self.finds == 3:
            self.badges['three_finds'] = self.day

    def act(self, action, target=None):
        """Apply one player action. Raises ValueError if it is not allowed."""
        if self.over:
            raise ValueError('over')
        if action == 'suspect':
            self.suspect = self.dog(target)
            return
        if action in ('usual', 'change'):
            self.judge(self.dog(target), action)
            return
        if self.week:
            d = self.dog(target)
            costs = week.can(self, d)
            if action not in self.cost:
                raise ValueError('action')
            if action not in costs:
                raise ValueError('hours' if self.hours < self.cost[action] else 'visit' if d.visited != self.day else 'again')
            getattr(self, action)(d)
            self.hours -= costs[action]
            d.helped = (self.day, action)
            return
        if action in RULES:
            if target not in RULES[action] or target == self.rules[action]:
                raise ValueError('rule')
        elif action not in self.cost or action == 'clean' and not self.setting['table']:
            raise ValueError('action')
        cost = self.test_cost(self.dog(target)) if action == 'test' else self.cost[action]
        if self.hours < cost:
            raise ValueError('hours')
        if action in RULES:
            self.rules[action] = target
            if target != 'open':
                self.used.add(action)
        elif action == 'clean':
            if not self.table:
                raise ValueError('again')
            self.table, self.cleaned = [], self.day
        else:
            getattr(self, 'examine' if action == 'exam' else action)(self.dog(target))
            if action in ('exam', 'test', 'vaccinate') and self.setting['table']:  # only after it was allowed
                self.handle(self.dog(target))
            self.dog(target).helped = (self.day, action)
        self.hours -= cost
        if self.trust <= 0:
            self.end('trust')

    def dog(self, n):
        if type(n) is not int or not 0 <= n < len(self.dogs) or self.dogs[n].dead:
            raise ValueError('dog')
        return self.dogs[n]

    def visit(self, dog):
        """The 7-day game: petting, the owner's story and the exam are one visit."""
        dog.visited = self.day
        self.ask(dog)
        self.examine(dog)

    def decide(self, dog, what):
        self.choices = [c for c in self.choices if c[:2] != (self.day, dog.n)]  # only the last word of the day counts
        self.choices.append((self.day, dog.n, what, week.paws(self)[dog.n], bool(dog.looks_sick() or dog.exam_days() and dog.changed()), week.cleared(dog)))
        dog.choice, dog.choice_day = what, self.day

    def play(self, dog):
        self.decide(dog, 'play')
        dog.home_until = dog.home_since = None
        if not dog.sent_out:
            dog.sent_out = True
            self.trust = min(100, self.trust + week.PLAY_TRUST)

    def home(self, dog):
        self.decide(dog, 'home')
        dog.home_until, dog.home_since, dog.place = self.day + ISOLATE_SICK, self.day, 'home'

    def ask(self, dog):
        if dog.report and dog.report['day'] == self.day:
            raise ValueError('again')
        dog.report = None                 # what this owner said on an earlier day does not count twice
        dog.report = dict(day=self.day, travel=dog.travel, log=dog.log[-7:], says=self.says(dog, dog.log[-7:]))

    def handle(self, dog):
        """A dog on the clinic table, once per visit. SOURCED: the virus lives about 12 hours on hands and 48 on surfaces.

        ASSUMED: half the risk is left on the next day."""
        if any(d is dog and t == self.day for t, d, _ in self.table):
            return
        r = Random(f'{self.seed_used}/{self.branch}/{dog.n}/{self.day}/{len(self.table)}/table')
        for t, before, virus in self.table:
            chance = self.setting['table'] * virus * (1 if t == self.day else .5)
            if before is not dog and dog.infected is None and r.random() < chance:
                dog.infect(before, 'table')
        self.table = [e for e in self.table if e[1] is not dog] + [(self.day, dog, dog.contagious())]

    def examine(self, dog):
        if dog.exam_days():
            raise ValueError('again')
        dog.exam = dog.findings()

    def judge(self, dog, answer):
        """Is what the dog did in today's exam normal for this dog? Free. A right answer brings one more clue."""
        if not dog.exam_days() or dog.exam['answer']:
            raise ValueError('again')
        right = dog.changed() == (answer == 'change')
        dog.exam['answer'] = 'right' if right else 'wrong'
        if right:
            dog.right += 1
            self.trust = min(100, self.trust + RIGHT_TRUST)
            if dog.changed():           # the owner remembers when it began
                dog.exam['since'] = dog.cough_day() or self.day
            if sum(d.right for d in self.dogs) == EYE_BADGE:
                self.badges['dog_eye'] = self.day

    def says(self, dog, log):
        """What the owner says without being asked, most useful first: (day, place, dogs met, those known to be ill).

        The owner knows where they went and whom they met. Who is ill comes only from what the player can see."""
        ill = {d.n for d in self.dogs if d.confirmed() or d.coughing()}
        heard = self.named_by() if dog.n in ill else {}   # a name another owner said comes before a new one
        said, lines, days = set(), [], [e for e in log if e[2]]
        while days and len(lines) < SAYS:
            # Each line says one sick dog, or up to two others. A sick dog is said once.
            t, place, met = e = max(days, key=lambda e: (bool(ill & set(e[2]) - said), bool(set(heard) & set(e[2]) - said - ill), e[0]))
            days.remove(e)
            sick = [n for n in met if n in ill and n not in said][:1]
            names = sick or sorted((n for n in met if n not in ill), key=lambda n: (n in said, -len(heard.get(n, {})), n))[:NAMED]
            if names:
                said |= set(names)
                lines.append((t, place, names, sick))
        return lines

    def named_by(self):
        """For each dog: the sick dogs whose owners said its name, and on how many days. Only names that were really said."""
        named = {}
        for d in self.dogs:
            if d.report and (d.confirmed() or d.coughing()):
                for _, _, met, _ in d.report['says']:
                    for n in met:
                        by = named.setdefault(n, {})
                        by[d.n] = by.get(d.n, 0) + 1
        return named

    def leads(self):
        """Dogs that the owners of two or more sick dogs have named: (dog, those sick dogs), most named first.

        It uses only what the player has heard and can see. A lead is a reason to look, not proof."""
        named = self.named_by()
        # Nothing left to decide for a dog that is found, tested or already at home
        open_ = [n for n, by in named.items() if len(by) > 1 and self.dogs[n].place not in ('ward', 'gone')
                 and not (self.dogs[n].confirmed() or self.dogs[n].isolated() or self.dogs[n].sample is not None or self.dogs[n].tests)]
        return [(n, sorted(named[n])) for n in sorted(open_, key=lambda n: (-len(named[n]), -sum(named[n].values()), n))[:LEADS]]

    def morning(self):
        """A small happy visit to start the day. It uses only what the player can see, and its own dice."""
        r = Random(f'{self.seed_used}/morning')
        stories = r.sample(STORIES, len(STORIES))
        r = Random(f'{self.seed_used}/morning/{self.day}')
        here = [d for d in self.dogs if d.place not in ('ward', 'gone')]
        helped = [d for d in here if d.helped]
        last = max((d.helped[0] for d in helped), default=None)
        dog = r.choice([d for d in helped if d.helped[0] == last] or [d for d in here if not d.looks_sick()])
        # A dog that should stay away from others sends a photo
        return dict(dog=dog.n, how='photo' if dog.isolated() or dog.looks_sick() else 'visit',
                    helped=dog.helped and dog.helped[1], story=stories[(self.day - self.start) % len(stories)])

    def test_cost(self, dog):
        return self.cost['test'] - EXAM_SAVES * dog.exam_days()

    def can_vaccinate(self, dog):
        """ASSUMED: only dogs that look well get the shot. It uses only what the player can see."""
        return not (dog.vax or dog.shot or dog.looks_sick() or dog.severe or dog.dead)

    def vaccinate(self, dog):
        """The first dose. SOURCED: two doses 2 to 4 weeks apart (AVMA), full effect 14 days after the last (LA County).

        So it changes nothing in this outbreak. It is for the next one."""
        if not self.can_vaccinate(dog):
            raise ValueError('again')
        dog.shot = self.day
        if not self.week:
            self.trust = min(100, self.trust + SHOT_TRUST)
        if sum(d.shot is not None for d in self.dogs) == SHOTS_BADGE:
            self.badges['first_shots'] = self.day

    def test(self, dog):
        if dog.sample is not None or dog.confirmed():
            raise ValueError('again')
        # ASSUMED accuracy. SOURCED: samples within four days of first signs are best (AVMA).
        age = self.day - dog.infected if dog.infected is not None else 0
        chance = 0 if age < 1 else .6 if age == 1 else .95 if age <= 9 else .6 if age <= 16 else .25 if age <= 24 else 0
        if self.week:
            if week.certain(dog):
                chance = 2 <= age <= 24
            else:
                dog.early.append(self.day)
            dog.sampled_by_player = True
        dog.sample = Random(f'{self.seed_used}/{dog.n}/{self.day}/swab').random() < chance  # its own dice
        dog.sampled_coughing = dog.coughing()
        if dog.coughing():
            dog.coughing_swabs.append(self.day)

    def isolate(self, dog):
        if dog.isolated():
            raise ValueError('again')
        self.trust = max(0, self.trust - self.isolation_upset(dog))
        self.spent['home'] += self.isolation_upset(dog)
        dog.home_until = self.day + (ISOLATE_SICK if dog.looks_sick() else ISOLATE_EXPOSED)
        dog.home_since = self.day
        dog.place = 'home'

    def isolation_upset(self, dog):
        """ASSUMED: owners of healthy-looking dogs object, less so if their dog met a confirmed dog."""
        return 0 if dog.looks_sick() else UPSET_LINKED if dog.n in self.linked() else self.setting['healthy']

    def linked(self):
        """Dogs that some owner has named together with a confirmed dog."""
        confirmed = {d.n for d in self.dogs if d.confirmed()}
        found = set()
        for d in self.dogs:
            met = {n for _, _, known in d.report['log'] for n in known} if d.report else set()
            if d.n in confirmed:
                found |= met
            elif met & confirmed:
                found.add(d.n)
        return found

    def cleared(self, dog):
        """No virus found after two nights at home. In the 14-day game a dog that coughs is not ready to go out."""
        return week.cleared(dog) and (self.week or not dog.coughing())

    def release(self, dog):
        if dog.home_until is None or dog.severe:
            raise ValueError('again')
        if self.cleared(dog):
            self.trust = min(100, self.trust + week.PLAY_TRUST)
        dog.home_until = dog.home_since = None

    def state(self):
        """Only what an investigator could know. The truth is added when the game is over."""
        rel = lambda day: None if day is None else day - self.start + 1
        dogs = []
        paws = week.paws(self) if self.week else None
        for d in self.dogs:
            report = d.report and dict(day=rel(d.report['day']), travel=d.report['travel'],
                                       log=[[rel(t), p, c] for t, p, c in d.report['log']],
                                       says=[[rel(t), *rest] for t, *rest in d.report['says']],
                                       seen=[[rel(t), p, n] for t, p, n in d.unnamed if 0 <= d.report['day'] - t < 7][-SEEN:])
            extra = dict(mood=d.mood, mood_was=d.mood_was, paws=paws[d.n], visited=d.visited == self.day, choice=d.choice, choice_today=d.choice if d.choice_day == self.day else None,
                         certain=week.certain(d), early=[rel(t) for t in d.early], unsure=[rel(t) for t in d.early if t in d.coughing_swabs],
                         can={} if self.over else week.can(self, d)) if self.week else {}
            dogs.append(extra | dict(id=d.n, home=rel(d.home_since), cleared=self.cleared(d), name=d.name, breed=d.breed, age=d.age, social=d.social, vax=d.vax,
                             place=d.place, cough=rel(d.cough_day()), until=rel(d.home_until),
                             waiting=d.sample is not None, exam=d.exam and dict(d.exam, day=rel(d.exam['day']), since=rel(d.exam['since'])),
                             test_cost=self.test_cost(d), shot=rel(d.shot), can_shot=self.can_vaccinate(d), upset=self.isolation_upset(d), tests=[[rel(t), p] for t, p in d.tests], report=report))
        s = dict(seed=self.seed_used, level=self.level, day=rel(self.day), days=self.setting['days'], hours=self.hours, trust=self.trust,
                 rules=self.rules, today=self.today, cost=self.cost, upset=self.upset, max_hours=self.setting['hours'], over=self.over, suspect=self.suspect and self.suspect.n,
                 events=[[rel(t), k, d.n] for t, k, d in self.events],
                 badges=[[rel(t), k] for k, t in self.badges.items()], dogs=dogs)
        s['leads'] = [list(e) for e in self.leads()]
        s['morning'] = None if self.over else self.morning()
        s['places'] = not self.week     # are there rules for daycare, park and clinic?
        if not self.week:
            blamed = None if self.over else self.blamed()
            s['table'] = dict(cost=self.cost['clean'], cleaned=rel(self.cleaned), dogs=len(self.table),
                              sick=[d.n for _, d, _ in self.table if d.confirmed() or d.coughing()]) if self.setting['table'] else None
            s['unhappy'] = dict(cost=self.setting['home'], dogs=[d.n for d in self.unhappy()])
            s['loose'] = dict(cost=self.setting['loose'], dogs=[d.n for d in self.dogs if d.confirmed() and not d.isolated() and not d.dead],
                              met=[] if self.over else [dict(dog=d.n, place=d.log[-1][1], mates=d.log[-1][2]) for d in self.dogs
                                                        if d.loose and d.loose[-1] == self.day and d.log[-1][2]],
                              blamed=blamed and dict(dog=blamed[0], by=blamed[1], day=rel(blamed[2])))
        if self.week and not self.over:
            s['calls'] = week.calls(s)
            what = self.effect
            s['effect'] = what and dict(what=what[0], dog=what[1], day=rel(what[2]), mates=what[3])
        s['hint'] = hint(s)
        if self.over:
            self.story = self.story or self.truth(rel)
            s['truth'] = self.story
        return s

    def again(self, dogs):
        """A new outbreak among these dogs, given as (age, social, vax, daycare, park)."""
        self.day, self.events, self.trust = 0, [], 100
        self.rules = dict(daycare='open', park='open', clinic='open')
        self.dogs = [Dog(self, i) for i in range(len(dogs))]
        for d, known in zip(self.dogs, dogs):
            d.age, d.social, d.vax, d.daycare, d.park = known
        for d in self.random.sample([d for d in self.dogs if not d.vax] or self.dogs, NEXT_START):
            d.infect()

    def next_time(self):
        """What the player's first doses are worth: the next outbreak, when the second dose has been given too.

        ASSUMED: it comes when this outbreak no longer protects any dog, and nobody steps in."""
        shots = [d.n for d in self.dogs if d.shot is not None and not d.dead]

        def outbreak(extra):
            count = dict(sick=0, ward=0, own_sick=0, own_ward=0)
            for seed in range(NEXT_RUNS):
                m = City(seed, level='easy', later=[(d.age, d.social, d.vax or d.n in extra, d.daycare, d.park) for d in self.dogs])
                for _ in range(NEXT_DAYS):
                    m.live()
                for d in m.dogs:
                    sick, ward = d.onset is not None and d.onset <= m.day, any(k == 'severe' and o is d for _, k, o in m.events)
                    count['sick'] += sick
                    count['ward'] += ward
                    count['own_sick'] += sick and d.n in shots
                    count['own_ward'] += ward and d.n in shots
            return {k: round(n / NEXT_RUNS, 2) for k, n in count.items()}
        # With few shots the whole neighborhood differs only by luck, so then only the dogs with a shot are compared
        return dict(shots=shots, enough=len(shots) >= NEXT_ENOUGH, none=outbreak([]), now=outbreak(shots)) if shots else None

    def without(self, shut=0):
        """New infections when nobody steps in, or when daycare and park only close for the first days. Mean of 20 runs."""
        new = 0
        for branch in range(20):
            other = City(self.seed_used, branch, self.opening, self.level)
            for day in range(self.day - self.start):
                other.rules |= dict.fromkeys(('daycare', 'park'), 'closed' if day < shut else 'open')
                other.live()
            new += other.infected_count() - other.known_at_start
        return new / 20

    def ending(self):
        """Which story this game became. Only from what really happened."""
        dead = any(d.dead for d in self.dogs)
        if self.over == 'trust':
            return 'strict' if self.spent['home'] + self.spent['places'] >= self.spent['loose'] else 'careless'
        if self.over == 'contained':
            return 'farewell' if dead else 'tired' if self.trust < TIRED else 'hero'
        table = sum(d.where == 'table' for d in self.dogs)
        if table >= CLINIC_END and 3 * table >= self.infected_count() - self.known_at_start:
            return 'clinic'
        return 'almost' if sum(d.free_virus() for d in self.dogs) <= ALMOST else 'spreading'

    def truth(self, rel):
        """Who infected whom, and what usually happens here when nobody steps in."""
        nothing, new = self.without(), self.infected_count() - self.known_at_start
        saved = 1 - new / max(nothing, 1)
        grade = sum(saved >= limit for limit in GRADES)
        if self.over == 'contained':
            grade = max(2, grade)
        elif self.over == 'time':       # finding no dog at all is never better than grade 1
            grade = min(2 if self.finds else 1, grade)
        else:
            grade = 0
        extra = dict(loose=[dict(dog=d.n, days=len(d.loose), passed=sum(o.source is d and o.infected in d.loose for o in self.dogs))
                            for d in self.dogs if d.loose])
        if self.week:
            won, happy = week.stars(self, new)
            grade = sum(won.values())
            extra |= dict(out=[d.n for d in self.dogs if d.free_virus()], stars=won, happy=happy, choices=week.choices(self, rel))
        else:
            extra |= dict(next=self.next_time(), ending=self.ending(), spent=dict(self.spent), shut=self.without(SHUT_DAYS),
                          used=sorted(self.used), table=sum(d.where == 'table' for d in self.dogs),
                          free=sum(d.free_virus() for d in self.dogs),
                          lost=[dict(dog=d.n, before=d.infected <= self.start) for d in self.dogs if d.dead])
        return extra | dict(zero=self.zero.n, before=self.known_at_start,
                    new=new, nothing=nothing, grade=grade,
                    dead=sum(d.dead for d in self.dogs),
                    cases=[dict(id=d.n, day=rel(d.infected), source=d.source and d.source.n, where=d.where,
                                signs=d.onset is not None and d.onset <= self.day,
                                found=any(t[1] for t in d.tests))
                           for d in sorted(self.dogs, key=lambda d: d.infected or 0) if d.infected is not None])
