"""Read long-term statistics and state history from the recorder."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from homeassistant.components.recorder import get_instance, history
from homeassistant.components.recorder.statistics import statistics_during_period
from homeassistant.core import HomeAssistant

from .hourly import StateList
from .model import plant_entities, room_list

_LOGGER = logging.getLogger(__name__)


def numeric_entities(model: dict[str, Any]) -> set[str]:
    p = model["plant"]
    pe = plant_entities(model)
    ids = {pe[k] for k in pe if k not in ("operating_mode", "valve_dhw", "defrost", "heating_mode")}
    ids |= {p["outdoor_main"], p["outdoor_compare"], p["pv_entity"], p["buffer"]["flow_entity"]}
    for r in room_list(model):
        ids |= {r["temp_entity"], r["hum_entity"], r["valve"]}
    return {e for e in ids if e and e.startswith(("sensor.", "number.", "input_number."))}


def state_entities(model: dict[str, Any]) -> tuple[set[str], set[str]]:
    """(entities needing attributes, entities without)."""
    pe = plant_entities(model)
    p = model["plant"]
    plain = {pe.get(k) for k in ("operating_mode", "valve_dhw", "defrost", "heating_mode")}
    attrs: set[str] = set()
    for e in (p["outdoor_main"], p["outdoor_compare"]):
        if e and e.startswith(("climate.", "weather.")):
            attrs.add(e)
    for r in room_list(model):
        plain |= set(r["contacts"])
        plain |= {r["extra_heat"], r["valve"]}
        for e in (r["temp_entity"], r["hum_entity"]):
            if e and e.startswith(("climate.", "weather.")):
                attrs.add(e)
            else:
                plain.add(e)  # fine values for the ventilation detection
        if r["thermostat"]:
            attrs.add(r["thermostat"])
    for d in model["doors"]:
        plain.add(d.get("contact"))
    plain.discard(None)
    return attrs, {e for e in plain if e and e not in attrs}


def _fetch_stats(hass: HomeAssistant, start: datetime, end: datetime, ids: set[str]) -> dict[str, dict[float, tuple]]:
    if not ids:
        return {}
    raw = statistics_during_period(hass, start, end, ids, "hour", None, {"mean", "min", "max"})
    out: dict[str, dict[float, tuple]] = {}
    for sid, rows in raw.items():
        d = {}
        for row in rows:
            ts = row["start"]
            if isinstance(ts, datetime):
                ts = ts.timestamp()
            d[float(ts)] = (row.get("mean"), row.get("min"), row.get("max"))
        out[sid] = d
    return out


def _fetch_states(hass: HomeAssistant, start: datetime, end: datetime, ids: set[str], attrs: bool) -> dict[str, StateList]:
    if not ids:
        return {}
    raw = history.get_significant_states(
        hass,
        start,
        end,
        list(ids),
        include_start_time_state=True,
        significant_changes_only=False,
        minimal_response=False,
        no_attributes=not attrs,
    )
    out: dict[str, StateList] = {}
    for eid, states in raw.items():
        lst: StateList = []
        for st in states:
            ts = max(st.last_changed.timestamp(), start.timestamp()) if hasattr(st, "last_changed") else start.timestamp()
            lst.append((ts, st.state, dict(st.attributes) if attrs else None))
        lst.sort(key=lambda x: x[0])
        out[eid] = lst
    return out


async def fetch(
    hass: HomeAssistant,
    model: dict[str, Any],
    stats_start: datetime,
    states_start: datetime,
    end: datetime,
) -> tuple[dict[str, dict[float, tuple]], dict[str, StateList]]:
    """Statistics from stats_start, state history from states_start."""
    rec = get_instance(hass)
    num = numeric_entities(model)
    with_attrs, plain = state_entities(model)
    stats = await rec.async_add_executor_job(_fetch_stats, hass, stats_start, end, num)
    # numeric entities without statistics are read from the history as well
    plain |= {e for e in num if e not in stats}
    states = await rec.async_add_executor_job(_fetch_states, hass, states_start, end, plain, False)
    states.update(await rec.async_add_executor_job(_fetch_states, hass, states_start, end, with_attrs, True))
    return stats, states
