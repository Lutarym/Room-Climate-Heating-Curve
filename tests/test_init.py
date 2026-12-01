"""Full setup with a real recorder, imported statistics and the websocket API."""

from datetime import timedelta

from homeassistant.components.recorder.models import StatisticMeanType
from homeassistant.components.recorder.statistics import async_import_statistics
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.components.recorder.common import (
    async_wait_recording_done,
)

from custom_components.room_climate.const import DOMAIN

from .sim import simulate

P = "heishamon_10_0_0_5"


def _import(hass, entity_id, unit, rows):
    async_import_statistics(
        hass,
        {
            "mean_type": StatisticMeanType.ARITHMETIC,
            "has_sum": False,
            "name": None,
            "source": "recorder",
            "statistic_id": entity_id,
            "unit_class": "temperature" if unit == "°C" else None,
            "unit_of_measurement": unit,
        },
        [{"start": s, "mean": v, "min": v, "max": v} for s, v in rows],
    )


MODEL = {
    "card": {
        "type": "custom:room-climate-card",
        "floors": [{"name": "EG", "height": 2.6, "rooms": [
            {"id": "wohnen", "name": "Wohnzimmer", "type": "room", "w": 5, "d": 6, "temp_entity": "sensor.wohnen_t"},
            {"id": "bad", "name": "Bad", "type": "bath", "w": 2, "d": 4, "temp_entity": "sensor.bad_t"},
            {"id": "schlaf", "name": "Schlafzimmer", "type": "room", "w": 3.5, "d": 4, "temp_entity": "sensor.schlaf_t"},
        ]}],
    },
    "rooms": {
        "wohnen": {"surface": "radiator", "control": "fixed", "target": 21},
        "bad": {"surface": "radiator", "control": "fixed", "target": 23},
        "schlaf": {"surface": "floor", "control": "thermostat", "target": 19, "valve": "sensor.schlaf_valve"},
    },
    "plant": {"heishamon": P, "outdoor_main": "sensor.aussen", "heat_pump_kw": 9},
}


async def test_full(setup, hass: HomeAssistant, hass_ws_client) -> None:
    sim = simulate(days=30)
    end = dt_util.utcnow().replace(minute=0, second=0, microsecond=0)
    starts = [end - timedelta(hours=len(sim) - i) for i in range(len(sim))]
    series = {
        "sensor.aussen": ("°C", lambda h: h.outdoor_main),
        f"sensor.{P}_top14": ("°C", lambda h: h.outdoor_wp),
        f"sensor.{P}_top6": ("°C", lambda h: h.flow),
        f"sensor.{P}_top5": ("°C", lambda h: h.ret),
        f"sensor.{P}_top29": ("°C", lambda h: h.curve[0]),
        f"sensor.{P}_top30": ("°C", lambda h: h.curve[1]),
        f"sensor.{P}_top31": ("°C", lambda h: h.curve[2]),
        f"sensor.{P}_top32": ("°C", lambda h: h.curve[3]),
        f"sensor.{P}_top15": ("W", lambda h: h.heat_w),
        f"sensor.{P}_top16": ("W", lambda h: h.elec_w),
        "sensor.wohnen_t": ("°C", lambda h: h.rooms["wohnen"].temp),
        "sensor.bad_t": ("°C", lambda h: h.rooms["bad"].temp),
        "sensor.schlaf_t": ("°C", lambda h: h.rooms["schlaf"].temp),
        "sensor.schlaf_valve": ("%", lambda h: h.rooms["schlaf"].valve),
    }
    for eid, (unit, fn) in series.items():
        hass.states.async_set(eid, "1", {"unit_of_measurement": unit, "state_class": "measurement"})
        _import(hass, eid, unit, [(s, fn(h)) for s, h in zip(starts, sim)])
    await async_wait_recording_done(hass)

    entry = MockConfigEntry(domain=DOMAIN, data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.room_climate_heating_curve_status").state == "setup"
    assert hass.states.get("sensor.room_climate_heating_curve_next_step").state.startswith("Setup missing")
    assert hass.states.get("sensor.room_climate_heating_curve_heat_load").state == "unavailable"

    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": f"{DOMAIN}/model/save", "model": MODEL})
    res = await ws.receive_json()
    assert res["success"], res
    assert list(res["result"]["model"]["rooms"]) == ["wohnen", "bad", "schlaf"]
    await hass.async_block_till_done()
    await async_wait_recording_done(hass)

    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 2, "type": f"{DOMAIN}/analysis/get"})
    res = await ws.receive_json()
    a = res["result"]["analysis"]
    assert a["data"]["hours"] >= 700, a.get("data")
    assert a["critical_room"] == "bad"
    assert abs(a["curve"]["recommended"]["flow_cold"] - 42.5) <= 1.5
    assert a["status"] in ("ready", "ok", "test_running")

    st = hass.states.get("sensor.room_climate_heating_curve_recommended_flow_at_cold_top29")
    assert st is not None and abs(float(st.state) - 42.5) <= 1.5, st
    assert hass.states.get("sensor.room_climate_heating_curve_critical_room").state == "Bad"
    hl = hass.states.get("sensor.room_climate_heating_curve_heat_load")
    assert hl is not None and float(hl.state) > 3
    assert hass.states.get("sensor.room_climate_heating_curve_next_step").state.startswith(("Recommendation ready", "The current", "Test running"))
    sw = hass.states.get("switch.room_climate_bad_in_calculation")
    assert sw is not None and sw.state == "on"

    await hass.services.async_call("switch", "turn_off", {"entity_id": "switch.room_climate_bad_in_calculation"}, blocking=True)
    await hass.async_block_till_done()
    assert hass.states.get("switch.room_climate_bad_in_calculation").state == "off"
    await ws.send_json({"id": 3, "type": f"{DOMAIN}/analysis/get"})
    a = (await ws.receive_json())["result"]["analysis"]
    assert a["critical_room"] != "bad"
