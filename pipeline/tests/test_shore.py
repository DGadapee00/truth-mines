"""The shore's descriptors (pipeline/shore.py, shore_figures.py, writing.py), and the arithmetic its pages state."""

import json
import math

import pytest
from jsonschema import Draft202012Validator

from pipeline.files import DATA, PIPE, ROOT, config, load_yaml
from pipeline.shore import build, turn_of, under
from pipeline.shore_figures import FIGURES, LANDS, SEVEN, lamps_round
from pipeline.writing import MARK, MATHS, Ink, parts_of, tidy, typeset

GRAPH = DATA / "graph.json"
CONTENT = load_yaml(PIPE / "shore.yaml")
PLACES = [p for s in CONTENT["shores"] for p in s["places"]]
CFG = config()["shore"]


@pytest.fixture(scope="module")
def nodes():
    if not GRAPH.exists():
        pytest.skip("data/graph.json is not built")
    return {n["id"]: n for n in json.loads(GRAPH.read_text(encoding="utf8"))["nodes"]}


@pytest.fixture(scope="module")
def built(nodes):
    return build(CONTENT, nodes, CFG)


@pytest.fixture(scope="module")
def ink():
    return Ink()


def blocks(shore):
    for s in shore["shores"]:
        for p in s["places"]:
            g = p["page"]
            yield from (g["says"], *g["steps"], g["record"])
            for q in g["questions"]:
                yield from (q["ask"], q["answer"])


def test_matches_the_schemas(built):
    for name, obj in zip(("shore", "ink"), built, strict=True):
        schema = json.loads((ROOT / f"docs/schemas/{name}.schema.json").read_text(encoding="utf8"))
        errors = [f"{list(e.path)}: {e.message}"[:300] for e in Draft202012Validator(schema).iter_errors(json.loads(json.dumps(obj)))]
        assert not errors, errors[:5]


def test_the_same_every_time(nodes, built):
    assert json.dumps(build(CONTENT, nodes, CFG)) == json.dumps(built)


def test_small_enough(built):
    assert sum(len(json.dumps(o, separators=(",", ":"), ensure_ascii=False).encode()) for o in built) < 1_200_000


def test_every_place_can_be_reached(built):
    for shore in built[0]["shores"]:
        after = {p["id"]: p["after"] for p in shore["places"]}
        seen: set[str] = set()
        for name in shore["order"]:  # nothing asks for a place that comes later on the path
            assert set(after[name]) <= seen
            seen.add(name)
        assert not after[shore["order"][0]] and seen == set(after)


def test_a_guess_has_an_answer_for_each_choice():
    for p in PLACES:
        assert ("guess" in p) == ("ask" in p) == ("then" in p)
        assert len(p.get("guess", "ab")) == len(p.get("then", "ab")) == 2


def test_the_roots_are_the_formal_records(built, nodes):
    for shore in built[0]["shores"]:
        r = shore["roots"]
        names = sorted(set().union(*(under(nodes, p["theorem"]) | {p["theorem"]} for p in shore["places"])), key=lambda i: (nodes[i]["depth"], i))
        assert len(names) == len(r["nodes"])
        for a, b in r["edges"]:
            assert names[a] in nodes[names[b]]["deps"]
        up: dict[int, set[int]] = {}
        for a, b in r["edges"]:
            up.setdefault(b, set()).add(a)
        for k, p in enumerate(shore["places"]):  # leaving out the repeats loses nothing
            seen, todo = set(), [r["tips"][k]]
            while todo:
                for d in up.get(todo.pop(), ()):
                    if d not in seen:
                        seen.add(d)
                        todo.append(d)
            assert {names[i] for i in seen} == under(nodes, p["theorem"])
            assert r["nodes"][r["tips"][k]][:2] == pytest.approx([p["turn"], 1], abs=1e-3)


def test_what_the_shore_says_about_the_roots(nodes):
    below = {p["theorem"]: under(nodes, p["theorem"]) for p in PLACES}
    assert all("canth" in below[t] for t in below if t != "canth")
    assert all("efipi" in below[t] for t in ("pnt", "birthday"))
    assert all("binom" in below[t] for t in ("basel", "efipi", "fta", "pnt", "birthday"))


def test_places_stand_evenly_round():
    assert [turn_of(k, 8) for k in (0, 7)] == [1, -1]


# ---------------------------------------------------------------- writing


def test_no_line_is_wider_than_the_measure(built):
    for b in blocks(built[0]):
        assert 0 < b["w"] <= CFG["measure"] * 1000
        assert b["lines"][-1] == len(b["glyphs"]) // 5
        for i in range(0, len(b["glyphs"]), 5):
            g, x, y, s, _ = b["glyphs"][i : i + 5]
            assert 0 < g < len(built[1]["outlines"]) and -60 <= x <= CFG["measure"] * 1000 and -b["h"] - 60 <= y <= 0 and s >= 400


def test_a_formula_is_set_as_glyphs_and_bars(ink):
    b = typeset(ink, r"$\frac{1}{2}$", 25)
    assert len(b["glyphs"]) == 2 and len(b["bars"]) == 1
    top, bottom = sorted(b["glyphs"], key=lambda g: -g[2])
    assert top[2] > b["bars"][0][1] > bottom[2]


def test_a_binomial_has_no_bar_and_a_minus_sign_keeps_close(ink):
    assert not typeset(ink, r"$\binom{n}{k}$", 25)["bars"]
    minus, one = typeset(ink, r"$x = -1$", 25)["glyphs"][-2:]
    assert one[1] - minus[1] < 0.7
    assert tidy("a - b") == "a - b"


