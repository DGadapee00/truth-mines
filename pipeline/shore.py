"""Stage 12, shore: two shores of eight places, the roots under the water, and every page as writing in light.

data/shore.json says where each light stands, what lies beneath it in the formal record, what is said on the way
from one to the next, and holds each page already typeset (pipeline/writing.py) with its figure
(pipeline/shore_figures.py). data/ink.json holds the outline of every glyph, and what an app needs to set short lines
of its own. The app draws these and decides no layout of its own (CLAUDE.md rule 9). Nothing is random.
"""

from __future__ import annotations

import json

from .files import DATA, PIPE, config, load_yaml, write_stage
from .schema import SHORE_SCHEMA_VERSION
from .shore_figures import FIGURES, likeness
from .writing import EM, MARK, Ink, parts_of, typeset

CONVENTIONS = {
    "units": "metres; +Y is up; right-handed; the water is y = 0; you stand at the origin and look along +Z, so left is +X",
    "turn": "how far round the arc a place stands, from 1 (left) to -1 (right); multiply by `spread` radians",
    "likeness": "metres, in the place's own ground: x across, y up, z away from you. A line is [phase, white, x, y, z, ...], a dot [x, y, z, size, kind]",
    "roots.nodes": "[turn, how far out from 0 at your feet to 1 at the lights, a bit for each place that rests on it]",
    "roots.edges": "[a, b]: b rests on a; one that only repeats a longer path is left out",
    "block": "thousandths of an em from the block's top left corner, y up. glyphs: outline, x, y, size, part; bars: x, y, width, height, part; "
    "lines: how many glyphs have been written by the end of each line. Part 0 is plain; part n is the nth part of the figure",
    "figure": "x and y from about -1 to 1, y up; a part shows from step `from` to step `to`. A dot is [x, y, size, kind]; kind 0 is a light, 1 a thin ring, 2 a haze",
    "kind": "of a dot: 0 is a light, 1 a thin ring, 2 a soft haze",
}
LETTERS = "".join(map(chr, range(32, 127))) + "–−×·½¼⅓′″’‘“”…éöπφθαλτω√≤≥≡≠≈∞→←↑↓°²³¹⁴⁵⁶⁷⁸⁹⁰ⁿ₀₁₂∣⌊⌋÷ℓ•"
BREAKS = (r"\to \exists", r"\to \forall", r"\leftrightarrow ", r"\land C", r"\land \tbinom", r"\exists c", r"\text{ from", r"\text{ times")


def under(nodes: dict, s: str) -> set[str]:
    seen, todo = set(), [s]
    while todo:
        for d in nodes[todo.pop()]["deps"]:
            if d not in seen:
                seen.add(d)
                todo.append(d)
    return seen


def turn_of(slot: int, count: int) -> float:
    return round(1 - 2 * slot / (count - 1), 4) + 0.0


def roots_of(places: list[dict], nodes: dict) -> dict:
    """Every landmark the places rest on, laid out from your feet (what is only granted) to the lights"""
    tips = {p["theorem"]: turn_of(p["slot"], len(places)) for p in places}
    below = {t: under(nodes, t) for t in tips}
    ids = sorted(set().union(*below.values(), tips), key=lambda i: (nodes[i]["depth"], i))
    every = {i: under(nodes, i) for i in ids}
    edges = [(d, i) for i in ids for d in sorted(nodes[i]["deps"]) if not any(d in every[e] for e in nodes[i]["deps"] if e != d)]
    levels = sorted({nodes[i]["depth"] for i in ids})
    rank = {i: 1 if i in tips else levels.index(nodes[i]["depth"]) / (len(levels) - 1) for i in ids}
    # across: start evenly spread in each level, then pull each idea towards what it touches, keeping neighbours apart
    rows: dict[float, list[str]] = {}
    for i in ids:
        rows.setdefault(rank[i], []).append(i)
    x = {i: (k + 0.5) / len(r) * 2 - 1 for r in rows.values() for k, i in enumerate(r)}
    near: dict[str, list[str]] = {i: [] for i in ids}
    for a, b in edges:
        near[a].append(b)
        near[b].append(a)
    for _ in range(60):
        x = {i: tips[i] if i in tips else 0.5 * x[i] + 0.5 * sum(x[j] for j in near[i]) / max(len(near[i]), 1) for i in ids}
        for r in rows.values():
            order = sorted((i for i in r if i not in tips), key=lambda i: (x[i], i))
            if len(order) > 3:
                for k, i in enumerate(order):
                    x[i] = 0.35 * x[i] + 0.65 * ((k + 0.5) / len(order) * 2 - 1)
    # a lone idea in its level still needs room: a small lean that depends only on its place in the list
    for k, i in enumerate(ids):
        if i not in tips and len(rows[rank[i]]) <= 3:
            x[i] = max(-1.05, min(1.05, x[i] + ((k * 0.6180339887) % 1 - 0.5) * 0.9))
    where = {i: k for k, i in enumerate(ids)}
    # what is only granted lies scattered along the bank, not on a ruled line
    out = {i: ((k * 0.7548776662) % 1) * 0.06 if rank[i] == 0 else rank[i] for k, i in enumerate(ids)}
    own = {i: sum(1 << k for k, t in enumerate(tips) if i == t or i in below[t]) for i in ids}
    return {
        "nodes": [[round(x[i], 3) + 0.0, round(out[i], 4), own[i]] for i in ids],
        "edges": [[where[a], where[b]] for a, b in edges],
        "below": [sorted(where[i] for i in below[t]) for t in tips],
        "tips": [where[t] for t in tips],
    }


