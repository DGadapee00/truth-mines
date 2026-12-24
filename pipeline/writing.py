"""Typesetting for writing in light: words and formulas as glyph outlines with exact places.

A headset cannot show a web page's text inside the scene, so the shore's pages are set here, once. A block is
a list of glyphs (which outline, where, how large, which part of the figure it speaks of) and of bars (the lines
of fractions and roots). Any engine that can draw an outline can draw the same page.

Between $ signs is LaTeX, set by ziamath in STIX Two Math; $$ sets it on a line of its own. [words](part) ties
words to a part of the page's figure. Everything is in ems, y up, from the top left corner of the block.
"""

from __future__ import annotations

import io
import re
import tarfile
import xml.etree.ElementTree as ET
from functools import cached_property
from pathlib import Path

import ziamath
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

from .fetch import source_path

EM = 1000  # outline units in one em
MATH = 0.88  # STIX has a taller x-height than the text face
LEAD, GAP = 1.24, 0.42  # line height, and the space above and below a formula on its own line
ziamath.config.svg2 = True
ziamath.config.precision = 4


class Face:
    """One font: its outlines, widths and kerning, in ems"""

    def __init__(self, name: str, font: TTFont):
        self.name, self.font = name, font
        self.cmap, self.glyphs, self.upm = dict(font.getBestCmap()), font.getGlyphSet(), font["head"].unitsPerEm
        lining = self._swaps("lnum")  # figures as tall as capitals: an old-style 1 looks like an i
        self.cmap.update({c: lining[g] for c, g in self.cmap.items() if chr(c).isdigit() and g in lining})

    def has(self, c: str) -> bool:
        return ord(c) in self.cmap

    def width(self, c: str) -> float:
        return self.glyphs[self.cmap[ord(c)]].width / self.upm

    def outline(self, glyph: str) -> str:
        pen = SVGPathPen(self.glyphs, ntos=lambda v: str(round(v)))
        k = EM / self.upm
        self.glyphs[glyph].draw(TransformPen(pen, (k, 0, 0, k, 0, 0)))
        return pen.getCommands()

    def _swaps(self, feature: str) -> dict[str, str]:
        if "GSUB" not in self.font:
            return {}
        gsub = self.font["GSUB"].table
        on = {i for r in gsub.FeatureList.FeatureRecord if r.FeatureTag == feature for i in r.Feature.LookupListIndex}
        subs = [getattr(t, "ExtSubTable", t) for i in sorted(on) for t in gsub.LookupList.Lookup[i].SubTable]
        return {a: b for t in subs if hasattr(t, "mapping") for a, b in t.mapping.items() if isinstance(b, str)}

    @cached_property
    def _pairs(self):
        if "GPOS" not in self.font:
            return []
        gpos = self.font["GPOS"].table
        on = {i for r in gpos.FeatureList.FeatureRecord if r.FeatureTag == "kern" for i in r.Feature.LookupListIndex}
        subs = [getattr(s, "ExtSubTable", s) for i in sorted(on) for s in gpos.LookupList.Lookup[i].SubTable]
        return [s for s in subs if type(s).__name__ == "PairPos"]

    def kern(self, a: str, b: str) -> float:
        g, h = self.cmap.get(ord(a)), self.cmap.get(ord(b))
        for s in self._pairs:
            if g not in s.Coverage.glyphs:
                continue
            if s.Format == 1:
                found = [r for r in s.PairSet[s.Coverage.glyphs.index(g)].PairValueRecord if r.SecondGlyph == h]
                if found:
                    return (getattr(found[0].Value1, "XAdvance", 0) or 0) / self.upm
            else:
                v = s.Class1Record[s.ClassDef1.classDefs.get(g, 0)].Class2Record[s.ClassDef2.classDefs.get(h, 0)].Value1
                x = getattr(v, "XAdvance", 0) or 0
                if x:
                    return x / self.upm
        return 0.0


def _packed(source: str, member: str) -> TTFont:
    with tarfile.open(source_path(source)) as t:
        return TTFont(io.BytesIO(t.extractfile(member).read()))


BINOM = re.compile(r"\\[tb]?binom\{([^{}]*)\}\{([^{}]*)\}")
PMOD = re.compile(r"\\pmod\s*(?:\{([^{}]*)\}|(\w))")
UNARY = re.compile(r"(^|[=(,{:]|\\le|\\ge|\\cdot)(\s*)-\s*(?=[\w\\])")


