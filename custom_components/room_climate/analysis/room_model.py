"""Per room heat balance model.

Steady state: heat emitted by the heating surface equals the heat lost:

    (T_water - T_room)^n = c * (T_room - T_out)

c is fitted per room from daily medians. From c follows the water
temperature a room needs for its target at any outdoor temperature.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from statistics import median

from .cleaning import RoomDay
from .structs import RoomSpec, r

UNTHROTTLED_VALVE = 80.0
MIN_DAYS = 5


@dataclass(slots=True)
class RoomModel:
    """Fitted model of one room."""

    room_id: str
    c: float | None
    n: float
    days_used: int
    days_rejected: int
    outdoor_min: float | None
    outdoor_max: float | None
    rel_spread: float | None  # MAD/median of daily c values
    quality: str  # none | low | medium | high

    def water_needed(self, target: float, outdoor: float) -> float | None:
        if self.c is None:
            return None
        if outdoor >= target:
            return target
        return target + (self.c * (target - outdoor)) ** (1.0 / self.n)

    def expected_temp(self, water: float, outdoor: float) -> float | None:
        """Room temperature the model expects for given water/outdoor temperature."""
        if self.c is None or water <= outdoor:
            return None
        lo, hi = outdoor, water
        for _ in range(50):
            mid = (lo + hi) / 2
            f = (water - mid) ** self.n - self.c * (mid - outdoor)
            if f > 0:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    def as_dict(self) -> dict:
        return {
            "c": r(self.c, 4),
            "n": self.n,
            "days_used": self.days_used,
            "days_rejected": self.days_rejected,
            "outdoor_min": r(self.outdoor_min, 1),
            "outdoor_max": r(self.outdoor_max, 1),
            "spread": r(self.rel_spread, 3),
            "quality": self.quality,
        }


def usable_day(day: RoomDay, spec: RoomSpec) -> bool:
    """Day where the room was not throttled by its thermostat."""
    if spec.unthrottled:
        return True
    if spec.control == "closed":
        return False
    if day.valve is not None:
        return day.valve >= UNTHROTTLED_VALVE
    # thermostat without valve information: only days below target
    return day.temp <= day.target - 0.2


def fit_room(spec: RoomSpec, days: Sequence[RoomDay]) -> RoomModel:
    """Fit c with outlier rejection (3 x MAD of the daily c values)."""
    n = spec.exponent
    pts = []
    for d in days:
        if not usable_day(d, spec):
            continue
        x = d.temp - d.outdoor
        dw = d.water - d.temp
        if x <= 1.0 or dw <= 0.5:
            continue
        pts.append((x, dw**n, d.outdoor))
    if len(pts) < MIN_DAYS:
        return RoomModel(spec.id, None, n, len(pts), 0, None, None, None, "none")

    cs = [y / x for x, y, _ in pts]
    med = median(cs)
    mad = median(abs(c - med) for c in cs) * 1.4826
    keep = [p for p, c in zip(pts, cs) if mad == 0 or abs(c - med) <= 3 * mad]
    rejected = len(pts) - len(keep)
    sxx = sum(x * x for x, _, _ in keep)
    c = sum(x * y for x, y, _ in keep) / sxx if sxx > 0 else None
    kept_cs = [y / x for x, y, _ in keep]
    km = median(kept_cs)
    spread = (median(abs(v - km) for v in kept_cs) / km) if km > 0 else None
    outs = [o for _, _, o in keep]
    span = max(outs) - min(outs)
    if len(keep) >= 14 and span >= 10 and (spread or 1) < 0.15:
        quality = "high"
    elif len(keep) >= 7 and span >= 5:
        quality = "medium"
    else:
        quality = "low"
    return RoomModel(spec.id, c, n, len(keep), rejected, min(outs), max(outs), spread, quality)
