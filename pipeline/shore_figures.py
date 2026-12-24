"""The drawings on the shore: a figure for every page of the notebook, and the small likeness of each place.

A figure is made of named parts. A step of the page speaks of a part ([words](part) in shore.yaml), and that part
glows beside the writing. Everything is computed here from the mathematics; coordinates run from about -1 to 1,
x to the right and y up.
"""

from __future__ import annotations

import cmath
import hashlib
import math
import random

TAU = 2 * math.pi
HUES = {"gold": [1, 0.77, 0.42], "blue": [0.44, 0.66, 1], "rose": [1, 0.5, 0.66], "mint": [0.45, 0.93, 0.78], "violet": [0.77, 0.62, 1], "white": [0.8, 0.93, 1]}
FULL, RING, HAZE = 0, 1, 2  # kinds of dot: a light, a thin ring, a soft haze


class Figure:
    def __init__(self):
        self.parts: dict[str, dict] = {}

    def part(self, name: str, hue: str, first: int = 0, last: int = 99, glow: float = 1) -> "Figure":
        self.now = self.parts[name] = {"id": name, "hue": HUES[hue], "from": first, "to": last, "glow": glow, "lines": [], "dots": [], "labels": []}
        return self

    def line(self, *pts) -> "Figure":
        self.now["lines"].append([round(v, 4) + 0.0 for p in pts for v in p])
        return self

    def dot(self, x, y, size=0.3, kind=FULL) -> "Figure":
        self.now["dots"].append([round(x, 4) + 0.0, round(y, 4) + 0.0, size, kind])
        return self

    def label(self, tex: str, x, y) -> "Figure":
        self.now["labels"].append([tex, round(x, 4), round(y, 4)])
        return self

    def curve(self, f, a, b, n=48) -> "Figure":
        return self.line(*(f(a + (b - a) * i / n) for i in range(n + 1)))

    def circle(self, x, y, r, n=64, a=0.0, b=TAU) -> "Figure":
        return self.curve(lambda t: (x + r * math.cos(t), y + r * math.sin(t)), a, b, n)

    def box(self, x, y, w, h=None) -> "Figure":
        h = w if h is None else h
        return self.line((x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y))

    def arrow(self, x, y, u, v) -> "Figure":
        n, s = math.hypot(u - x, v - y), 0.09
        dx, dy = (u - x) / n * s, (v - y) / n * s
        return self.line((x, y), (u, v)).line((u - dx - dy * 0.6, v - dy + dx * 0.6), (u, v), (u - dx + dy * 0.6, v - dy - dx * 0.6))


def bow(p, q, s, n=20):
    """A curve from p to q that leans out by s"""
    dx, dy = q[0] - p[0], q[1] - p[1]
    d = math.hypot(dx, dy)
    return [(p[0] + dx * t - dy / d * s * math.sin(math.pi * t), p[1] + dy * t + dx / d * s * math.sin(math.pi * t)) for t in (i / n for i in range(n + 1))]


LANDS = [(-0.15, 0.0), (0.05, 0.85), (0.0, -0.85), (0.9, 0.05)]
SEVEN = [(0, 1, 1), (0, 1, -1), (0, 2, 1), (0, 2, -1), (0, 3, 0), (1, 3, 0), (2, 3, 0)]


def bridges() -> Figure:
    f = Figure()
    ways = [bow(LANDS[a], LANDS[b], s * 0.2) for a, b, s in SEVEN]
    f.part("bridges", "blue")
    for w in ways:
        f.line(*w)
    f.part("lands", "gold")
    for x, y in LANDS:
        f.dot(x, y)
    f.part("two", "white", 1, 2).line(*ways[0]).line(*ways[2])
    f.part("ends", "rose", 3, 3).dot(*LANDS[1], 0.2, RING).dot(*LANDS[2], 0.2, RING)
    f.part("numbers", "white", 4)
    for i, (x, y) in enumerate(LANDS):
        degree = sum(i in (a, b) for a, b, _ in SEVEN)
        f.label(str(degree), x + (0.2 if i == 3 else -0.26 if i == 0 else 0), y + (0.22 if i == 1 else -0.24 if i == 2 else 0.0))
    return f


