"""Stage 11, sieve: the sieve of light as engine-neutral descriptors (data/sieve-light.json).

Every number from 1 to 100 is a pillar woven from its prime factors, and 121 = 11 x 11 waits past the
edge. The app draws these and decides no layout of its own (CLAUDE.md rule 9). Nothing is random.
"""

from __future__ import annotations

import colorsys
import json
import math

from .files import DATA, config, write_stage
from .numtheory import factorize
from .schema import SIEVE_LIGHT_SCHEMA_VERSION

CONVENTIONS = {
    "units": "metres; +Y is up; right-handed; the water is y = 0",
    "pos": "[x, z]: number n stands at distance spacing * sqrt(n), at angle 2 pi sqrt(n) from +X towards +Z, so the squares line up on +X",
    "height": "height_per_ln * ln(n); 1 is a point of light at that height",
    "factors": "prime factors with repeats, one strand each, in the prime's colour",
    "yaw": "angle about +Y; heading(yaw) = (sin yaw, 0, cos yaw)",
    "wave_speed": "metres a second; what a touch does to another number happens when its ripple gets there",
}


def strands(n: int) -> list[int]:
    return factorize(n)


def colour(p: int, cfg: dict) -> str:
    if p in cfg["colours"]:
        return cfg["colours"][p]
    o = cfg["other_colours"]
    rgb = colorsys.hls_to_rgb((o["hue"] + p * o["hue_per_prime"]) % 1, o["lightness"], o["saturation"])
    return "#" + "".join(f"{round(c * 255):02x}" for c in rgb)


def number(n: int, cfg: dict) -> dict:
    q = math.sqrt(n)
    r, a = cfg["spacing"] * q, 2 * math.pi * q
    height = cfg["seed_height"] if n == 1 else cfg["height_per_ln"] * math.log(n)
    # + 0.0 turns a rounded -0.0 into 0.0
    return {"n": n, "pos": [round(r * math.cos(a), 4) + 0.0, round(r * math.sin(a), 4) + 0.0], "height": round(height, 4), "factors": strands(n), "hz": cfg["base_hz"] * n}


def build(cfg: dict) -> dict:
    beyond = cfg["beyond"] ** 2
    numbers = [number(n, cfg) for n in [*range(1, cfg["count"] + 1), beyond]]
    a = math.radians(cfg["start"]["bearing_deg"])
    x, z = cfg["start"]["radius"] * math.cos(a), cfg["start"]["radius"] * math.sin(a)
    return {
        "schema_version": SIEVE_LIGHT_SCHEMA_VERSION,
        "conventions": CONVENTIONS,
        "count": cfg["count"],
        "beyond": beyond,
        "base_hz": cfg["base_hz"],
        "wave_speed": cfg["wave_speed"],
        "roam_radius": cfg["roam_radius"],
        "start": {"pos": [round(x, 4), round(z, 4)], "yaw": round(math.atan2(-x, -z), 5)},
        "colours": {str(p): colour(p, cfg) for p in sorted({p for m in numbers for p in m["factors"]})},
        "numbers": numbers,
    }


def run() -> None:
    light = build(config()["sieve_light"])
    write_stage("sieve", light)
    DATA.mkdir(parents=True, exist_ok=True)
    path = DATA / "sieve-light.json"
    path.write_text(json.dumps(light, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"sieve: {len(light['numbers'])} pillars of light -> data/sieve-light.json ({path.stat().st_size / 1024:.0f} KB)")