def test_marked_words_carry_their_part(ink):
    b = typeset(ink, "one [two](b) three", 25, {"a": 1, "b": 2})
    assert [g[4] for g in b["glyphs"]] == [0] * 3 + [2] * 3 + [0] * 5
    with pytest.raises(SystemExit):
        typeset(ink, "[two](c)", 25, {"a": 1})


def test_figures_are_as_tall_as_capitals(ink):
    f = ink.faces["text"]
    assert f.cmap[ord("1")] != f.font.getBestCmap()[ord("1")]


def test_every_part_is_there_when_a_step_speaks_of_it(built):
    for shore, content in zip(built[0]["shores"], CONTENT["shores"], strict=True):
        for p, c in zip(shore["places"], content["places"], strict=True):
            parts = {q["id"]: q for q in p["page"]["figure"]["parts"]}
            assert any(parts_of(s) for s in c["page"]["steps"]), p["id"]
            for i, s in enumerate(c["page"]["steps"]):
                for m in parts_of(s):
                    assert parts[m]["from"] <= i <= parts[m]["to"]
                    assert parts[m]["lines"] or parts[m]["dots"] or parts[m]["labels"]
            for text in (c["page"]["says"], *(t for q in c["page"]["questions"] for t in q.values())):
                assert not MARK.search(text) and "](" not in MATHS.sub("", text)


# ---------------------------------------------------------------- the mathematics in the drawings and on the pages


def prime(n: int) -> bool:
    return n > 1 and all(n % d for d in range(2, math.isqrt(n) + 1))


def dots(name, part):
    return FIGURES[name]().parts[part]["dots"]


def test_the_bridges():
    assert [sum(k in (a, b) for a, b, _ in SEVEN) for k in range(len(LANDS))] == [5, 3, 3, 3]


def test_the_lamps_keep_their_brightness_whatever_the_lake():
    for k in range(1, 7):
        r = 2**k / math.pi  # 2 steps between neighbours along the edge
        assert sum(1 / (x * x + (y + r) ** 2) for x, y in lamps_round(k, r)) == pytest.approx(math.pi**2 / 4)


def test_the_ring_passes_through_whole_points():
    s = 0.24
    at = {(round(x / s), round(y / s)) for x, y, _, _ in dots("ring", "circle")}
    assert at == {(a, b) for a in range(-4, 5) for b in range(-4, 5) if a * a + b * b == 13}


def test_the_new_sky_is_on_no_row():
    rows = [d[3] for d in dots("sky", "rows")]
    own = [d[3] for d in dots("sky", "own")]
    for r in range(6):
        assert rows[r * 6 : r * 6 + 6] != own and rows[r * 6 + r] != own[r]


def test_the_necklace_family_is_whole():
    f = FIGURES["necklace"]()
    assert len(f.parts["family"]["dots"]) + len(f.parts["familyo"]["dots"]) == 25


def test_the_far_view_counts_every_prime():
    assert len(FIGURES["far"]().parts["primes"]["dots"]) == 4  # 11, 13, 17, 19
    assert 184756 == math.comb(20, 10) == 4 * 11 * 13 * 17 * 19


def test_the_arithmetic_on_the_pages():
    miss = lambda k, days: math.prod((days - i) / days for i in range(k))
    assert math.factorial(4) + 1 == 25 and [p for p in range(21) if prime(p)] == [2, 3, 5, 7, 11, 13, 17, 19]
    assert all(any((math.factorial(101) + k) % d == 0 for d in range(2, 102)) for k in range(2, 102))
    assert abs(sum(1 / k**2 for k in range(1, 200000)) - math.pi**2 / 6) < 1e-5 and abs((1j**1j).real - 0.208) < 1e-3
    assert (29, 97, 101) == (25 + 4, 81 + 16, 100 + 1) and 64 + 1 == 49 + 16 == 65
    for p in filter(prime, range(5, 400)):
        two = any(math.isqrt(p - a * a) ** 2 == p - a * a for a in range(1, math.isqrt(p) + 1))
        assert two == (p % 4 == 1) and (p % 4 == 3 or (math.factorial((p - 1) // 2) ** 2 + 1) % p == 0)
    a, b, near = 1, 1, []
    for _ in range(5):
        a, b = a + 2 * b, a + b
        near.append((a, b))
        assert abs(a * a - 2 * b * b) == 1
    assert near == [(3, 2), (7, 5), (17, 12), (41, 29), (99, 70)]
    assert math.gcd(1071, 462) == 21 and 1071 - 2 * 462 == 147 and 462 - 3 * 147 == 21 and round(34 / 21, 3) == 1.619
    assert 11**4 == 14641 and 11**5 == 161051 and 0.0795 < math.comb(100, 50) / 2**100 < 0.0797
    assert pow(2, 100, 101) == 1 and len(str(2**100)) == 31 and (3**7 - 3) // 7 + 3 == 315
    assert min(n for n in range(2, 400) if not prime(n) and (2**n - 2) % n == 0) == 341 and 1024 == 3 * 341 + 1
    trip = lambda m, n: (m * m - n * n, 2 * m * n, m * m + n * n)
    assert trip(5, 2) == (21, 20, 29) and trip(10, 1) == (99, 20, 101)
    assert round(miss(23, 365), 4) == 0.4927 and miss(22, 365) > 0.5 and sum(range(23)) == 253 and 253 / 365 > math.log(2) and str(253 / 365)[:7] == "0.69315"
    assert (364 / 365) ** 253 < 0.5 < (364 / 365) ** 252 and miss(13, 100) < 0.5 < miss(12, 100)
    assert 1.386 < math.log(4) < 1.39 and round(100 * math.log(10)) == 230 and all(map(prime, (10007, 10009)))