def sieve() -> Figure:
    """N = 3, so N! + 1 = 7: strides of 2 and of 3 both stop one short of it"""
    f, N = Figure(), 3
    top = math.factorial(N) + 1
    x = lambda n: -1 + 2 * n / top
    arcs = lambda k, up: [f.curve(lambda t, i=i: (x(k * i + k * t), up * 0.95 / top * k * math.sin(math.pi * t)), 0, 1, 16) for i in range((top - 1) // k)]
    f.part("line", "white").line((x(0), 0), (x(top), 0))
    f.part("upto", "gold")
    for n in range(1, N + 1):
        f.dot(x(n), 0, 0.24)
    for n in range(1, top + 1):
        f.label(str(n), x(n), -0.52)
    f.part("two", "blue", 2)
    arcs(2, 1)
    f.part("three", "mint", 2)
    arcs(3, -1)
    f.part("one", "rose", 2).line((x(top - 1), 0), (x(top), 0))
    f.part("beyond", "white").dot(x(top), 0, 0.4)
    return f


def sky() -> Figure:
    f, n = Figure(), 6
    rng = random.Random(int(hashlib.sha256(b"sky").hexdigest(), 16))
    lit = [[rng.random() < 0.5 for _ in range(n)] for _ in range(n)]
    x, y = lambda c: -0.8 + c * 0.32, lambda r: 0.95 - r * 0.27
    draw = lambda on, c, h: f.dot(x(c), h, 0.22 if on else 0.055, FULL if on else RING)
    f.part("rows", "blue")
    for r in range(n):
        for c in range(n):
            draw(lit[r][c], c, y(r))
    f.part("diagonal", "white", 2, 2)
    for i in range(n):
        f.dot(x(i), y(i), 0.13, RING)
    f.part("own", "gold", 2)
    for i in range(n):
        draw(not lit[i][i], i, -0.95)
    f.part("third", "rose", 3).line((x(0) - 0.14, y(3)), (x(n - 1) + 0.14, y(3))).label("F(d)", x(n - 1) + 0.38, y(3))
    f.part("spot", "white", 4, 5).dot(x(3), y(3), 0.14, RING).dot(x(3), -0.95, 0.14, RING).line((x(3), y(3) - 0.13), (x(3), -0.82))
    return f


def lamps_round(k: int, r: float) -> list[tuple[float, float]]:
    """The lamps on the kth lake, 2 steps apart along its edge, seen from its lowest point"""
    n = 2**k
    return [(r * math.sin(TAU * (2 * j + 1) / (2 * n)), -r * math.cos(TAU * (2 * j + 1) / (2 * n))) for j in range(n)]


def lights() -> Figure:
    f = Figure()
    f.part("me", "mint", 0, 0).dot(-1, -0.1, 0.3)
    f.part("row", "gold", 0, 0).line((-1, -0.1), (1, -0.1))
    for n in range(1, 6):
        f.dot(-1 + 0.4 * n, -0.1, 0.34 / n**0.5).label(str(n), -1 + 0.4 * n, -0.36)
    # a right triangle: the right angle is where you stand, and the height drops onto the long side
    a, b = 0.9, 1.3
    c = math.hypot(a, b)
    p, q, me = (-c / 2, 0.45), (c / 2, 0.45), (-c / 2 + a * a / c, 0.45 - a * b / c)
    f.part("legs", "gold", 1, 3).line(me, p).line(me, q).label("a", (me[0] + p[0]) / 2 - 0.16, me[1] / 2 + 0.16).label("b", (me[0] + q[0]) / 2 + 0.14, me[1] / 2 + 0.12)
    f.part("height", "blue", 1, 3).line(me, (me[0], 0.45)).label("h", me[0] + 0.1, 0.1)
    f.part("long", "rose", 1, 3).line(p, q).label("c", 0.25, 0.6)
    f.part("foot", "white", 3, 3).dot(me[0], 0.45, 0.36)
    f.part("ends", "gold", 3, 3).dot(*p, 0.34).dot(*q, 0.34)
    # the lake, then the lake twice as large, both touching the place where you stand
    r = 0.42
    f.part("lake", "blue", 4, 5).circle(0, -0.95 + r, r)
    f.part("across", "gold", 4, 5).line((0, -0.95), (0, -0.95 + 2 * r)).dot(0, -0.95 + 2 * r, 0.36).label(r"\frac{2}{\pi}", 0.15, -0.95 + r)
    f.part("pair", "rose", 5, 5).circle(0, -0.95 + 2 * r, 2 * r)
    for x, y in lamps_round(1, 2 * r):
        f.line((0, -0.95), (x, y - 0.95 + 2 * r)).dot(x, y - 0.95 + 2 * r, 0.3)
    f.part("you", "mint", 4).dot(0, -0.95, 0.3)
    f.part("shore", "blue", 6).line((-1.1, -0.95), (1.1, -0.95))
    s = 0.17
    at = lambda n: (n * s, -0.95)
    f.part("odds", "gold", 6, 6)
    for n in (1, 3, 5):
        f.dot(*at(n), 0.34 / n**0.5).dot(*at(-n), 0.34 / n**0.5)
    f.part("right", "gold", 7)
    for n in (1, 3, 5):
        f.dot(*at(n), 0.34 / n**0.5).label(str(n), n * s, -0.72)
    f.part("evens", "violet", 8)
    for n in (2, 4, 6):
        f.dot(*at(n), 0.34 / n**0.5).label(str(n), n * s, -0.72)
    return f


def turn() -> Figure:
    f = Figure()
    z = (math.cos(0.7), math.sin(0.7))
    k = 0.85
    f.part("size", "gold").line((0, 0), (k * z[0], k * z[1])).dot(k * z[0], k * z[1], 0.34).dot(0, 0, 0.14)
    f.part("out", "white", 0, 0).arrow(k * z[0], k * z[1], k * 1.4 * z[0], k * 1.4 * z[1])
    f.part("push", "rose", 1, 4).arrow(k * z[0], k * z[1], k * (z[0] - 0.6 * z[1]), k * (z[1] + 0.6 * z[0]))
    f.part("circle", "blue", 3).circle(0, 0, k)
    f.part("walked", "mint", 4, 4).circle(0, 0, k, 24, 0, 0.7).label(r"\theta", k * 1.17 * math.cos(0.35), k * 1.17 * math.sin(0.35))
    f.part("half", "gold", 5).circle(0, 0, k, 40, 0, math.pi).label("1", k + 0.13, 0)
    f.part("minus", "white", 5).dot(-k, 0, 0.45).label("-1", -k - 0.2, 0)
    return f


def still() -> Figure:
    """p(z) = z^2 + 0.5 z + 0.9 on circles of three sizes; far things are drawn nearer, along their own direction"""
    f = Figure()
    p = lambda z: z * z + 0.5 * z + 0.9
    reach = 4.6

    def at(w):
        k = math.log1p(3 * abs(w)) / math.log1p(3 * reach) / max(abs(w), 1e-9)
        return (w.real * k * 0.95, w.imag * k * 0.95 - 0.05)

    loop = lambda r: f.curve(lambda t: at(p(r * cmath.exp(1j * t))), 0, TAU, 120)
    f.part("zero", "white").dot(*at(0), 0.42).label("0", -0.15, -0.16)
    f.part("circle", "gold", 1, 1).circle(-0.78, 0.8, 0.2).label("z", -0.78, 0.8)
    f.part("between", "blue", 1, 5)
    loop(1.25)
    f.part("tiny", "mint", 2, 5)
    loop(0.09)
    f.part("huge", "rose", 3, 5)
    loop(1.75)
    f.part("middle", "gold", 5)
    loop(math.sqrt(0.9))  # both roots have this size, since their product is 0.9
    return f


def stars() -> Figure:
    f = Figure()
    P = [(0.9 * math.sin(TAU * i / 6), 0.9 * math.cos(TAU * i / 6)) for i in range(6)]
    f.part("threads", "violet", 0, 0, 0.6)
    for i in range(6):
        for j in range(i):
            f.line(P[i], P[j])
    f.part("stars", "white")
    for x, y in P:
        f.dot(x, y, 0.3)
    f.part("first", "gold", 1).dot(*P[0], 0.42)
    f.part("five", "violet", 1, 1)
    for j in range(1, 6):
        f.line(P[0], P[j])
    f.part("three", "gold", 1, 6)
    abc = (1, 3, 4)
    for j in abc:
        f.line(P[0], P[j])
    f.part("abc", "white", 2)
    for name, j in zip("ABC", abc, strict=True):
        f.dot(*P[j], 0.38).label(name, P[j][0] * 1.24, P[j][1] * 1.24)
    f.part("gold", "gold", 3, 3).line(P[1], P[3]).line(P[0], P[1]).line(P[0], P[3])
    f.part("blue", "blue", 4, 6).line(P[1], P[3], P[4], P[1])
    return f


def ring() -> Figure:
    """p = 13, x = 5: every pair (a, b) from 0 to 3, and the first two of them that leave the same remainder"""
    f, p, x = Figure(), 13, 5
    side = math.isqrt(p)
    seen: dict[int, tuple[int, int]] = {}
    same = None
    for a in range(side + 1):
        for b in range(side + 1):
            k = (a - x * b) % p
            if k in seen and same is None:
                same = (seen[k], (a, b))
            seen.setdefault(k, (a, b))
    da, db = abs(same[0][0] - same[1][0]), abs(same[0][1] - same[1][1])
    assert da * da + db * db == p
    s = 0.24
    f.part("grid", "violet", glow=0.6)
    for a in range(-4, 5):
        for b in range(-4, 5):
            f.dot(a * s, b * s, 0.1)
    f.part("legs", "gold", 0, 1).line((0, 0), (3 * s, 0), (3 * s, 2 * s))
    f.part("pairs", "blue", 2, 3)
    for a in range(side + 1):
        for b in range(side + 1):
            f.dot(a * s, b * s, 0.22)
    f.part("same", "rose", 3, 4).line(*((a * s, b * s) for a, b in same))
    for a, b in same:
        f.dot(a * s, b * s, 0.12, RING)
    f.part("diff", "gold", 4).line((0, 0), (da * s, 0), (da * s, db * s)).label("a", da * s / 2, -0.11).label("b", da * s + 0.1, db * s / 2)
    f.part("circle", "mint", 6).circle(0, 0, math.sqrt(p) * s)
    for a in range(-4, 5):
        for b in range(-4, 5):
            if a * a + b * b == p:
                f.dot(a * s, b * s, 0.3)
    return f


def squares() -> Figure:
    f, a = Figure(), 1.7
    b, h = a / math.sqrt(2), a / 2
    o, u = 2 * b - a, a - b
    f.part("large", "gold", 1).box(-h, -h, a).label("a", 0, h + 0.12)
    f.part("small", "blue", 1).box(-h, -h, b).box(h - b, h - b, b).label("b", -h - 0.12, -h + b / 2)
    f.part("overlap", "white", 2).box(h - b, h - b, o).label("2b-a", 0, 0)
    f.part("bare", "rose", 2).box(-h, h - u, u).box(h - u, -h, u).label("a-b", -h + u / 2, h - u / 2).label("a-b", h - u / 2, -h + u / 2)
    return f


def cut() -> Figure:
    """8 by 6: the first square is 6, then 2, 2, 2, and 2 is the largest shared measure"""
    f, a, b = Figure(), 8, 6
    k = 0.23
    P = lambda x, y: ((x - a / 2) * k, (y - b / 2) * k)
    f.part("tile", "violet", 0, 0)
    for i in range(1, a // 2):
        f.line(P(2 * i, 0), P(2 * i, b))
    for i in range(1, b // 2):
        f.line(P(0, 2 * i), P(a, 2 * i))
    f.part("sheet", "white").box(*P(0, 0), a * k, b * k).label("a", 0, -b * k / 2 - 0.13).label("b", -a * k / 2 - 0.13, 0)
    f.part("cut", "gold", 1).box(*P(0, 0), b * k)
    f.part("rest", "rose", 1).box(*P(b, 0), (a - b) * k, b * k).label("a-b", *P(b + (a - b) / 2, b + 0.55))
    f.part("last", "blue", 4)
    for i in range(b // 2):
        f.box(*P(b, 2 * i), 2 * k)
    return f


def falling() -> Figure:
    f, n = Figure(), 4
    P = lambda r, c: ((c - r / 2) * 0.44, 0.9 - r * 0.42)
    f.part("lattice", "violet", glow=0.4)
    for r in range(n):
        for c in range(r + 1):
            f.line(P(r, c), P(r + 1, c)).line(P(r, c), P(r + 1, c + 1))
    for r in range(n + 1):
        for c in range(r + 1):
            f.dot(*P(r, c), 0.16)
    f.part("path", "gold", 1, 2).line(P(0, 0), P(1, 0), P(2, 1), P(3, 1), P(4, 2)).label("a", P(0, 0)[0] - 0.2, 0.72).label("b", P(1, 0)[0] + 0.2, 0.32)
    f.part("paths", "gold", 3, 3)
    for w in range(2**n):
        c, pts = 0, [P(0, 0)]
        for i in range(n):
            c += w >> i & 1
            pts.append(P(i + 1, c))
        if c == 2:
            f.line(*pts)
    f.dot(*P(4, 2), 0.36)
    f.part("left", "blue", 4, 4).line(P(3, 1), P(4, 2)).dot(*P(3, 1), 0.36).label("3", P(3, 1)[0] - 0.14, P(3, 1)[1] + 0.05)
    f.part("right", "rose", 4, 4).line(P(3, 2), P(4, 2)).dot(*P(3, 2), 0.36).label("3", P(3, 2)[0] + 0.14, P(3, 2)[1] + 0.05).label("6", P(4, 2)[0], P(4, 2)[1] - 0.16)
    f.part("row", "gold", 5)
    for c in range(n + 1):
        f.dot(*P(n, c), 0.3).label(str(math.comb(n, c)), P(n, c)[0], P(n, c)[1] - 0.17)
    return f


def necklace() -> Figure:
    """p = 5: one necklace, its whole family, and two that no turn can change"""
    f, p, beads = Figure(), 5, (1, 1, 0, 1, 0)

    def ring_of(x, y, r, pattern, size, a, b):
        for hue, on in ((a, 1), (b, 0)):
            f.now = f.parts[hue]
            for i, v in enumerate(pattern):
                if v == on:
                    f.dot(x + r * math.sin(TAU * i / p), y + r * math.cos(TAU * i / p), size)

    f.part("thread", "violet").circle(0, 0.38, 0.5)
    f.part("beads", "gold")
    f.part("others", "blue")
    ring_of(0, 0.38, 0.5, beads, 0.42, "beads", "others")
    f.part("turn", "white", 1, 3).circle(0, 0.38, 0.7, 14, 1.2, 0.2).arrow(0.7 * math.cos(0.26), 0.38 + 0.7 * math.sin(0.26), 0.7 * math.cos(0.18), 0.38 + 0.7 * math.sin(0.18))
    f.part("plain", "rose", 4, 4)
    for x in (-0.35, 0.35):
        for i in range(p):
            f.dot(x + 0.2 * math.sin(TAU * i / p), -0.65 + 0.2 * math.cos(TAU * i / p), 0.2)
    f.part("family", "gold", 5)
    f.part("familyo", "blue", 5)
    for k in range(p):
        ring_of(-0.88 + 0.44 * k, -0.65, 0.15, beads[k:] + beads[:k], 0.17, "family", "familyo")
    return f


def sweep() -> Figure:
    f, r, t = Figure(), 0.85, 0.5
    x, y = (1 - t * t) / (1 + t * t), 2 * t / (1 + t * t)  # 3/5 and 4/5
    f.part("circle", "blue").circle(0, 0, r).line((-r * 1.15, 0), (r * 1.15, 0))
    f.part("start", "gold", 1).dot(-r, 0, 0.4).label("(-1, 0)", -r - 0.18, 0.18)
    f.part("line", "white", 1).line((-1.15 * r, -0.15 * t * r), (1.05 * r, 2.05 * t * r))
    f.part("new", "rose", 2).dot(x * r, y * r, 0.42).label("(x, y)", x * r + 0.3, y * r - 0.02)
    f.part("legs", "mint", 6).line((0, 0), (x * r, 0), (x * r, y * r), (0, 0)).label("a", x * r / 2, -0.12).label("b", x * r + 0.09, y * r / 2).label("c", x * r / 2 - 0.1, y * r / 2 + 0.06)
    return f


def rising() -> Figure:
    f = Figure()
    F = lambda u: 0.5 + 0.28 * math.sin(4.2 * u)
    G = lambda u: 0.5 * u + 0.28 / 4.2 * (1 - math.cos(4.2 * u))
    X, Y0, Y1 = lambda u: -1 + 1.9 * u, -1.0, 0.05
    low, high = lambda u: (X(u), Y0 + F(u)), lambda u: (X(u), Y1 + 1.6 * G(u))
    x, h = 0.56, 0.12
    f.part("ground", "white").line((X(0), Y0), (X(1.02), Y0)).line((X(0), Y1), (X(1.02), Y1)).label("x", X(x), Y0 - 0.11)
    f.part("stream", "blue").curve(low, 0, 1).label("F", 1.02, Y0 + F(1))
    f.part("gathered", "gold").curve(high, 0, 1).label("G", 1.02, Y1 + 1.6 * G(1))
    f.part("area", "blue", 0, 1, 0.4)
    for i in range(1, 15):
        f.line((X(x * i / 14), Y0), low(x * i / 14))
    slope = 1.6 * F(x) / 1.9
    f.part("slope", "white", 1).line((X(x) - 0.42, high(x)[1] - 0.42 * slope), (X(x) + 0.42, high(x)[1] + 0.42 * slope)).dot(*high(x), 0.3)
    f.part("rise", "rose", 1, 3).line(high(x), (X(x + h), high(x)[1]), high(x + h)).label("h", X(x + h / 2), high(x)[1] - 0.1)
    f.part("strip", "gold", 2)
    for i in range(7):
        f.line((X(x + h * i / 6), Y0), low(x + h * i / 6))
    ends = [F(x + h * i / 40) for i in range(41)]
    f.part("lowest", "mint", 3).line((X(x) - 0.12, Y0 + min(ends)), (X(x + h) + 0.12, Y0 + min(ends)))
    f.part("greatest", "rose", 3).line((X(x) - 0.12, Y0 + max(ends)), (X(x + h) + 0.12, Y0 + max(ends)))
    return f


def room() -> Figure:
    f, n = Figure(), 23
    rng = random.Random(int(hashlib.sha256(b"room").hexdigest(), 16))
    days = sorted(rng.sample(range(365), n))
    at = lambda d: (0.9 * math.sin(TAU * d / 365), 0.9 * math.cos(TAU * d / 365))
    f.part("year", "violet").circle(0, 0, 0.9)
    f.part("people", "gold")
    for d in days:
        f.dot(*at(d), 0.24)
    f.part("one", "rose", 1, 1).dot(*at(days[4]), 0.12, RING).dot(*at(days[4]), 0.4)
    f.part("pairs", "blue", 4, glow=0.12)
    for i in range(n):
        for j in range(i):
            f.line(at(days[i]), at(days[j]))
    return f


def far() -> Figure:
    """n = 10: row 20 of the falling light, whose middle number is 184756 = 4 x 11 x 13 x 17 x 19"""
    f, n = Figure(), 10
    primes = [q for q in range(2, 200) if all(q % d for d in range(2, q))]
    between = [q for q in primes if n < q <= 2 * n]
    mid = math.comb(2 * n, n)
    rest = mid // math.prod(between)
    assert mid % math.prod(between) == 0
    f.part("row", "blue", 1, 5)
    for k in range(2 * n + 1):
        if k != n:
            f.line((-1 + k / n, -0.1), (-1 + k / n, -0.1 + 0.95 * math.comb(2 * n, k) / mid))
    f.part("middle", "gold", 1, 5).line((0, -0.1), (0, 0.85)).dot(0, 0.85, 0.34).label(str(mid), 0, 1.02)
    f.part("axis", "white", 2, 5).line((-1, -0.65), (1, -0.65)).label("n", -1, -0.85).label("2n", 1, -0.85)
    f.part("primes", "rose", 2, 5)
    for q in between:
        f.dot(-1 + 2 * (q - n) / n, -0.65, 0.34).label(str(q), -1 + 2 * (q - n) / n, -0.85)
    f.part("product", "white", 3, 3).label(f"{mid} = {rest}" + "".join(rf" \cdot {q}" for q in between), 0, -1.1)
    top = 199
    X, Y = lambda x: -1 + 2 * x / top, lambda c: -0.85 + 1.75 * c / 46
    f.part("stairs", "gold", 6)
    pts, c = [(X(2), Y(0))], 0
    for q in primes:
        pts += [(X(q), Y(c)), (X(q), Y(c + 1))]
        c += 1
    f.line(*pts)
    f.part("curve", "blue", 6).curve(lambda x: (X(x), Y(x / math.log(x))), 4, top, 60).label(r"\frac{x}{\ln x}", 0.82, 0.25)
    return f


FIGURES = {f.__name__: f for f in (bridges, sieve, sky, lights, turn, still, stars, ring, squares, cut, falling, necklace, sweep, rising, room, far)}


# ---------------------------------------------------------------- likenesses: what each light looks like from the bank


class Likeness:
    """Strands [phase, white, x, y, z, x, y, z, ...] and dots [x, y, z, size, kind], in metres; y = 0 is the water"""

    def __init__(self, name: str):
        self.rng = random.Random(int(hashlib.sha256(name.encode()).hexdigest(), 16))
        self.lines: list[list[float]] = []
        self.dots: list[list[float]] = []

    def strand(self, pts, white=0.0):
        self.lines.append([round(self.rng.random(), 3), round(white, 2), *(round(v, 3) + 0.0 for p in pts for v in p)])

    def dot(self, x, y, z=0.0, size=1.0, kind=FULL):
        self.dots.append([round(x, 3) + 0.0, round(y, 3) + 0.0, round(z, 3) + 0.0, size, kind])


Y = 1.95  # the middle of a flat likeness


def of_bridges(k: Likeness):
    land = [(0.55, 0.0), (1.5, 3.4), (1.6, -2.6), (-1.75, 0.3)]
    for a, b, s in SEVEN:
        (x0, z0), (x1, z1) = land[a], land[b]
        d = math.hypot(x1 - x0, z1 - z0)
        nx, nz = (z1 - z0) / d, -(x1 - x0) / d
        for j in range(4):
            pts = []
            for i in range(17):
                t = i / 16
                g = t * 9 + j * TAU / 4
                w = s * 0.42 * math.sin(math.pi * t) + 0.06 * math.cos(g)
                pts.append((x0 + (x1 - x0) * t + nx * w, 0.16 + (0.55 + 0.28 * d) * math.sin(math.pi * t) + 0.06 * math.sin(g), z0 + (z1 - z0) * t + nz * w))
            k.strand(pts)
    for x, z in land:
        k.dot(x, 0.32, z, 0.95)


def of_sieve(k: Likeness):
    for n in range(1, 101):
        prime = n > 1 and all(n % d for d in range(2, math.isqrt(n) + 1))
        a, r, h, ph = n * 2.399963, 0.2 * math.sqrt(n), 1.2 + 2.2 * k.rng.random(), k.rng.random() * 9
        k.strand([(r * math.cos(a) + 0.1 * math.sin(t * 1.0 + ph) * t / 5, h * t / 5, r * math.sin(a) * 1.4) for t in range(6)], 0.8 if prime else 0.0)


def of_sky(k: Likeness):
    for i in range(8):
        for j in range(8):
            if i == j or k.rng.random() < 0.5:
                k.dot((3.5 - j) * 0.46, 3.5 - i * 0.4, (k.rng.random() - 0.5) * 0.4, 1.15 if i == j else 0.62)
    for s in range(3):
        k.strand([(1.75 - 3.5 * t / 24, 3.62 - 3.02 * t / 24 + 0.05 * math.sin(t * 0.67 + s * 2.1), 0.05 * math.cos(t * 0.67 + s * 2.1)) for t in range(25)])


def of_lights(k: Likeness):
    ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, (x - a) / (b - a))))
    for j in range(6):
        x, z = -1.75 + j * 0.7, -1.2 + j * 0.55
        for s in range(10):
            way, pts = (1 if s % 2 else -1), []
            for i in range(19):
                t = i / 18
                r = 0.27 - 0.17 * ease(0, 0.76, t) ** 0.75 + 0.06 * math.exp(-(((t - 0.785) * 26) ** 2))
                r += (0.12 * math.sqrt(max(1 - ((t - 0.9) / 0.1) ** 2, 0)) - r) * ease(0.8, 0.84, t)
                a = TAU * s / 10 + way * t * 5.2
                pts.append((x + r * math.cos(a), t * 3.06, z + r * math.sin(a)))
            k.strand(pts, 0.1 * j)
        k.dot(x, 2.76, z, 1.25)


def of_turn(k: Likeness):
    for s in range(4):
        pts = []
        for i in range(41):
            u = i / 40
            g = u * 24 + s * TAU / 4
            r = 1.45 + 0.07 * math.cos(g)
            pts.append((-r * math.cos(math.pi * u), 1.9 + r * math.sin(math.pi * u) * 0.98, 0.07 * math.sin(g)))
        k.strand(pts)
    k.dot(1.45, 1.9, 0, 1.25)
    k.dot(0, 1.9, 0, 0.55)


def of_still(k: Likeness):
    for s in range(2):
        pts = []
        for i in range(97):
            u = i / 96
            r = 1.06 + 0.42 * math.cos(TAU * u + 1) + 0.02 * s
            pts.append((r * math.cos(3 * TAU * u), Y + r * math.sin(3 * TAU * u), 0.12 * math.sin(2 * TAU * u) + 0.05 * s))
        k.strand(pts, 0.3 * s)
    k.dot(0, Y, 0, 1.25)


def of_stars(k: Likeness):
    P = [(1.4 * math.sin(TAU * i / 6), Y + 1.4 * math.cos(TAU * i / 6)) for i in range(6)]
    for i in range(6):
        k.dot(*P[i], 0, 0.8)
        for j in range(i):
            k.strand([(P[i][0] + (P[j][0] - P[i][0]) * t / 6, P[i][1] + (P[j][1] - P[i][1]) * t / 6, 0.06 * math.sin(t * 2 + i + j)) for t in range(7)], 0.7 * ((i * 3 + j * 5) % 2))


def of_ring(k: Likeness):
    for a in range(-3, 4):
        for b in range(-3, 4):
            if a * a + b * b < 14:
                k.dot(a * 0.47, Y + b * 0.47, 0, 1.0 if a * a + b * b in (0, 5) else 0.42)
    for s in range(2):
        k.strand([((1.051 + 0.03 * s * math.sin(i)) * math.cos(TAU * i / 40), Y + (1.051 + 0.03 * s * math.sin(i)) * math.sin(TAU * i / 40), 0) for i in range(41)])


def flat(k: Likeness, pts, white=0.0):
    """A drawing that stands upright over the water; x to the right (the viewer faces +z, so right is -x)"""
    fine = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:], strict=False):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / 0.4))
        fine += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    k.strand([(-x, Y + y, 0.10 * math.sin(2 * x)) for x, y in [*fine, pts[-1]]], white)