def tidy(tex: str) -> str:
    """LaTeX that ziamath sets as LaTeX would: no bar in a binomial, room around 'and', a minus sign close to its number"""
    tex = BINOM.sub(r"\\left(\\begin{matrix}\1\\\\\2\\end{matrix}\\right)", tex)
    tex = PMOD.sub(lambda m: rf"\;\;(\text{{mod }}{m.group(1) or m.group(2)})", tex)
    tex = tex.replace(r"\land", r"\;\land\;").replace(r"\bmod", r"\text{ mod }")
    return UNARY.sub(r"\1\2{-}", tex)


def faces() -> dict[str, Face]:
    stix = Path(ziamath.__file__).parent / "fonts" / "STIXTwoMath-Regular.ttf"
    return {
        "text": Face("text", _packed("cormorant-garamond", "package/files/cormorant-garamond-latin-600-normal.woff")),
        "label": Face("label", _packed("marcellus", "package/files/marcellus-latin-400-normal.woff")),
        "math": Face("math", TTFont(stix)),
    }


class Ink:
    """Every outline used, once. Outline 0 is a plain square, for bars."""

    def __init__(self):
        self.faces = faces()
        self.outlines = [f"M0 0H{EM}V{EM}H0Z"]
        self._at: dict[tuple[str, str], int] = {}
        self._order = self.faces["math"].font.getGlyphOrder()

    def glyph(self, face: str, name: str) -> int:
        key = (face, name)
        if key not in self._at:
            self._at[key] = len(self.outlines)
            self.outlines.append(self.faces[face].outline(name))
        return self._at[key]

    def char(self, face: str, c: str) -> tuple[int, float, float]:
        """Outline, width and size of a character; what a face lacks comes from the math face"""
        f, size = self.faces[face], 1.0
        if not f.has(c):
            f, size = self.faces["math"], MATH if face == "text" else 0.98
            if not f.has(c):
                raise SystemExit(f"writing: no face has a glyph for {c!r}")
        return self.glyph(f.name, f.cmap[ord(c)]), f.width(c) * size, size

    def table(self, face: str, chars: str) -> dict:
        """What the app needs to set a line of its own: outline, width and size by character, and kerning"""
        f = self.faces[face]
        known = [c for c in chars if f.has(c) and not c.isspace()]
        kern = {a + b: round(k, 3) for a in known for b in known if abs(k := f.kern(a, b)) >= 0.004}
        out = {c: [g, round(w, 4), s] for c in chars for g, w, s in [self.char(face, c)]}
        return {"chars": out, "kern": kern}

    def math(self, tex: str, size: float) -> dict:
        """A formula as glyphs [outline, x, y, size] and bars [x, y, w, h], from its own baseline"""
        m = ziamath.Latex(tidy(tex), size=100)
        root = ET.fromstring(m.svg())
        ns = "{http://www.w3.org/2000/svg}"
        k = size / 100
        box = {}
        for s in root.iter(ns + "symbol"):
            box[s.get("id")] = [float(v) for v in s.get("viewBox").split()]
        glyphs, bars, right = [], [], 0.0
        for e in root.iter():
            if e.tag == ns + "use":
                ident = e.get("href").lstrip("#")
                x0, y0, w0, _ = box[ident]
                if not w0:  # a space
                    continue
                z = float(e.get("width")) / w0
                x, y = float(e.get("x")) - x0 * z, float(e.get("y")) - y0 * z
                name = self._order[int(ident.rsplit("_", 1)[1])]
                glyphs.append([self.glyph("math", name), x * k, -y * k, z * 12 * k])
                right = max(right, float(e.get("x")) + float(e.get("width")))
            elif e.tag == ns + "rect":
                x, y, w, h = (float(e.get(a)) for a in ("x", "y", "width", "height"))
                bars.append([x * k, -(y + h) * k, w * k, h * k])
                right = max(right, x + w)
        _, top, _, tall = (float(v) for v in root.get("viewBox").split())
        if bars:  # a fraction or a root keeps a little air on either side
            air = 0.07 * size
            glyphs, bars, right = [[g, x + air, y, z] for g, x, y, z in glyphs], [[x + air, *r] for x, *r in bars], right + 2 * air / k
        return {"w": right * k, "up": -top * k, "down": (top + tall) * k, "glyphs": glyphs, "bars": bars}


MARK = re.compile(r"\[([^\]\[]+)\]\((\w+)\)")
MATHS = re.compile(r"(\$\$.+?\$\$|\$.+?\$)")


