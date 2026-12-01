"""Model normalisation and hourly conversion."""

from datetime import UTC

from custom_components.room_climate.hourly import (
    build_hours,
    hour_from_dict,
    hour_to_dict,
    in_window,
    minutes_where,
)
from custom_components.room_climate.model import (
    normalize_model,
    plant_entities,
    room_specs,
    static_zones,
)


def _model():
    return normalize_model(
        {
            "card": {
                "type": "custom:room-climate-card",
                "floors": [
                    {"name": "EG", "rooms": [
                        {"name": "Wohnzimmer", "type": "room", "w": 5, "d": 6, "temp_entity": "sensor.wz_t", "contacts": ["binary_sensor.wz_fenster"]},
                        {"name": "Flur", "type": "hall", "w": 2, "d": 5, "temp_entity": "sensor.flur_t"},
                        {"name": "Wohnzimmer", "type": "room", "w": 1, "d": 1},
                    ]},
                    {"name": "OG", "rooms": [{"name": "Kinderzimmer 1", "type": "room", "w": 3, "d": 4, "temp_entity": "sensor.kz_t"}]},
                ],
            },
            "rooms": {"kinderzimmer_1": {"surface": "floor", "control": "fixed", "target": 21.5}},
            "doors": [{"rooms": ["wohnzimmer", "flur"], "mode": "open"}, {"rooms": ["wohnzimmer", "nope"], "mode": "open"}],
            "plant": {"heishamon": "heishamon_10_0_0_5", "entities": {"flow": "sensor.eigener_vorlauf"}},
        }
    )


def test_normalize():
    m = _model()
    assert "type" not in m["card"]
    ids = list(m["rooms"])
    assert ids == ["wohnzimmer", "flur", "wohnzimmer_2", "kinderzimmer_1"]
    assert m["rooms"]["wohnzimmer"]["in_calculation"] is True
    assert m["rooms"]["flur"]["in_calculation"] is False
    assert m["rooms"]["kinderzimmer_1"]["use"] == "kids"
    assert m["rooms"]["kinderzimmer_1"]["target"] == 21.5
    assert len(m["doors"]) == 1
    assert static_zones(m) == [["flur", "wohnzimmer"]]
    pe = plant_entities(m)
    assert pe["curve_flow_cold"] == "sensor.heishamon_10_0_0_5_top29"
    assert pe["flow"] == "sensor.eigener_vorlauf"
    specs = {s.id: s for s in room_specs(m)}
    assert specs["wohnzimmer"].area_m2 == 30
    assert specs["wohnzimmer_2"].in_calculation is False  # no sensor
    # ids are stable on the second pass
    assert list(normalize_model(m)["rooms"]) == ids


def test_window():
    from datetime import datetime
    assert in_window(datetime(2026, 1, 1, 23, 0), "22:00", "06:00")
    assert in_window(datetime(2026, 1, 1, 7, 30), "22:00", "06:00", 2)
    assert not in_window(datetime(2026, 1, 1, 12, 0), "22:00", "06:00", 2)


def test_minutes_where():
    ch = [(0.0, "off", None), (1800.0, "on", None), (2700.0, "off", None)]
    assert minutes_where(ch, 0.0, lambda s, a: s == "on") == 15


def test_build_hours():
    m = _model()
    t0 = 1_700_000_000 - 1_700_000_000 % 3600
    stats = {
        "sensor.wz_t": {t0: (20.5, 20.0, 21.0)},
        "sensor.heishamon_10_0_0_5_top29": {t0: (40.0, 40, 40)},
        "sensor.heishamon_10_0_0_5_top30": {t0: (30.0, 30, 30)},
        "sensor.heishamon_10_0_0_5_top31": {t0: (-10.0, -10, -10)},
        "sensor.heishamon_10_0_0_5_top32": {t0: (15.0, 15, 15)},
    }
    states = {
        "binary_sensor.wz_fenster": [(t0 - 100, "off", None), (t0 + 600, "on", None), (t0 + 900, "off", None)],
        "sensor.heishamon_10_0_0_5_top20": [(t0 - 100, "0", None), (t0 + 1200, "1", None)],
        "sensor.heishamon_10_0_0_5_top4": [(t0 - 100, "4", None)],
    }
    (h,) = build_hours(m, [t0], stats, states, UTC)
    assert h.curve == (40.0, 30.0, -10.0, 15.0)
    assert h.shift == 0.0
    assert h.heating is True
    assert h.dhw_min == 40
    assert h.rooms["wohnzimmer"].temp == 20.5
    assert h.rooms["wohnzimmer"].window_min == 5
    assert h.rooms["wohnzimmer"].target == 21.0
    back = hour_from_dict(hour_to_dict(h))
    assert back.curve == h.curve and back.rooms["wohnzimmer"].window_min == 5