def arc(x, y, r, a=0.0, b=TAU, n=32):
    return [(x + r * math.cos(a + (b - a) * i / n), y + r * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]


def square(x, y, s):
    return [(x, y), (x + s, y), (x + s, y + s), (x, y + s), (x, y)]


def of_squares(k: Likeness):
    s = 2.7
    b = s / math.sqrt(2)
    flat(k, square(-s / 2, -s / 2, s), 0.5)
    flat(k, square(-s / 2, -s / 2, b))
    flat(k, square(s / 2 - b, s / 2 - b, b))
    k.dot(0, Y, 0, 0.9)


def of_cut(k: Likeness):
    x, y, w = -1.6, -0.99, 3.2
    h = w * 2 / (1 + math.sqrt(5))
    flat(k, [(x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y)])
    for i in range(7):
        s, side = min(w, h), i % 4
        cx, cy, a = [(x + s, y, 180), (x, y + h - s, 90), (x + w - s, y + s, 0), (x + s, y + s, -90)][side]
        edge = [((x + s, y), (x + s, y + s)), ((x, y + h - s), (x + s, y + h - s)), ((x + w - s, y), (x + w - s, y + s)), ((x, y + s), (x + s, y + s))][side]
        flat(k, edge)
        flat(k, arc(cx, cy, s, math.radians(a), math.radians(a - 90), 8), 1)
        if side == 0:
            x, w = x + s, w - s
        elif side == 1:
            h -= s
        elif side == 2:
            w -= s
        else:
            y, h = y + s, h - s


def of_falling(k: Likeness):
    P = lambda r, c: ((c - r / 2) * 0.5, 1.5 - r * 0.48)
    for r in range(7):
        for c in range(r + 1):
            k.dot(-P(r, c)[0], Y + P(r, c)[1], 0, 0.55)
            if r < 6:
                flat(k, [P(r, c), P(r + 1, c)])
                flat(k, [P(r, c), P(r + 1, c + 1)])


def of_necklace(k: Likeness):
    flat(k, arc(0, 0, 1.35))
    for i in range(7):
        k.dot(1.35 * math.sin(TAU * i / 7), Y + 1.35 * math.cos(TAU * i / 7), 0, 1.3)


def of_sweep(k: Likeness):
    flat(k, arc(0, 0, 1.4))
    flat(k, [(-1.4, 0), (1.12, 1.26)], 1)
    flat(k, [(0, 0), (0.84, 0), (0.84, 1.12)])
    flat(k, [(0, 0), (0.84, 1.12)], 1)
    k.dot(1.4, Y, 0, 0.9)
    k.dot(-0.84, Y + 1.12, 0, 0.9)


def of_rising(k: Likeness):
    F = lambda u: 0.55 + 0.4 * math.sin(u * 7)
    G = lambda u: 0.55 * u + 0.4 / 7 * (1 - math.cos(u * 7))
    X = lambda u: -1.6 + 3.2 * u
    us = [i / 30 for i in range(31)]
    flat(k, [(X(u), -1.5 + 1.2 * F(u)) for u in us])
    flat(k, [(X(u), 0.1 + 2.1 * G(u)) for u in us], 1)
    for u in us[::3]:
        flat(k, [(X(u), -1.5), (X(u), -1.5 + 1.2 * F(u))])
    k.dot(-X(0.62), Y + 0.1 + 2.1 * G(0.62), 0, 0.9)
    k.dot(-X(0.62), Y - 1.5 + 1.2 * F(0.62), 0, 0.9)


def of_room(k: Likeness):
    flat(k, arc(0, 0, 1.4))
    a = [TAU * i / 11 + 0.4 * k.rng.random() for i in range(11)]
    P = [(1.4 * math.cos(t), 1.4 * math.sin(t)) for t in a]
    for i, (x, y) in enumerate(P):
        k.dot(-x, Y + y, 0, 0.9)
        for q in P[:i]:
            k.strand([(-x, Y + y, 0), (-q[0], Y + q[1], 0)])


def of_far(k: Likeness):
    pts, c = [(-1.6, -1.3)], 0
    for q in range(2, 54):
        if all(q % d for d in range(2, q)):
            x = -1.6 + q / 53 * 3.2
            pts += [(x, -1.3 + c * 0.17), (x, -1.3 + (c + 1) * 0.17)]
            c += 1
            k.dot(-x, Y - 1.3 + c * 0.17, 0, 0.55)
    flat(k, pts)


LIKENESSES = {f.__name__[3:]: f for f in (of_bridges, of_sieve, of_sky, of_lights, of_turn, of_still, of_stars, of_ring, of_squares, of_cut, of_falling, of_necklace, of_sweep, of_rising, of_room, of_far)}


def likeness(name: str) -> dict:
    k = Likeness(name)
    LIKENESSES[name](k)
    return {"lines": k.lines, "dots": k.dots}