def parts_of(text: str) -> list[str]:
    """The parts of the figure a text speaks of, in order"""
    return list(dict.fromkeys(m.group(2) for m in MARK.finditer(text)))


def plain(text: str) -> str:
    return MARK.sub(r"\1", text)


def _spans(text: str):
    at = 0
    for m in MARK.finditer(text):
        yield text[at : m.start()], ""
        yield m.group(1), m.group(2)
        at = m.end()
    yield text[at:], ""


def _boxes(ink: Ink, text: str, face: str):
    """Unbreakable pieces (words, formulas, and what clings to them), and None where a line must end"""
    cur = {"w": 0.0, "up": 0.0, "down": 0.0, "glyphs": [], "bars": []}
    last = ""
    out = []

    def flush():
        nonlocal cur, last
        if cur["glyphs"]:
            out.append(cur)
        cur = {"w": 0.0, "up": 0.0, "down": 0.0, "glyphs": [], "bars": []}
        last = ""

    def join(b, tint):
        x = cur["w"]
        cur["glyphs"] += [[g, gx + x, gy, s, tint] for g, gx, gy, s in b["glyphs"]]
        cur["bars"] += [[bx + x, by, w, h, tint] for bx, by, w, h in b["bars"]]
        cur["w"] += b["w"]
        cur["up"], cur["down"] = max(cur["up"], b["up"]), max(cur["down"], b["down"])

    for span, tint in _spans(text):
        for piece in MATHS.split(span):
            if piece.startswith("$$"):
                flush()
                out.append({**ink.math(piece[2:-2], MATH * 1.12), "display": True, "tint": tint})
            elif piece.startswith("$"):
                join(ink.math(piece[1:-1], MATH), tint)
                last = ""
            else:
                for c in piece:
                    if c.isspace():
                        flush()
                        continue
                    g, w, s = ink.char(face, c)
                    x = ink.faces[face].kern(last, c) if last else 0.0
                    join({"glyphs": [[g, x, 0.0, s]], "bars": [], "w": w + x, "up": 0.7, "down": 0.25}, tint)
                    last = c
    flush()
    return out


def typeset(ink: Ink, text: str, measure: float, tints: dict[str, int] | None = None, face: str = "text") -> dict:
    """A block no wider than `measure` ems. `tints` numbers the parts of the figure from 1."""
    tints = tints or {}
    unknown = [p for p in parts_of(text) if p not in tints]
    if unknown:
        raise SystemExit(f"writing: no part {unknown} in the figure for: {text[:80]}")
    space = ink.faces[face].width(" ")
    lines: list[list[dict]] = [[]]
    wide = 0.0
    for b in _boxes(ink, text, face):
        if b.get("display"):
            if lines[-1]:
                lines.append([])
            lines[-1].append(b)
            lines.append([])
            wide = 0.0
            continue
        if lines[-1] and wide + space + b["w"] > measure:
            lines.append([])
            wide = 0.0
        wide += b["w"] + (space if lines[-1] else 0)
        lines[-1].append(b)
    glyphs, bars, y, w = [], [], 0.0, 0.0
    ends = []
    for line in filter(None, lines):
        shown = line[0].get("display")
        k = min(1.0, (measure - 1.2) / line[0]["w"]) if shown else 1.0
        if k < 0.6:
            raise SystemExit(f"writing: a formula is too wide to be read: {text[:80]}")
        up, down = max(b["up"] for b in line) * k, max(b["down"] for b in line) * k
        base = y - (up + GAP if shown else max(0.92, up + 0.14))
        x = 1.2 if shown else 0.0
        for b in line:
            for g in b["glyphs"]:
                t = g[4] if len(g) > 4 else b["tint"]
                glyphs.append([g[0], round(x + g[1] * k, 3), round(base + g[2] * k, 3), round(g[3] * k, 3), tints.get(t, 0)])
            for q in b["bars"]:
                t = q[4] if len(q) > 4 else b["tint"]
                bars.append([round(x + q[0] * k, 3), round(base + q[1] * k, 3), round(q[2] * k, 3), round(q[3] * k, 3), tints.get(t, 0)])
            x += b["w"] * k + space
        w = max(w, x - space)
        y = base - (down + GAP if shown else max(LEAD - 0.92, down + 0.1))
        ends.append(len(glyphs))
    return {"w": round(w, 3), "h": round(-y, 3), "glyphs": glyphs, "bars": bars, "lines": ends}
