"""Rate every heating curve that has been active."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field

from .cleaning import Validity, curve_key
from .structs import Hour, RoomSpec, Settings, r

MIN_PERIOD_HOURS = 48


def _bin(outdoor: float) -> int:
    """2 K outdoor classes, labelled by their lower edge."""
    return int((outdoor // 2) * 2)


@dataclass(slots=True)
class PeriodStats:
    key: tuple
    start: float
    end: float
    hours: int = 0
    room_hours: int = 0
    comfort_hits: int = 0
    underheat_kh: float = 0.0
    overheat_hours: int = 0
    overheat_base: int = 0
    valve_sum: float = 0.0
    valve_n: int = 0
    flows: list[tuple[float, float]] = field(default_factory=list)
    heat_by_bin: dict[int, float] = field(default_factory=lambda: defaultdict(float))
    elec_by_bin: dict[int, float] = field(default_factory=lambda: defaultdict(float))
    comfort_by_bin: dict[int, list[int]] = field(default_factory=lambda: defaultdict(lambda: [0, 0]))
    starts: list[float] = field(default_factory=list)
    short_runs: list[float] = field(default_factory=list)

    def flow_at_zero(self) -> float | None:
        if len(self.flows) < 12:
            return None
        xs = [o for o, _ in self.flows]
        ys = [f for _, f in self.flows]
        mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
        sxx = sum((x - mx) ** 2 for x in xs)
        if sxx < 9 * len(xs):  # less than ~3 K spread: use mean, shifted with typical slope 0.5
            return my + 0.5 * mx
        slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
        return my - slope * mx

    def as_dict(self) -> dict:
        comfort = self.comfort_hits / self.room_hours if self.room_hours else None
        cop = {
            str(b): r(self.heat_by_bin[b] / self.elec_by_bin[b], 2)
            for b in sorted(self.heat_by_bin)
            if self.elec_by_bin.get(b, 0) > 0
        }
        return {
            "curve": {
                "flow_cold": self.key[0],
                "flow_warm": self.key[1],
                "outdoor_cold": self.key[2],
                "outdoor_warm": self.key[3],
                "shift": self.key[4],
            },
            "start": self.start,
            "end": self.end,
            "hours": self.hours,
            "comfort": r(comfort, 3),
            "underheat_kh": r(self.underheat_kh, 1),
            "overheat_share": r(self.overheat_hours / self.overheat_base, 3) if self.overheat_base else None,
            "valve_mean": r(self.valve_sum / self.valve_n, 1) if self.valve_n else None,
            "flow_at_0": r(self.flow_at_zero(), 1),
            "cop_by_outdoor": cop,
            "starts_per_day": r(sum(self.starts) / len(self.starts), 1) if self.starts else None,
            "short_runs_per_day": r(sum(self.short_runs) / len(self.short_runs), 1) if self.short_runs else None,
            "comfort_by_outdoor": {
                str(b): r(v[0] / v[1], 3) for b, v in sorted(self.comfort_by_bin.items()) if v[1]
            },
        }


def evaluate(
    hours: Sequence[Hour],
    rooms: Sequence[RoomSpec],
    validity: Validity,
    outdoor: dict[float, float],
    settings: Settings,
) -> list[PeriodStats]:
    """KPIs per curve period (consecutive hours with the same curve)."""
    periods: list[PeriodStats] = []
    current: PeriodStats | None = None
    calc = [s for s in rooms if s.in_calculation]
    tol = settings.comfort_tolerance
    for h in sorted(hours, key=lambda x: x.ts):
        key = curve_key(h)
        if key is None:
            continue
        if current is None or key != current.key:
            current = PeriodStats(key, h.ts, h.ts)
            periods.append(current)
        current.end = h.ts + 3600
        if h.ts not in validity.house_hours:
            continue
        o = outdoor.get(h.ts)
        if o is None:
            continue
        current.hours += 1
        b = _bin(o)
        if h.flow is not None:
            current.flows.append((o, h.flow))
        if h.heat_w is not None and h.elec_w is not None:
            current.heat_by_bin[b] += h.heat_w
            current.elec_by_bin[b] += h.elec_w
        if h.compressor_starts_24h is not None:
            current.starts.append(h.compressor_starts_24h)
        if h.short_runs_24h is not None:
            current.short_runs.append(h.short_runs_24h)
        for spec in calc:
            if h.ts not in validity.valid.get(spec.id, ()):
                continue
            hr = h.rooms[spec.id]
            target = hr.target if hr.target is not None else spec.target
            ok = hr.temp >= target - tol
            current.room_hours += 1
            current.comfort_hits += ok
            current.comfort_by_bin[b][0] += ok
            current.comfort_by_bin[b][1] += 1
            current.underheat_kh += max(0.0, target - tol - hr.temp)
            if hr.valve is not None:
                current.valve_sum += hr.valve
                current.valve_n += 1
            if spec.unthrottled:
                current.overheat_base += 1
                current.overheat_hours += hr.temp > target + 1.0
    return periods


def best_period(periods: Sequence[PeriodStats], share: float) -> PeriodStats | None:
    """Lowest flow level among periods that meet the comfort requirement."""
    ok = [
        p
        for p in periods
        if p.hours >= MIN_PERIOD_HOURS
        and p.room_hours
        and p.comfort_hits / p.room_hours >= share
        and p.flow_at_zero() is not None
    ]
    return min(ok, key=lambda p: p.flow_at_zero()) if ok else None


def compare_fair(a: PeriodStats, b: PeriodStats) -> dict:
    """Comfort of two periods in the outdoor classes both have seen."""
    common = sorted(set(a.comfort_by_bin) & set(b.comfort_by_bin))
    def share(p: PeriodStats) -> float | None:
        hits = sum(p.comfort_by_bin[x][0] for x in common)
        n = sum(p.comfort_by_bin[x][1] for x in common)
        return hits / n if n else None
    return {"classes": common, "a": r(share(a), 3), "b": r(share(b), 3)}
