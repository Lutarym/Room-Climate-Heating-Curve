"""Turn recorder data into hourly rows for the analysis.

Pure Python: input are hourly statistics and state changes as plain values,
so the conversion can be tested without Home Assistant.

stats:  {entity_id: {hour_ts: (mean, min, max)}}
states: {entity_id: [(ts, state, attributes), ...]} sorted, first entry is the
        state at the window start.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Sequence
from dataclasses import asdict
from datetime import datetime, timedelta, tzinfo
from typing import Any

from .analysis.structs import Hour, HourRoom
from .analysis.ventilation import VentEvent, detect_events, minutes_per_hour
from .const import HEATING_MODES
from .model import plant_entities, room_list

HOUR = 3600.0
StateList = list[tuple[float, str, dict[str, Any] | None]]
OPEN_STATES = {"on", "open", "true"}
ACTIVE_STATES = {"on", "heat", "heating", "true", "open"}


def _float(v: Any) -> float | None:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if f == f else None


def segments(changes: StateList, start: float, end: float) -> Iterable[tuple[float, float, str, dict | None]]:
    """(from, to, state, attrs) pieces of the state timeline inside [start, end)."""
    if not changes:
        return
    for i, (ts, st, at) in enumerate(changes):
        nxt = changes[i + 1][0] if i + 1 < len(changes) else end
        a, b = max(ts, start), min(nxt, end)
        if b > a:
            yield a, b, st, at


def minutes_where(changes: StateList, start: float, pred: Callable[[str, dict | None], bool]) -> float | None:
    """Minutes within the hour where pred is true; None without any data."""
    total = 0.0
    seen = False
    for a, b, st, at in segments(changes, start, start + HOUR):
        if st in ("unavailable", "unknown"):
            continue
        seen = True
        if pred(st, at):
            total += b - a
    return total / 60.0 if seen else None


def weighted_mean(changes: StateList, start: float, value: Callable[[str, dict | None], float | None]) -> tuple[float | None, float | None, float | None]:
    """Time weighted mean, min and max of a numeric value within the hour."""
    s = w = 0.0
    lo = hi = None
    for a, b, st, at in segments(changes, start, start + HOUR):
        v = value(st, at)
        if v is None:
            continue
        s += v * (b - a)
        w += b - a
        lo = v if lo is None else min(lo, v)
        hi = v if hi is None else max(hi, v)
    return (s / w if w > 0 else None), lo, hi


def last_value(changes: StateList, until: float) -> float | None:
    val = None
    for ts, st, _ in changes:
        if ts >= until:
            break
        f = _float(st)
        if f is not None:
            val = f
    return val


def _state_value(st: str, _at: dict | None) -> float | None:
    return _float(st)


def _attr(name: str) -> Callable[[str, dict | None], float | None]:
    def get(_st: str, at: dict | None) -> float | None:
        return _float((at or {}).get(name))

    return get


def in_window(local: datetime, start: str, end: str, extra_h: float = 0.0) -> bool:
    """Local time lies in the daily window [start, end + extra) (may wrap midnight)."""
    sh, sm = (int(x) for x in start.split(":"))
    eh, em = (int(x) for x in end.split(":"))
    t = local.hour * 60 + local.minute
    s = sh * 60 + sm
    e = (eh * 60 + em + int(extra_h * 60)) % 1440
    if s == e:
        return False
    return s <= t < e if s < e else (t >= s or t < e)


class Source:
    """Numeric value per hour from statistics, else from the state history."""

    def __init__(self, stats: dict[str, dict[float, tuple]], states: dict[str, StateList]) -> None:
        self.stats = stats
        self.states = states

    def mean(self, entity: str | None, ts: float, attr: str | None = None) -> tuple[float | None, float | None, float | None]:
        if not entity:
            return None, None, None
        if attr is None:
            row = self.stats.get(entity, {}).get(ts)
            if row is not None and row[0] is not None:
                return row
        ch = self.states.get(entity)
        if ch:
            return weighted_mean(ch, ts, _attr(attr) if attr else _state_value)
        return None, None, None

    def value(self, entity: str | None, ts: float, attr: str | None = None) -> float | None:
        return self.mean(entity, ts, attr)[0]

    def minutes(self, entity: str | None, ts: float, pred) -> float | None:
        ch = self.states.get(entity or "")
        return minutes_where(ch, ts, pred) if ch else None


def _temp_attr(entity: str | None, kind: str) -> str | None:
    if entity and entity.startswith(("climate.", "weather.")):
        return "current_temperature" if kind == "temp" else "current_humidity"
    return None


def _active(st: str, at: dict | None) -> bool:
    if st in ACTIVE_STATES:
        return True
    f = _float(st)
    return f is not None and f > 50.0  # power sensor in W


def ventilation(model: dict[str, Any], states: dict[str, StateList], start: float, end: float) -> dict[str, list[VentEvent]]:
    """Detected airing events per room from the fine state history."""
    rejected = model["feedback"]["rejected_ventilation"]
    out: dict[str, list[VentEvent]] = {}
    for r in room_list(model):
        te, he = r["temp_entity"], r["hum_entity"]
        ta, ha = _temp_attr(te, "temp"), _temp_attr(he, "hum")
        temps = [(t, _float((a or {}).get(ta)) if ta else _float(s)) for t, s, a in states.get(te or "", []) if t >= start - 3 * HOUR]
        hums = [(t, _float((a or {}).get(ha)) if ha else _float(s)) for t, s, a in states.get(he or "", []) if t >= start - 3 * HOUR]
        temps = [(t, v) for t, v in temps if v is not None and t < end]
        hums = [(t, v) for t, v in hums if v is not None and t < end]
        if len(temps) < 3:
            continue
        events = detect_events(temps, hums, r["vent_sensitivity"])
        rej = set(rejected.get(r["id"], []))
        out[r["id"]] = [e for e in events if not any(abs(e.start - x) < 1800 for x in rej)]
    return out


def build_hours(
    model: dict[str, Any],
    hour_starts: Sequence[float],
    stats: dict[str, dict[float, tuple]],
    states: dict[str, StateList],
    tz: tzinfo,
    vent: dict[str, list[VentEvent]] | None = None,
) -> list[Hour]:
    """One Hour per hour start."""
    src = Source(stats, states)
    pe = plant_entities(model)
    plant = model["plant"]
    rooms = room_list(model)
    vent_min = {rid: minutes_per_hour(evs) for rid, evs in (vent or {}).items()}
    out: list[Hour] = []
    for ts in hour_starts:
        h = Hour(ts=ts)
        h.outdoor_main = src.value(plant["outdoor_main"], ts, _temp_attr(plant["outdoor_main"], "temp"))
        h.outdoor_compare = src.value(plant["outdoor_compare"], ts, _temp_attr(plant["outdoor_compare"], "temp"))
        h.outdoor_wp = src.value(pe.get("outdoor_wp"), ts)
        h.flow = src.value(pe.get("flow"), ts)
        h.ret = src.value(pe.get("return"), ts)
        h.flow_target = src.value(pe.get("flow_target"), ts)
        if plant["buffer"]["present"]:
            h.buffer_flow = src.value(plant["buffer"]["flow_entity"], ts)
        h.heat_w = src.value(pe.get("heat_power"), ts)
        h.elec_w = src.value(pe.get("elec_power"), ts)
        h.pv_w = src.value(plant["pv_entity"], ts)
        pts = [src.value(pe.get(k), ts) for k in ("curve_flow_cold", "curve_flow_warm", "curve_outdoor_cold", "curve_outdoor_warm")]
        if all(p is not None for p in pts):
            h.curve = tuple(round(p * 2) / 2 for p in pts)  # type: ignore[assignment]
        shift = src.value(pe.get("shift"), ts)
        h.shift = round(shift) if shift is not None else (0.0 if h.curve else None)
        h.heating_limit = src.value(pe.get("heating_limit"), ts)
        direct = src.minutes(pe.get("heating_mode"), ts, lambda s, a: _float(s) == 1)
        if direct is not None and direct >= 30:
            h.curve = None  # direct flow temperature, no curve active
        h.dhw_min = src.minutes(pe.get("valve_dhw"), ts, lambda s, a: _float(s) == 1) or 0.0
        h.defrost_min = src.minutes(pe.get("defrost"), ts, lambda s, a: _float(s) == 1) or 0.0
        heat_min = src.minutes(pe.get("operating_mode"), ts, lambda s, a: _float(s) in HEATING_MODES)
        if heat_min is not None:
            h.heating = heat_min >= 30
        h.compressor_starts_24h = src.value(pe.get("compressor_starts"), ts)
        h.short_runs_24h = src.value(pe.get("short_runs"), ts)

        local = datetime.fromtimestamp(ts + 1800, tz)
        for r in rooms:
            te = r["temp_entity"]
            if not te:
                continue
            mean, lo, hi = src.mean(te, ts, _temp_attr(te, "temp"))
            hr = HourRoom(temp=mean, temp_min=lo, temp_max=hi)
            hr.hum = src.value(r["hum_entity"], ts, _temp_attr(r["hum_entity"], "hum"))
            hr.valve = src.value(r["valve"], ts)
            if r["thermostat"]:
                hr.target = src.value(r["thermostat"], ts, "temperature")
            if hr.target is None and r["setback"]["enabled"] and in_window(local, r["setback"]["start"], r["setback"]["end"]):
                hr.target = r["setback"]["target"]
            if hr.target is None:
                hr.target = r["target"]
            win = 0.0
            for c in r["contacts"]:
                m = src.minutes(c, ts, lambda s, a: s in OPEN_STATES)
                win = max(win, m or 0.0)
            hr.window_min = win
            hr.vent_min = vent_min.get(r["id"], {}).get(ts, 0.0)
            if r["setback"]["enabled"]:
                recovery = 4.0 if r["surface"] in ("floor", "floor_rtl", "wall") else 2.0
                hr.setback = in_window(local, r["setback"]["start"], r["setback"]["end"], recovery)
            if plant["extra_heat"] and r["extra_heat"]:
                hr.extra_min = src.minutes(r["extra_heat"], ts, _active) or 0.0
            h.rooms[r["id"]] = hr
        out.append(h)
    return out


def contact_open_share(states: dict[str, StateList], entities: Iterable[str], start: float, end: float) -> dict[str, float]:
    out = {}
    for e in entities:
        open_s = total = 0.0
        for a, b, st, _ in segments(states.get(e, []), start, end):
            if st in ("unavailable", "unknown"):
                continue
            total += b - a
            if st in OPEN_STATES:
                open_s += b - a
        if total > 0:
            out[e] = open_s / total
    return out


def hour_starts(start: datetime, end: datetime) -> list[float]:
    t = start.replace(minute=0, second=0, microsecond=0)
    out = []
    while t < end:
        out.append(t.timestamp())
        t += timedelta(hours=1)
    return out


def hour_to_dict(h: Hour) -> dict[str, Any]:
    d = asdict(h)
    d["rooms"] = {k: {kk: vv for kk, vv in v.items() if vv is not None and not (kk.endswith("_min") and kk not in ("temp_min",) and vv == 0.0) and vv is not False} for k, v in d["rooms"].items()}
    return {k: v for k, v in d.items() if v is not None}


def hour_from_dict(d: dict[str, Any]) -> Hour:
    rooms = {k: HourRoom(**v) for k, v in (d.get("rooms") or {}).items()}
    fields = {k: v for k, v in d.items() if k != "rooms" and k in Hour.__dataclass_fields__}
    if fields.get("curve") is not None:
        fields["curve"] = tuple(fields["curve"])
    return Hour(**fields, rooms=rooms)
