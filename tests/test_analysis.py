"""Tests of the pure analysis."""

import pytest

from custom_components.room_climate.analysis import psychro
from custom_components.room_climate.analysis.curve import (
    Requirement,
    curve_flow,
    fit_curve,
)
from custom_components.room_climate.analysis.engine import analyse
from custom_components.room_climate.analysis.structs import Settings
from custom_components.room_climate.analysis.ventilation import (
    detect_events,
    minutes_per_hour,
)

from .sim import ROOMS, START, TRUE_C, simulate


def test_psychro():
    assert psychro.dew_point(20, 50) == pytest.approx(9.3, abs=0.1)
    assert psychro.absolute_humidity(20, 50) == pytest.approx(8.6, abs=0.1)
    assert psychro.mold_risk(20, 60, -5) == "high"


def test_curve_flow():
    c = (35.0, 25.0, -15.0, 15.0)
    assert curve_flow(c, 0, -15) == 35
    assert curve_flow(c, 0, 0) == 30
    assert curve_flow(c, 2, 20) == 27


def test_fit_curve_covers_requirement():
    req = [Requirement(t, 30 - 0.4 * t, "x", False) for t in range(-15, 16)]
    a, b, *_ = fit_curve(req, -15, 15)
    assert a == pytest.approx(36, abs=0.5)
    assert b == pytest.approx(24, abs=0.5)


def _series(points):
    return [(START + m * 60, v) for m, v in points]


def test_ventilation_with_humidity():
    temps = [(m, 21.0) for m in range(0, 60, 5)] + [(60, 20.6), (65, 19.8), (70, 19.6)] + [
        (75 + 5 * k, 19.6 + 0.1 * k) for k in range(15)
    ]
    hums = [(m, 50.0) for m in range(0, 60, 5)] + [(65, 42.0), (70, 43.0)] + [(150, 49.0)]
    events = detect_events(_series(temps), _series(hums))
    assert len(events) == 1
    ev = events[0]
    assert ev.confirmed_by_humidity
    assert ev.drop_k == pytest.approx(1.4, abs=0.01)
    assert (ev.end - ev.start) / 60 <= 180
    assert sum(minutes_per_hour(events).values()) > 30


def test_heating_pause_is_not_ventilation():
    temps = [(m, 21.0 - 0.6 * (m >= 60)) for m in range(0, 120, 5)]
    hums = [(m, 50.0 + 1.5 * (m >= 60)) for m in range(0, 120, 5)]  # abs humidity stays
    assert detect_events(_series(temps), _series(hums)) == []


def test_engine_recovers_models_and_recommends():
    hours = simulate()
    res = analyse(hours, ROOMS, Settings(pv_peak_w=None))
    d = res.as_dict()
    rooms = d["rooms"]
    assert rooms["wohnen"]["model"]["c"] == pytest.approx(TRUE_C["wohnen"], rel=0.1)
    assert rooms["bad"]["model"]["c"] == pytest.approx(TRUE_C["bad"], rel=0.1)
    assert d["critical_room"] == "bad"
    rec = d["curve"]["recommended"]
    assert rec["flow_cold"] == pytest.approx(42.5, abs=1.5)
    assert rec["flow_warm"] == pytest.approx(31, abs=1.5)
    assert d["tau_hours"] in (6.0, 12.0, 24.0)
    assert res.status in ("ready", "ok")
    nxt = d["curve"]["next_step"]
    assert abs(nxt["flow_cold"] - 45) <= 2.0
    hl = d["heat_load"]
    assert hl["status"] == "ok"
    assert hl["h_w_per_k"] == pytest.approx(200, rel=0.1)
    assert d["periods"][0]["comfort"] is not None


def test_engine_heat_load_consultant():
    hours = simulate()
    s = Settings(consultant_kw=9.0, consultant_outdoor=-12.0, consultant_indoor=20.0, heat_pump_kw=9.0)
    hl = analyse(hours, ROOMS, s).as_dict()["heat_load"]
    assert hl["consultant"]["verdict"] == "lower"
    assert hl["heat_pump_ratio"] > 1


def test_engine_collecting_with_little_data():
    res = analyse(simulate(days=2), ROOMS, Settings())
    assert res.status == "collecting"


def test_open_door_zone():
    hours = simulate()
    d = analyse(hours, ROOMS, Settings(), zones=[["wohnen", "bad"]]).as_dict()
    assert d["rooms"]["bad"]["model"]["zone"].startswith("zone:")


def test_engine_heat_load_consultant_match():
    s = Settings(consultant_kw=6.6, consultant_outdoor=-12.0, consultant_indoor=20.0)
    assert analyse(simulate(), ROOMS, s).as_dict()["heat_load"]["consultant"]["verdict"] == "match"


def test_engine_ventilation_noise_excluded():
    """Unrecorded airing (temperature dips) must not shift the model."""
    import random
    hours = simulate()
    rnd = random.Random(5)
    for h in hours:
        if rnd.random() < 0.08:
            h.rooms["bad"].temp -= 2.0
            h.rooms["bad"].vent_min = 30
    d = analyse(hours, ROOMS, Settings()).as_dict()
    assert d["rooms"]["bad"]["model"]["c"] == pytest.approx(TRUE_C["bad"], rel=0.1)
