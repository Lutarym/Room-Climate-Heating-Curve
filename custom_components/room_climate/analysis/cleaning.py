"""Which hours count, and daily aggregation."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field
from statistics import median

from .structs import SLOW_SURFACES, Hour, RoomSpec, Settings

MAX_DHW_MIN = 15.0
MAX_DEFROST_MIN = 15.0
SUN_PV_SHARE = 0.3
MIN_VALID_HOURS_PER_DAY = 12

REASONS = (
    "not_heating",
    "dhw_defrost",
    "settling",
    "window",
    "ventilation",
    "setback",
    "target_change",
    "extra_heat",
    "sun",
    "no_data",
)


def settle_hours(surface: str, buffer: bool) -> float:
    """Hours a room needs after a curve change."""
    base = 48.0 if surface in SLOW_SURFACES else 12.0
    return base + (12.0 if buffer else 0.0)


def curve_key(h: Hour) -> tuple | None:
    if h.curve is None:
        return None
    return tuple(round(v * 2) / 2 for v in h.curve) + (round((h.shift or 0) * 2) / 2,)


def curve_changes(hours: Sequence[Hour]) -> list[float]:
    """Timestamps at which the active curve (points or shift) changed."""
    changes: list[float] = []
    last = None
    for h in sorted(hours, key=lambda x: x.ts):
        key = curve_key(h)
        if key is None:
            continue
        if last is not None and key != last:
            changes.append(h.ts)
        last = key
    return changes


def house_heating(h: Hour, outdoor: float | None) -> bool:
    """Hour is a real heating hour of the house."""
    if h.heating is False:
        return False
    limit = h.heating_limit if h.heating_limit is not None else 15.0
    if outdoor is None or outdoor >= limit:
        return False
    return True


@dataclass(slots=True)
class Validity:
    """Validity of every room-hour plus counters for the UI."""

    valid: dict[str, set[float]] = field(default_factory=lambda: defaultdict(set))
    reasons: dict[str, dict[str, int]] = field(default_factory=lambda: defaultdict(lambda: defaultdict(int)))
    house_hours: set[float] = field(default_factory=set)


def classify(
    hours: Sequence[Hour],
    rooms: Sequence[RoomSpec],
    outdoor: dict[float, float],
    settings: Settings,
) -> Validity:
    """Decide for every room and hour whether it is used for the curve."""
    hours = sorted(hours, key=lambda x: x.ts)
    changes = curve_changes(hours)
    v = Validity()
    prev_target: dict[str, float] = {}
    blocked_until: dict[str, float] = defaultdict(float)

    for h in hours:
        out = outdoor.get(h.ts)
        house_ok = house_heating(h, out)
        house_reason = None
        if not house_ok:
            house_reason = "not_heating"
        elif h.dhw_min > MAX_DHW_MIN or h.defrost_min > MAX_DEFROST_MIN:
            house_ok = False
            house_reason = "dhw_defrost"
        if house_ok:
            v.house_hours.add(h.ts)
        sunny = bool(
            settings.pv_peak_w and h.pv_w is not None and h.pv_w >= SUN_PV_SHARE * settings.pv_peak_w
        )
        last_change = max((c for c in changes if c <= h.ts), default=None)

        for spec in rooms:
            hr = h.rooms.get(spec.id)
            reason = None
            if hr is None or hr.temp is None:
                reason = "no_data"
            elif house_reason:
                reason = house_reason
            elif last_change is not None and h.ts - last_change < settle_hours(spec.surface, settings.buffer) * 3600:
                reason = "settling"
            elif hr.window_min > 0 or h.ts < blocked_until[spec.id]:
                reason = "window"
            elif hr.vent_min > 0:
                reason = "ventilation"
            elif hr.setback:
                reason = "setback"
            elif hr.extra_min > 0:
                reason = "extra_heat"
            elif sunny and spec.sun_exposed:
                reason = "sun"

            if hr is not None:
                if hr.window_min > 0:
                    blocked_until[spec.id] = h.ts + 2 * 3600  # this + 1 h recovery
                tgt = hr.target if hr.target is not None else spec.target
                if spec.id in prev_target and abs(tgt - prev_target[spec.id]) > 0.3:
                    blocked_until[spec.id] = max(blocked_until[spec.id], h.ts + 3 * 3600)
                    reason = reason or "target_change"
                prev_target[spec.id] = tgt

            if reason is None:
                v.valid[spec.id].add(h.ts)
            else:
                v.reasons[spec.id][reason] += 1
    return v


@dataclass(slots=True)
class RoomDay:
    """Daily (median) values of one room over its valid hours."""

    day: int
    hours: int
    temp: float
    target: float
    outdoor: float
    water: float
    flow: float
    valve: float | None


def water_temp(h: Hour) -> float | None:
    """Mean water temperature of the heating surfaces in this hour."""
    if h.flow is None:
        return None
    spread = (h.flow - h.ret) if h.ret is not None else 0.0
    supply = h.buffer_flow if h.buffer_flow is not None else h.flow
    return supply - spread / 2.0


def daily(
    hours: Sequence[Hour],
    rooms: Sequence[RoomSpec],
    validity: Validity,
    outdoor_damped: dict[float, float],
    utc_offset_s: float = 0.0,
) -> dict[str, list[RoomDay]]:
    """Aggregate valid room-hours to days using medians (robust to outliers)."""
    by_ts = {h.ts: h for h in hours}
    result: dict[str, list[RoomDay]] = {}
    for spec in rooms:
        groups: dict[int, list[float]] = defaultdict(list)
        for ts in validity.valid.get(spec.id, ()):
            groups[int((ts + utc_offset_s) // 86400)].append(ts)
        days: list[RoomDay] = []
        for day, tss in sorted(groups.items()):
            if len(tss) < MIN_VALID_HOURS_PER_DAY:
                continue
            temps, targets, outs, waters, flows, valves = [], [], [], [], [], []
            for ts in tss:
                h = by_ts[ts]
                hr = h.rooms[spec.id]
                w = water_temp(h)
                o = outdoor_damped.get(ts)
                if w is None or o is None or hr.temp is None:
                    continue
                temps.append(hr.temp)
                targets.append(hr.target if hr.target is not None else spec.target)
                outs.append(o)
                waters.append(w)
                flows.append(h.buffer_flow if h.buffer_flow is not None else h.flow)
                if hr.valve is not None:
                    valves.append(hr.valve)
            if len(temps) < MIN_VALID_HOURS_PER_DAY:
                continue
            days.append(
                RoomDay(
                    day=day,
                    hours=len(temps),
                    temp=median(temps),
                    target=median(targets),
                    outdoor=median(outs),
                    water=median(waters),
                    flow=median(flows),
                    valve=median(valves) if valves else None,
                )
            )
        result[spec.id] = days
    return result
