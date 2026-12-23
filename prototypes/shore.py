"""THROWAWAY SPIKE. Puts the shore together as one page: python3 prototypes/shore.py OUT.html [graph.json]

It fills shore.html with the two places (as they stand, plus a few lines that say "ready", "done" and "home") and with the real
roots: every landmark in data/graph.json that "there are infinitely many primes" or the Basel sum rests on. A thread is a real
"rests on"; one that only repeats a longer path is left out. Nothing here is random."""
import json, pathlib, sys

HERE = pathlib.Path(__file__).parent
N = {n['id']: n for n in json.loads(pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else HERE.parent / 'data/graph.json').read_text())['nodes']}
TIPS = {'infpn': 1, 'basel': -1}  # left is +x


def under(s):
    seen, todo = set(), [s]
    while todo:
        for d in N[todo.pop()]['deps']:
            if d not in seen:
                seen.add(d); todo.append(d)
    return seen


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
roots = {'nodes': [[round(x[i], 3), round(rank[i], 4), int(i in below['infpn'] or i == 'infpn'), int(i in below['basel'] or i == 'basel')] for i in ids],
         'edges': [[where[a], where[b]] for a, b in edges], 'shared': len(below['infpn'] & below['basel']), 'primes': len(below['infpn'])}

BRIDGE = """<script type="module">
const say = m => parent.postMessage({ shore: m }, '*'); const w = () => window.lights || window.sieve; let up = 0, done = false;
const t = setInterval(() => { if (!w()) return; if (!up) { up = performance.now(); }
  if (up > 0 && performance.now() - up > 2300) { up = Infinity; say('ready'); }
  if (!done && (window.lights ? lights.state().act === 'end' : sieve.count().length === 25)) { done = true; say('done'); } }, 150);
addEventListener('keydown', e => { if (e.key === 'Escape') say('home'); });
</script>"""
safe = lambda v: json.dumps(v, ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\!--')
places = {}
for name, file in (('sieve', 'sieve-of-light.html'), ('lights', 'lighthouses.html')):
    page = (HERE / file).read_text(); assert page.count('</body>') == 1
    if name == 'sieve':  # on a phone, never soften it so far that it blurs
        old = 'if (slow / 50 > .024 && ratio > .7) { ratio = Math.max(.7,'; assert page.count(old) == 1
        page = page.replace(old, "const low = matchMedia('(pointer: coarse)').matches ? 1.1 : .7; if (slow / 50 > (low > 1 ? .036 : .024) && ratio > low) { ratio = Math.max(low,")
    places[name] = page.replace('</body>', BRIDGE + '\n</body>')
out = (HERE / 'shore.html').read_text()
for mark, v in (('/*ROOTS*/null', roots), ('/*PLACES*/null', places)):
    assert out.count(mark) == 1; out = out.replace(mark, safe(v).replace('<\\!--', '\\u003c!--') if v is places else safe(v))
pathlib.Path(sys.argv[1]).write_text(out)
print(len(ids), 'ideas,', len(edges), 'threads,', roots['shared'], 'of', roots['primes'], 'shared,', len(out) // 1024, 'KB')