def rows_of(tex: str) -> list[str]:
    """A long statement, broken before its arrows and its 'and's, wherever no brace is open"""
    if len(tex) < 64:
        return [tex]
    out, deep, start = [], 0, 0
    for i, c in enumerate(tex):
        deep += (c == "{") - (c == "}")
        if deep == 0 and i - start > 14 and any(tex.startswith(w, i) for w in BREAKS):
            out.append(tex[start:i])
            start = i
    return [*out, tex[start:]]


def flat(block: dict) -> dict:
    """A block in whole thousandths of an em"""
    m = lambda v: round(v * 1000)
    return {
        "w": m(block["w"]),
        "h": m(block["h"]),
        "glyphs": [v for g, x, y, s, t in block["glyphs"] for v in (g, m(x), m(y), m(s), t)],
        "bars": [v for x, y, w, h, t in block["bars"] for v in (m(x), m(y), m(w), m(h), t)],
        "lines": block["lines"],
    }


def figure(name: str, steps: list[str], ink: Ink, cfg: dict) -> dict:
    fig = FIGURES[name]()
    last = len(steps) - 1
    parts = []
    for p in fig.parts.values():
        said = [i for i, s in enumerate(steps) if p["id"] in parts_of(s)]
        gone = [i for i in said if not p["from"] <= i <= p["to"]]
        if gone:
            raise SystemExit(f"shore: {name}: step {gone[0]} speaks of '{p['id']}', which is not in the figure then")
        labels = [{"at": [x, y], **flat(typeset(ink, f"${t}$", 99))} for t, x, y in p["labels"]]
        parts.append({**p, "to": min(p["to"], last), "labels": labels})
    return {"size": cfg["figure_size"], "parts": parts}


def page(place: dict, ink: Ink, node: dict, record: str, cfg: dict) -> dict:
    p, name = place["page"], place["id"]
    tints = {part: i + 1 for i, part in enumerate(FIGURES[name]().parts)}
    unsaid = set().union(*(parts_of(s) for s in p["steps"])) - set(tints)
    if unsaid:
        raise SystemExit(f"shore: {name}: the figure has no part {sorted(unsaid)}")
    block = lambda text, t=None: flat(typeset(ink, text, cfg["measure"], t))
    shown = node["display"].replace('K\\"onigsberg', "Königsberg") if node["display"] and node["display_reviewed"] else ""
    formal = record.format(label=node["id"], depth=node["depth"]) + "".join(f"$${r}$$" for r in rows_of(shown) if shown)
    return {
        "says": block(p["says"]),
        "steps": [block(s, tints) for s in p["steps"]],
        "questions": [{"ask": block(q["ask"]), "answer": block(q["answer"])} for q in p["questions"]],
        "record": block(formal),
        "figure": figure(name, p["steps"], ink, cfg),
    }


def spoken(text: str) -> str:
    """A page's line for a screen reader: without marks; its formulas stay as LaTeX"""
    return MARK.sub(r"\1", text)


def build(content: dict, nodes: dict, cfg: dict) -> tuple[dict, dict]:
    ink = Ink()
    shores = []
    for shore in content["shores"]:
        places = shore["places"]
        ids = [p["id"] for p in places]
        if sorted(shore["order"]) != sorted(ids) or sorted(p["slot"] for p in places) != list(range(len(places))):
            raise SystemExit("shore: every place needs its own spot on the shore and its turn on the path")
        out = []
        for p in places:
            node = nodes[p["theorem"]]
            out.append(
                {
                    **{k: p[k] for k in ("id", "title", "question", "theorem", "hue", "after")},
                    **{k: p[k] for k in ("lead", "ask", "guess", "then") if k in p},
                    "turn": turn_of(p["slot"], len(places)),
                    "depth": node["depth"],
                    "likeness": likeness(p["id"]),
                    "page": page(p, ink, node, content["record"], cfg),
                    "words": {
                        "says": p["page"]["says"],
                        "steps": [spoken(s) for s in p["page"]["steps"]],
                        "questions": [[q["ask"], q["answer"]] for q in p["page"]["questions"]],
                    },
                }
            )
        shores.append({"order": shore["order"], "places": out, "roots": roots_of(places, nodes)})
    faces = {f: ink.table(f, LETTERS) for f in ("text", "label")}
    file = {
        "schema_version": SHORE_SCHEMA_VERSION,
        "conventions": CONVENTIONS,
        "reviewed": content["reviewed"],
        **{k: cfg[k] for k in ("eye", "out", "bank", "spread", "reading")},
        "measure": cfg["measure"],
        "shores": shores,
    }
    return file, {"schema_version": SHORE_SCHEMA_VERSION, "em": EM, "outlines": ink.outlines, "faces": faces}


def run() -> None:
    nodes = {n["id"]: n for n in json.loads((DATA / "graph.json").read_text(encoding="utf8"))["nodes"]}
    shore, ink = build(load_yaml(PIPE / "shore.yaml"), nodes, config()["shore"])
    write_stage("shore", shore)
    for name, obj in (("shore", shore), ("ink", ink)):
        path = DATA / f"{name}.json"
        path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
        what = f"{len(ink['outlines'])} glyphs" if name == "ink" else f"{sum(len(s['places']) for s in shore['shores'])} places"
        print(f"shore: {what} -> data/{name}.json ({path.stat().st_size / 1024:.0f} KB)")


