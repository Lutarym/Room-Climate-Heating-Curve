"""Panasonic heating curve: requirement line and fit of the two curve points."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field

from .room_model import RoomModel
from .structs import RoomSpec, r

Curve = tuple[float, float, float, float]  # TOP29 flow@cold, TOP30 flow@warm, TOP31 cold outdoor, TOP32 warm outdoor

FLOW_MIN, FLOW_MAX, FLOW_STEP = 20.0, 65.0, 0.5


def curve_flow(curve: Curve, shift: float, outdoor: float) -> float:
    """Flow temperature the heat pump targets for this outdoor temperature."""
    flow_cold, flow_warm, out_cold, out_warm = curve
    if out_warm == out_cold:
        return flow_cold + shift
    if outdoor <= out_cold:
        base = flow_cold
    elif outdoor >= out_warm:
        base = flow_warm
    else:
        frac = (outdoor - out_cold) / (out_warm - out_cold)
        base = flow_cold + frac * (flow_warm - flow_cold)
    return base + shift


@dataclass(slots=True)
class Requirement:
    outdoor: float
    flow: float
    room_id: str
    extrapolated: bool


@dataclass(slots=True)
class CurveFit:
    requirement: list[Requirement]
    recommended: Curve | None
    next_step: Curve | None
    critical_room: str | None
    bottleneck: dict | None
    notes: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        return {
            "requirement": [
                {"outdoor": q.outdoor, "flow": r(q.flow, 1), "room": q.room_id, "extrapolated": q.extrapolated}
                for q in self.requirement
            ],
            "recommended": _curve_dict(self.recommended),
            "next_step": _curve_dict(self.next_step),
            "critical_room": self.critical_room,
            "bottleneck": self.bottleneck,
            "notes": self.notes,
        }


def _curve_dict(c: Curve | None) -> dict | None:
    if c is None:
        return None
    return {"flow_cold": c[0], "flow_warm": c[1], "outdoor_cold": c[2], "outdoor_warm": c[3], "shift": 0.0}


def requirement_line(
    models: dict[str, RoomModel],
    rooms: Sequence[RoomSpec],
    spread: float,
    out_cold: float,
    out_warm: float,
    heating_limit: float,
    margin: float,
) -> tuple[list[Requirement], dict[float, list[tuple[float, str]]]]:
    """Highest required flow of all rooms in the calculation, per 1 K outdoor step."""
    per_temp: dict[float, list[tuple[float, str]]] = {}
    req: list[Requirement] = []
    top = min(out_warm, heating_limit)
    ta = float(int(out_cold))
    while ta <= top + 1e-6:
        flows = []
        for spec in rooms:
            m = models.get(spec.id)
            if not spec.in_calculation or m is None or m.c is None:
                continue
            w = m.water_needed(spec.target, ta)
            if w is None:
                continue
            flows.append((w + spread / 2.0, spec.id))
        if flows:
            flows.sort(reverse=True)
            per_temp[ta] = flows
            best, rid = flows[0]
            m = models[rid]
            extra = m.outdoor_min is not None and ta < m.outdoor_min - 1
            req.append(Requirement(ta, best + margin, rid, extra))
        ta += 1.0
    return req, per_temp


def fit_curve(req: Sequence[Requirement], out_cold: float, out_warm: float, target_ref: float = 20.0) -> Curve | None:
    """Lowest straight line through (out_cold, a) and (out_warm, b) that covers the requirement.

    Colder outdoor temperatures weigh more because more heat is needed there.
    """
    if len(req) < 2:
        return None
    best: tuple[float, float, float] | None = None
    steps = int((FLOW_MAX - FLOW_MIN) / FLOW_STEP) + 1
    for i in range(steps):
        a = FLOW_MIN + i * FLOW_STEP
        for j in range(i + 1):
            b = FLOW_MIN + j * FLOW_STEP
            curve = (a, b, out_cold, out_warm)
            cost = 0.0
            ok = True
            for q in req:
                line = curve_flow(curve, 0.0, q.outdoor)
                if line < q.flow - 1e-6:
                    ok = False
                    break
                cost += max(0.5, target_ref - q.outdoor) * (line - q.flow)
            if ok and (best is None or cost < best[0]):
                best = (cost, a, b)
    if best is None:
        return None
    return (best[1], best[2], out_cold, out_warm)


def step_towards(current: Curve, shift: float, target: Curve, max_step: float) -> Curve:
    """Limit the change of each flow point; current shift is folded into the points."""
    def lim(cur: float, tgt: float) -> float:
        d = max(-max_step, min(max_step, tgt - cur))
        return round((cur + d) * 2) / 2

    return (lim(current[0] + shift, target[0]), lim(current[1] + shift, target[1]), current[2], current[3])


def bottleneck(per_temp: dict[float, list[tuple[float, str]]], at: float = -10.0) -> dict | None:
    """Is a single room driving the whole curve?"""
    if not per_temp:
        return None
    key = min(per_temp, key=lambda t: abs(t - at))
    flows = per_temp[key]
    if len(flows) < 2:
        return None
    (f1, r1), (f2, r2) = flows[0], flows[1]
    if f1 - f2 > 3.0:
        return {"room": r1, "second_room": r2, "outdoor": key, "saving_k": round(f1 - f2, 1)}
    return None
