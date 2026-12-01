"""Runs the complete analysis on prepared hourly data."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import replace
from statistics import median

from .cleaning import RoomDay, Validity, classify, curve_changes, daily, settle_hours
from .curve import bottleneck, curve_flow, fit_curve, requirement_line, step_towards
from .evaluation import best_period, compare_fair, evaluate
from .heatload import heat_load, signature_days
from .outdoor import TAU_CANDIDATES, clean_outdoor, damp
from .psychro import absolute_humidity
from .room_model import RoomModel, fit_room
from .structs import Hour, Result, RoomSpec, Settings, r

MIN_DAYS_FOR_RECOMMENDATION = 7
MIN_SPAN_FOR_RECOMMENDATION = 5.0
OBSERVE_AFTER_CHANGE_H = 72
CONTINUOUS_VENT_K = 1.0
CONTINUOUS_VENT_HOURS = 2
NEIGHBOUR_DRY_GM3 = 0.5


def _zone_specs(rooms: Sequence[RoomSpec], zones: Sequence[Sequence[str]]) -> dict[str, RoomSpec]:
    """A combined spec for every zone of rooms joined by open doors."""
    by_id = {s.id: s for s in rooms}
    out: dict[str, RoomSpec] = {}
    for zone in zones:
        members = [by_id[i] for i in zone if i in by_id]
        if len(members) < 2:
            continue
        main = max(members, key=lambda s: s.area_m2)
        area = sum(s.area_m2 for s in members) or 1.0
        zid = "zone:" + "+".join(sorted(s.id for s in members))
        out[zid] = replace(
            main,
            id=zid,
            name=" + ".join(s.name for s in members),
            area_m2=area,
            target=sum(s.target * (s.area_m2 or 1) for s in members) / sum((s.area_m2 or 1) for s in members),
            in_calculation=any(s.in_calculation for s in members),
            control="open" if any(s.unthrottled for s in members) else main.control,
        )
    return out


def _zone_days(spec: RoomSpec, members: Sequence[RoomSpec], days: dict[str, list[RoomDay]]) -> list[RoomDay]:
    per_day: dict[int, list[tuple[RoomSpec, RoomDay]]] = defaultdict(list)
    for m in members:
        for d in days.get(m.id, []):
            per_day[d.day].append((m, d))
    out = []
    for day, items in sorted(per_day.items()):
        if len(items) != len(members):
            continue
        w = [(m.area_m2 or 1.0) for m, _ in items]
        tw = sum(w)
        valves = [d.valve for _, d in items if d.valve is not None]
        out.append(
            RoomDay(
                day=day,
                hours=min(d.hours for _, d in items),
                temp=sum(d.temp * wi for (_, d), wi in zip(items, w)) / tw,
                target=sum(d.target * wi for (_, d), wi in zip(items, w)) / tw,
                outdoor=median(d.outdoor for _, d in items),
                water=median(d.water for _, d in items),
                flow=median(d.flow for _, d in items),
                valve=max(valves) if valves else None,
            )
        )
    return out


def _fit_all(
    rooms: Sequence[RoomSpec],
    zone_specs: dict[str, RoomSpec],
    zones: Sequence[Sequence[str]],
    days: dict[str, list[RoomDay]],
) -> tuple[dict[str, RoomModel], dict[str, str]]:
    """Models per room; rooms in an open-door zone share the zone model."""
    models: dict[str, RoomModel] = {}
    owner: dict[str, str] = {}
    by_id = {s.id: s for s in rooms}
    for zid, zspec in zone_specs.items():
        members = [by_id[i] for i in zid[5:].split("+")]
        models[zid] = fit_room(zspec, _zone_days(zspec, members, days))
        for m in members:
            owner[m.id] = zid
    for s in rooms:
        if s.id not in owner:
            models[s.id] = fit_room(s, days.get(s.id, []))
            owner[s.id] = s.id
    return models, owner


def _score(models: dict[str, RoomModel]) -> float:
    spreads = [m.rel_spread for m in models.values() if m.c is not None and m.rel_spread is not None]
    if not spreads:
        return float("inf")
    return sum(spreads) / len(spreads) - 0.001 * sum(m.days_used for m in models.values())


def _continuous_ventilation(
    hours: Sequence[Hour],
    rooms: Sequence[RoomSpec],
    validity: Validity,
    models: dict[str, RoomModel],
    owner: dict[str, str],
    outdoor_damped: dict[float, float],
) -> dict[str, int]:
    """Mark hours where a room stays clearly below its model and is drier than the others."""
    from .cleaning import water_temp

    flagged: dict[str, int] = defaultdict(int)
    run: dict[str, list[float]] = defaultdict(list)
    for h in sorted(hours, key=lambda x: x.ts):
        o = outdoor_damped.get(h.ts)
        w = water_temp(h)
        abs_h = {
            sid: absolute_humidity(hr.temp, hr.hum)
            for sid, hr in h.rooms.items()
            if hr.temp is not None and hr.hum is not None
        }
        for s in rooms:
            m = models.get(owner.get(s.id, s.id))
            hr = h.rooms.get(s.id)
            hit = False
            if (
                m is not None and m.c is not None and o is not None and w is not None
                and hr is not None and hr.temp is not None and h.ts in validity.valid.get(s.id, ())
            ):
                exp = m.expected_temp(w, o)
                if exp is not None and hr.temp < exp - CONTINUOUS_VENT_K:
                    others = [v for k, v in abs_h.items() if k != s.id]
                    if s.id in abs_h and others and abs_h[s.id] < sum(others) / len(others) - NEIGHBOUR_DRY_GM3:
                        hit = True
            if hit:
                run[s.id].append(h.ts)
            else:
                if len(run[s.id]) >= CONTINUOUS_VENT_HOURS:
                    for ts in run[s.id]:
                        validity.valid[s.id].discard(ts)
                        validity.reasons[s.id]["ventilation_continuous"] += 1
                        flagged[s.id] += 1
                run[s.id] = []
    for sid, tss in run.items():
        if len(tss) >= CONTINUOUS_VENT_HOURS:
            for ts in tss:
                validity.valid[sid].discard(ts)
                validity.reasons[sid]["ventilation_continuous"] += 1
                flagged[sid] += 1
    return dict(flagged)


def analyse(
    hours: Sequence[Hour],
    rooms: Sequence[RoomSpec],
    settings: Settings,
    zones: Sequence[Sequence[str]] = (),
    utc_offset_s: float = 0.0,
    extras: dict | None = None,
) -> Result:
    """Run all steps and return one serialisable result."""
    hours = sorted(hours, key=lambda h: h.ts)
    if not hours:
        return Result("collecting", {"reason": "no_data"})
    now = settings.now or hours[-1].ts + 3600

    # 1. outdoor temperature
    outdoor = clean_outdoor(hours, settings.pv_peak_w)

    # 2. validity of every room-hour
    validity = classify(hours, rooms, outdoor.values, settings)
    zone_specs = _zone_specs(rooms, zones)

    # 3. damping of the outdoor temperature: pick the tau that explains rooms best
    best = None
    for tau in TAU_CANDIDATES:
        damped = damp(outdoor.values, tau)
        days = daily(hours, rooms, validity, damped, utc_offset_s)
        models, owner = _fit_all(rooms, zone_specs, zones, days)
        score = _score(models)
        if best is None or score < best[0]:
            best = (score, tau, damped, days, models, owner)
    _, tau, damped, days, models, owner = best

    # 4. continuous ventilation (tilted window) -> refit once
    cont = _continuous_ventilation(hours, rooms, validity, models, owner, damped)
    if cont:
        days = daily(hours, rooms, validity, damped, utc_offset_s)
        models, owner = _fit_all(rooms, zone_specs, zones, days)

    # 5. requirement and new curve
    house_hours = [h for h in hours if h.ts in validity.house_hours]
    spreads = [h.flow - h.ret for h in house_hours if h.flow is not None and h.ret is not None and h.flow > h.ret]
    spread = median(spreads) if spreads else 5.0
    latest = next((h for h in reversed(hours) if h.curve is not None), None)
    current = latest.curve if latest else None
    shift = (latest.shift or 0.0) if latest else 0.0
    limit = next((h.heating_limit for h in reversed(hours) if h.heating_limit is not None), 15.0)

    calc_specs: list[RoomSpec] = []
    seen_zone: set[str] = set()
    for s in rooms:
        oid = owner.get(s.id, s.id)
        if oid in zone_specs:
            if oid not in seen_zone:
                seen_zone.add(oid)
                calc_specs.append(zone_specs[oid])
        else:
            calc_specs.append(s)

    req, per_temp, recommended, next_step, critical = [], {}, None, None, None
    if current:
        req, per_temp = requirement_line(
            models, calc_specs, spread, current[2], current[3], limit, settings.safety_margin
        )
        recommended = fit_curve(req, current[2], current[3])
        if recommended:
            next_step = step_towards(current, shift, recommended, settings.max_step)
        cold = [q for q in req if q.outdoor <= -9.5] or req
        critical = max(cold, key=lambda q: q.flow).room_id if cold else None
    neck = bottleneck(per_temp)

    # 6. curves of the past
    periods = evaluate(hours, rooms, validity, outdoor.values, settings)
    best_p = best_period(periods, settings.comfort_target_share)
    cur_p = periods[-1] if periods else None

    # 7. status
    changes = curve_changes(hours)
    last_change = changes[-1] if changes else None
    settle_max = max((settle_hours(s.surface, settings.buffer) for s in rooms), default=12.0)
    crit_model = models.get(critical) if critical else None
    status = "collecting"
    direction = None
    missing = []
    if crit_model is None or crit_model.c is None:
        missing.append("room_models")
    elif crit_model.days_used < MIN_DAYS_FOR_RECOMMENDATION:
        missing.append("days")
    elif (crit_model.outdoor_max or 0) - (crit_model.outdoor_min or 0) < MIN_SPAN_FOR_RECOMMENDATION:
        missing.append("outdoor_span")
    if not current:
        missing.append("curve")
    if not missing and recommended and current:
        eff = (current[0] + shift, current[1] + shift)
        diff = max(abs(recommended[0] - eff[0]), abs(recommended[1] - eff[1]))
        direction = "raise" if (recommended[0] + recommended[1]) > sum(eff) else "lower"
        recent_fail = _recent_comfort_fail(hours, rooms, validity, settings, now)
        if last_change is not None and now - last_change < (settle_max + OBSERVE_AFTER_CHANGE_H) * 3600 and not (recent_fail and direction == "raise"):
            status = "test_running"
        elif diff < 1.0:
            status = "ok"
        else:
            status = "ready"

    # 8. hints
    hints = []
    if neck:
        hints.append({"kind": "bottleneck", **neck})
    valve_means = _valve_means(hours, rooms, validity)
    high = [k for k, v in valve_means.items() if v >= 95]
    low = [k for k, v in valve_means.items() if v <= 30]
    if high and low:
        hints.append({"kind": "hydraulic_balance", "open_rooms": high, "throttled_rooms": low})
    if outdoor.wp_offset is not None and abs(outdoor.wp_offset) >= 1.0:
        hints.append({"kind": "wp_sensor_offset", "offset_k": round(outdoor.wp_offset, 1)})
    for s in rooms:
        bad = validity.reasons.get(s.id, {})
        total = sum(bad.values()) + len(validity.valid.get(s.id, ()))
        vent = bad.get("ventilation", 0) + bad.get("ventilation_continuous", 0) + bad.get("window", 0)
        if s.in_calculation and total >= 48 and vent / total > 0.5:
            hints.append({"kind": "frequent_airing", "room": s.id})

    # 9. heating load
    sig_days, excluded = signature_days(hours, rooms, outdoor.values, settings, changes, utc_offset_s)
    load = heat_load(sig_days, rooms, settings, excluded)

    # 10. rooms
    room_out = {}
    for s in rooms:
        oid = owner.get(s.id, s.id)
        m = models.get(oid)
        last = next((h.rooms[s.id] for h in reversed(hours) if s.id in h.rooms and h.rooms[s.id].temp is not None), None)
        target = (last.target if last and last.target is not None else s.target)
        temp = last.temp if last else None
        valid = validity.valid.get(s.id, set())
        recent = [h for h in hours if h.ts >= now - 7 * 86400 and h.ts in valid]
        hits = sum(1 for h in recent if h.rooms[s.id].temp >= (h.rooms[s.id].target or s.target) - settings.comfort_tolerance)
        need = {}
        if m and m.c is not None:
            for ta in (-10.0, 0.0):
                w = m.water_needed(s.target, ta)
                need[str(int(ta))] = r(w + spread / 2, 1) if w is not None else None
        dev = temp - target if temp is not None else None
        st = "unknown" if dev is None else "too_cold" if dev < -settings.comfort_tolerance else "too_warm" if dev > 1.0 else "ok"
        if critical in (s.id, oid) and s.in_calculation:
            st = "critical" if st != "too_warm" else st
        room_out[s.id] = {
            "name": s.name,
            "in_calculation": s.in_calculation,
            "target": r(target, 1),
            "temperature": r(temp, 2),
            "deviation": r(dev, 2),
            "state": st,
            "comfort_7d": r(hits / len(recent), 3) if recent else None,
            "valve_mean": r(valve_means.get(s.id), 1),
            "model": ({**m.as_dict(), **({"zone": oid} if oid != s.id else {})} if m else None),
            "flow_needed": need,
            "excluded_hours": dict(validity.reasons.get(s.id, {})),
            "valid_hours": len(valid),
        }

    cur_eval = cur_p.as_dict() if cur_p else None
    data = {
        "direction": direction,
        "missing": missing,
        "tau_hours": tau,
        "spread_k": r(spread, 1),
        "outdoor": {
            "sun_hours": outdoor.sun_hours,
            "replaced_hours": outdoor.replaced_hours,
            "dropped_hours": outdoor.dropped_hours,
            "wp_offset": r(outdoor.wp_offset, 2),
            "latest": r(outdoor.values[max(outdoor.values)], 1) if outdoor.values else None,
        },
        "curve": {
            "current": None if not current else {
                "flow_cold": current[0], "flow_warm": current[1],
                "outdoor_cold": current[2], "outdoor_warm": current[3], "shift": shift,
            },
            "heating_limit": limit,
            "recommended": None if not recommended else {
                "flow_cold": recommended[0], "flow_warm": recommended[1],
                "outdoor_cold": recommended[2], "outdoor_warm": recommended[3], "shift": 0.0,
            },
            "next_step": None if not next_step else {
                "flow_cold": next_step[0], "flow_warm": next_step[1],
                "outdoor_cold": next_step[2], "outdoor_warm": next_step[3], "shift": 0.0,
            },
            "heating_limit_suggestion": load.get("heating_limit"),
            "requirement": [
                {"outdoor": q.outdoor, "flow": r(q.flow, 1), "room": q.room_id, "extrapolated": q.extrapolated}
                for q in req
            ],
            "current_line": [
                {"outdoor": float(t), "flow": r(curve_flow(current, shift, t), 1)} for t in range(-15, 16)
            ] if current else [],
            "last_change": last_change,
            "confidence": crit_model.quality if crit_model else "none",
        },
        "critical_room": critical,
        "hints": hints,
        "periods": [p.as_dict() for p in periods if p.hours > 0],
        "current_period": cur_eval,
        "best_period": best_p.as_dict() if best_p else None,
        "fair_compare": compare_fair(cur_p, best_p) if cur_p and best_p and cur_p is not best_p else None,
        "heat_load": load,
        "rooms": room_out,
        "measured_days": [
            {"room": sid, "day": d.day, "outdoor": r(d.outdoor, 1), "flow": r(d.flow, 1), "temp": r(d.temp, 2), "target": r(d.target, 1)}
            for sid, ds in days.items()
            for d in ds
        ],
    }
    if extras:
        data.update(extras)
    return Result(status, data)


def _valve_means(hours: Sequence[Hour], rooms: Sequence[RoomSpec], validity: Validity) -> dict[str, float]:
    out = {}
    for s in rooms:
        vals = [h.rooms[s.id].valve for h in hours if h.ts in validity.valid.get(s.id, ()) and h.rooms[s.id].valve is not None]
        if len(vals) >= 24:
            out[s.id] = sum(vals) / len(vals)
    return out


def _recent_comfort_fail(hours, rooms, validity, settings, now) -> bool:
    """Any room in the calculation below the comfort requirement in the last 72 h."""
    for s in rooms:
        if not s.in_calculation:
            continue
        vals = [
            h.rooms[s.id] for h in hours
            if h.ts >= now - 72 * 3600 and h.ts in validity.valid.get(s.id, ())
        ]
        if len(vals) < 24:
            continue
        ok = sum(1 for v in vals if v.temp >= (v.target or s.target) - settings.comfort_tolerance)
        if ok / len(vals) < settings.comfort_target_share:
            return True
    return False
