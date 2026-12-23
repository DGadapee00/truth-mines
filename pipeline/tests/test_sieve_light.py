"""The sieve of light's descriptors (pipeline/sieve_light.py). Nothing here reads set.mm."""

import json
import math

import pytest
from jsonschema import Draft202012Validator

from pipeline.files import ROOT, config
from pipeline.sieve_light import build

CFG = config()["sieve_light"]


@pytest.fixture(scope="module")
def light():
    return build(CFG)


def trial_division(n: int) -> list[int]:
    out, d = [], 2
    while n > 1:
        while n % d == 0:
            out.append(d)
            n //= d
        d += 1
    return out


def test_the_numbers_are_1_to_100_and_then_the_square_of_11(light):
    assert [m["n"] for m in light["numbers"]] == [*range(1, 101), 121]
    assert (light["count"], light["beyond"]) == (100, 121)


def test_strands_are_the_prime_factors(light):
    for m in light["numbers"]:
        assert m["factors"] == trial_division(m["n"])
        assert math.prod(m["factors"]) == m["n"]


def test_each_number_stands_on_the_square_root_spiral(light):
    for m in light["numbers"]:
        assert math.hypot(*m["pos"]) == pytest.approx(2.6 * math.sqrt(m["n"]), abs=1e-3)
        if math.isqrt(m["n"]) ** 2 == m["n"]:  # the squares line up on +X
            assert m["pos"][0] > 0 and m["pos"][1] == pytest.approx(0, abs=1e-3)


def test_height_and_note(light):
    for m in light["numbers"]:
        assert m["height"] == pytest.approx(0.55 if m["n"] == 1 else 1.75 * math.log(m["n"]), abs=1e-3)
        assert m["hz"] == 55 * m["n"]


def test_121_is_past_every_number_and_every_place_you_can_stand(light):
    far = math.hypot(*light["numbers"][-1]["pos"])
    assert far > max(math.hypot(*m["pos"]) for m in light["numbers"][:-1])
    assert far > light["roam_radius"]


def test_the_visitor_starts_in_a_clearing_with_2_3_5_and_7_in_view(light):
    x, z = light["start"]["pos"]
    yaw = light["start"]["yaw"]
    at = {m["n"]: m["pos"] for m in light["numbers"]}
    assert min(math.dist((x, z), p) for p in at.values()) > 1.5
    for n in (2, 3, 5, 7):
        dx, dz = at[n][0] - x, at[n][1] - z
        ahead = (dx * math.sin(yaw) + dz * math.cos(yaw)) / math.hypot(dx, dz)
        assert ahead > math.cos(math.radians(35)), n


def test_every_prime_has_a_colour(light):
    primes = {str(p) for m in light["numbers"] for p in m["factors"]}
    assert set(light["colours"]) == primes
    assert len(set(light["colours"].values())) == len(primes)


def test_schema_and_determinism(light):
    schema = json.loads((ROOT / "docs/schemas/sieve-light.schema.json").read_text(encoding="utf8"))
    Draft202012Validator(schema).validate(light)
    assert json.dumps(build(CFG)) == json.dumps(light)
