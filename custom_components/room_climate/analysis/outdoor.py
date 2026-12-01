"""Outdoor temperature: plausibility checks and damping."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field

from .structs import Hour

SUN_OFFSET_K = 3.0
SUN_PV_SHARE = 0.3
JUMP_K = 5.0
TAU_CANDIDATES = (3.0, 6.0, 12.0, 24.0, 48.0)


@dataclass(slots=True)
class OutdoorSeries:
    """Cleaned building outdoor temperature per hour."""

    values: dict[float, float]  # ts -> °C (None removed)
    sun_hours: int = 0
    replaced_hours: int = 0
    dropped_hours: int = 0
    wp_offset: float | None = None  # mean TOP14 - building sensor while heating
    notes: list[str] = field(default_factory=list)


def clean_outdoor(hours: Sequence[Hour], pv_peak_w: float | None) -> OutdoorSeries:
    """Build the building outdoor temperature.

    Main sensor, falling back to the comparison sensor and finally TOP14.
    Hours where the main sensor reads more than 3 K above the comparison
    while the sun shines (PV above 30 % of peak) count as sun on the sensor.
    """
    values: dict[float, float] = {}
    sun = replaced = dropped = 0
    prev: float | None = None
    diffs: list[float] = []
    for h in sorted(hours, key=lambda x: x.ts):
        main, comp = h.outdoor_main, h.outdoor_compare
        sunny = bool(pv_peak_w and h.pv_w is not None and h.pv_w >= SUN_PV_SHARE * pv_peak_w)
        value = main
        if main is not None and comp is not None and sunny and main - comp > SUN_OFFSET_K:
            sun += 1
            value = comp
            replaced += 1
        elif main is not None and comp is None and sunny and h.outdoor_wp is not None and main - h.outdoor_wp > SUN_OFFSET_K + 1:
            # no comparison sensor: TOP14 as rough plausibility check
            sun += 1
            value = None
        if value is None:
            value = comp if comp is not None else h.outdoor_wp
            if value is not None and main is not None:
                replaced += 1
        if value is not None and prev is not None and abs(value - prev) > JUMP_K:
            dropped += 1
            continue
        if value is None:
            dropped += 1
            continue
        values[h.ts] = value
        prev = value
        if h.outdoor_wp is not None and main is not None and not sunny and h.defrost_min < 10:
            diffs.append(h.outdoor_wp - main)

    out = OutdoorSeries(values, sun, replaced, dropped)
    if len(diffs) >= 24:
        out.wp_offset = sum(diffs) / len(diffs)
        if abs(out.wp_offset) >= 1.0:
            out.notes.append("wp_sensor_offset")
    return out


def damp(values: dict[float, float], tau_h: float) -> dict[float, float]:
    """Exponential moving average with time constant tau (hours)."""
    out: dict[float, float] = {}
    state: float | None = None
    last_ts: float | None = None
    for ts in sorted(values):
        v = values[ts]
        if state is None or last_ts is None or ts - last_ts > 6 * 3600:
            state = v
        else:
            dt = (ts - last_ts) / 3600.0
            a = 1.0 - pow(2.718281828, -dt / tau_h)
            state = state + a * (v - state)
        out[ts] = state
        last_ts = ts
    return out
