"""THROWAWAY SPIKE. Puts the shore together as one page: python3 prototypes/shore.py OUT.html [graph.json]

It fills shore.html with two shores of eight places (as they stand, plus a few lines that say "ready", "done" and "home") and with the real
roots: every landmark in data/graph.json that any of their theorems rests on. A thread is a real
"rests on"; one that only repeats a longer path is left out. Nothing here is random."""
import json, pathlib, sys

import notebook

HERE = pathlib.Path(__file__).parent
N = {n['id']: n for n in json.loads(pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else HERE.parent / 'data/graph.json').read_text())['nodes']}
PLACES = [('bridges', 'seven-bridges.html', 'konigsberg', 3), ('sieve', 'sieve-of-light.html', 'infpn', 2), ('sky', 'unlisted-sky.html', 'canth', 0),
          ('lights', 'lighthouses.html', 'basel', 5), ('turn', 'turning-light.html', 'efipi', 6), ('still', 'still-point.html', 'fta', 7),
          ('stars', 'six-stars.html', 'ramsey', 4), ('ring', 'ring-of-primes.html', '2sq', 1)]  # and how far from the left each one stands
OTHER = [('squares', 'shrinking-squares.html', 'sqrt2irr', 3), ('cut', 'golden-cut.html', 'eucalg', 4), ('falling', 'falling-light.html', 'binom', 2),
         ('necklace', 'turning-necklace.html', 'fermltl', 1), ('sweep', 'sweeping-line.html', 'pythagtrip', 5), ('rising', 'rising-water.html', 'ftc1', 6),
         ('room', 'crowded-year.html', 'birthday', 0), ('far', 'far-view.html', 'pnt', 7)]

def under(s):
    seen, todo = set(), [s]
    while todo:
        for d in N[todo.pop()]['deps']:
            if d not in seen:
                seen.add(d); todo.append(d)
    return seen


def roots_of(places):
    TIPS = {t: round(1 - 2 * slot / 7, 4) for _, _, t, slot in places}  # left is +x
    below = {t: under(t) for t in TIPS}
    ids = sorted(set().union(*below.values(), TIPS), key=lambda i: (N[i]['depth'], i))
    every = {i: under(i) for i in ids}
    edges = [(d, i) for i in ids for d in sorted(N[i]['deps']) if not any(d in every[e] for e in N[i]['deps'] if e != d)]
    levels = sorted({N[i]['depth'] for i in ids})
    rank = {i: levels.index(N[i]['depth']) / (len(levels) - 1) for i in ids}
    rank.update({t: 1 for t in TIPS})
    # across: start evenly spread in each level, then pull each idea towards what it touches, keeping neighbours apart
    rows = {}
    for i in ids:
        rows.setdefault(rank[i], []).append(i)
    x = {i: ((k + .5) / len(r) * 2 - 1) for r in rows.values() for k, i in enumerate(r)}
    near = {i: [] for i in ids}
    for a, b in edges:
        near[a].append(b); near[b].append(a)
    for _ in range(60):
        x = {i: TIPS[i] if i in TIPS else .5 * x[i] + .5 * sum(x[j] for j in near[i]) / max(len(near[i]), 1) for i in ids}
        for r in rows.values():
            free = [i for i in r if i not in TIPS]; order = sorted(free, key=lambda i: (x[i], i))
            if len(free) > 3:
                for k, i in enumerate(order):
                    x[i] = .35 * x[i] + .65 * ((k + .5) / len(order) * 2 - 1)
    # a lone idea in its level still needs room: a small lean that depends only on its place in the list
    lean = lambda k: ((k * 0.6180339887) % 1 - .5) * .9
    x = {i: x[i] if i in TIPS or len(rows[rank[i]]) > 3 else max(-1.05, min(1.05, x[i] + lean(k))) for k, i in enumerate(ids)}
    where = {i: k for k, i in enumerate(ids)}
    # the axioms and definitions lie scattered along the bank, not on a ruled line
    rank.update({i: ((k * 0.7548776662) % 1) * .06 for k, i in enumerate(ids) if rank[i] == 0})
    own = {i: sum(1 << k for k, t in enumerate(TIPS) if i == t or i in below[t]) for i in ids}  # which places rest on it
    roots = {'nodes': [[round(x[i], 3), round(rank[i], 4), own[i]] for i in ids], 'edges': [[where[a], where[b]] for a, b in edges],
             'below': [sorted(where[i] for i in below[t]) for t in TIPS], 'tips': [where[t] for t in TIPS]}
    return roots, len(ids), len(edges)


# what the shore says at the very end: the sky's theorem lies beneath the others
below = {t: under(t) for _, _, t, _ in PLACES + OTHER}
assert all('canth' in below[t] for t in below if t != 'canth')
assert all('efipi' in below[t] for t in ('pnt', 'birthday')) and all('binom' in below[t] for t in ('basel', 'efipi', 'fta', 'pnt', 'birthday'))
notebook.test_numbers()

BRIDGE = """<script type="module">
const say = m => parent.postMessage({ shore: m }, '*'); const w = () => window.place || window.skies || window.lights || window.sieve; let up = 0, done = false;
const t = setInterval(() => { if (!w()) return; if (!up) { up = performance.now(); }
  if (up > 0 && performance.now() - up > 2300) { up = Infinity; say('ready'); }
  if (!done && (window.sieve ? sieve.count().length === 25 : w().state().act === 'end')) { done = true; say('done'); } }, 150);
addEventListener('keydown', e => { if (e.key === 'Escape') say('home'); });
</script>"""
safe = lambda v: json.dumps(v, ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\!--')
places = {}
for name, file, _, _ in PLACES + OTHER:
    page = (HERE / file).read_text(); assert page.count('</body>') == 1
    if name == 'sieve':  # on a phone, never soften it so far that it blurs
        old = 'if (slow / 50 > .024 && ratio > .7) { ratio = Math.max(.7,'; assert page.count(old) == 1
        page = page.replace(old, "const low = matchMedia('(pointer: coarse)').matches ? 1.1 : .7; if (slow / 50 > (low > 1 ? .036 : .024) && ratio > low) { ratio = Math.max(low,")
    places[name] = page.replace('</body>', BRIDGE + '\n</body>')
first, second = roots_of(PLACES), roots_of(OTHER)
out = (HERE / 'shore.html').read_text()
for mark, v in (('/*ROOTS*/null', [first[0], second[0]]), ('/*PLACES*/null', places), ('/*BOOK*/null', notebook.pages(PLACES + OTHER, N))):
    assert out.count(mark) == 1; out = out.replace(mark, safe(v).replace('<\\!--', '\\u003c!--'))
pathlib.Path(sys.argv[1]).write_text(out)
print('ideas and threads:', first[1:], second[1:], len(out) // 1024, 'KB')
