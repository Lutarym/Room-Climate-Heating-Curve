"""Heating load of the house from the energy signature."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass

from .structs import Hour, RoomSpec, Settings, r

MIN_DAYS = 7
MIN_HOURS_PER_DAY = 20
SETTLE_S = 24 * 3600
PV_FULL_LOAD_HOURS = 1.5  # sunny day: PV yield above peak x 1.5 h
MATCH_TOLERANCE = 0.15


@dataclass(slots=True)
class SignatureDay:
    day: int
    delta_t: float
    power_w: float
    indoor: float
    outdoor: float


def signature_days(
    hours: Sequence[Hour],
    rooms: Sequence[RoomSpec],
    outdoor: dict[float, float],
    settings: Settings,
    changes: Sequence[float],
    utc_offset_s: float = 0.0,
) -> tuple[list[SignatureDay], dict[str, int]]:
    """Daily mean heating power against indoor-outdoor difference."""
    heated = [s for s in rooms if s.heated and s.area_m2 > 0]
    excluded: dict[str, int] = defaultdict(int)
    groups: dict[int, list[Hour]] = defaultdict(list)
    for h in hours:
        groups[int((h.ts + utc_offset_s) // 86400)].append(h)

    days: list[SignatureDay] = []
    for day, hs in sorted(groups.items()):
        powers, indoors, outs = [], [], []
        pv_wh = 0.0
        extra = False
        for h in hs:
            if h.pv_w is not None:
                pv_wh += h.pv_w
            if any(hr.extra_min > 0 for hr in h.rooms.values()):
                extra = True
            o = outdoor.get(h.ts)
            if h.heat_w is None or o is None:
                continue
            area = temp_sum = 0.0
            for s in heated:
                hr = h.rooms.get(s.id)
                if hr is not None and hr.temp is not None:
                    temp_sum += hr.temp * s.area_m2
                    area += s.area_m2
            if area <= 0:
                continue
            powers.append(max(0.0, h.heat_w) * max(0.0, 60.0 - h.dhw_min) / 60.0)
            indoors.append(temp_sum / area)
            outs.append(o)
        start = day * 86400 - utc_offset_s
        if len(powers) < MIN_HOURS_PER_DAY:
            excluded["missing_data"] += 1
            continue
        if extra:
            excluded["extra_heat"] += 1
            continue
        if settings.pv_peak_w and pv_wh > settings.pv_peak_w * PV_FULL_LOAD_HOURS:
            excluded["sunny"] += 1
            continue
        if any(start - SETTLE_S <= c < start + 86400 for c in changes):
            excluded["settling"] += 1
            continue
        ti = sum(indoors) / len(indoors)
        to = sum(outs) / len(outs)
        days.append(SignatureDay(day, ti - to, sum(powers) / len(powers), ti, to))
    return days, dict(excluded)


def heat_load(
    days: Sequence[SignatureDay],
    rooms: Sequence[RoomSpec],
    settings: Settings,
    excluded: dict[str, int],
) -> dict:
    """Fit P = H * dT - G and derive heating load figures."""
    heated_area = sum(s.area_m2 for s in rooms if s.heated)
    base: dict = {
        "days": len(days),
        "excluded_days": excluded,
        "points": [{"delta_t": r(d.delta_t, 2), "power_w": r(d.power_w, 0), "outdoor": r(d.outdoor, 1)} for d in days],
        "heated_area_m2": r(heated_area, 1),
    }
    if len(days) < MIN_DAYS:
        base["status"] = "collecting"
        return base
    xs = [d.delta_t for d in days]
    ys = [d.power_w for d in days]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx <= 1e-6:
        base["status"] = "collecting"
        return base
    h_wk = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    gains = h_wk * mx - my  # P = H*dT - G
    ss_tot = sum((y - my) ** 2 for y in ys)
    ss_res = sum((y - (h_wk * x - gains)) ** 2 for x, y in zip(xs, ys))
    r2 = 1 - ss_res / ss_tot if ss_tot > 0 else 0.0
    span = max(d.outdoor for d in days) - min(d.outdoor for d in days)

    load = h_wk * (settings.design_indoor - settings.design_outdoor)
    out = {
        **base,
        "status": "ok",
        "h_w_per_k": r(h_wk, 1),
        "gains_w": r(gains, 0),
        "r_squared": r(r2, 3),
        "outdoor_span": r(span, 1),
        "heat_load_kw": r(load / 1000, 2),
        "heat_load_with_gains_kw": r((load - gains) / 1000, 2),
        "design_outdoor": settings.design_outdoor,
        "design_indoor": settings.design_indoor,
        "heating_limit": r(settings.design_indoor - gains / h_wk, 1) if h_wk > 0 else None,
        "specific_w_m2": r(load / heated_area, 1) if heated_area > 0 else None,
        "confidence": "high" if len(days) >= 14 and span >= 10 and r2 >= 0.7 else "medium" if len(days) >= 10 else "low",
    }
    if settings.heat_pump_kw:
        ratio = settings.heat_pump_kw * 1000 / load if load > 0 else None
        out["heat_pump_kw"] = settings.heat_pump_kw
        out["heat_pump_ratio"] = r(ratio, 2)
        if h_wk > 0:
            # outdoor temperature at which the heat load equals the rated output
            out["bivalent_point"] = r(settings.design_indoor - settings.heat_pump_kw * 1000 / h_wk, 1)
    if settings.consultant_kw and settings.consultant_outdoor is not None:
        ti_c = settings.consultant_indoor if settings.consultant_indoor is not None else 20.0
        h_c = settings.consultant_kw * 1000 / (ti_c - settings.consultant_outdoor)
        dev = (h_wk - h_c) / h_c
        out["consultant"] = {
            "heat_load_kw": settings.consultant_kw,
            "h_w_per_k": r(h_c, 1),
            "same_conditions_kw": r(h_c * (settings.design_indoor - settings.design_outdoor) / 1000, 2),
            "deviation": r(dev, 3),
            "verdict": "lower" if dev < -MATCH_TOLERANCE else "higher" if dev > MATCH_TOLERANCE else "match",
        }
    out["rooms"] = room_split(rooms, load)
    return out


def room_split(rooms: Sequence[RoomSpec], load_w: float) -> dict:
    """Rough split of the heating load; consultant values win where given."""
    heated = [s for s in rooms if s.heated]
    weights = {s.id: s.exterior_wall_m * s.height_m + 0.5 * s.area_m2 for s in heated}
    total = sum(weights.values())
    out = {}
    for s in heated:
        est = load_w * weights[s.id] / total if total > 0 else None
        out[s.id] = {
            "estimate_w": r(est, 0),
            "consultant_w": s.consultant_w,
            "source": "consultant" if s.consultant_w else "estimate",
        }
    return out
