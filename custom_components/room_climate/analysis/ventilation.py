"""Detect airing (ventilation) from fine-grained room readings.

Airing in winter shows as a quick temperature drop together with a drop of
the *absolute* humidity (outdoor air is dry). A pause of the heating lowers
the temperature slowly and leaves absolute humidity unchanged. The event lasts
until the room has regained the temperature it had before, at most 3 hours,
because the recovery time says nothing about the heating curve.
"""

from __future__ import annotations

from bisect import bisect_right
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from statistics import median

from .psychro import absolute_humidity

Sample = tuple[float, float]  # (unix seconds, value)

BASE_WINDOW_S = 15 * 60
MAX_EVENT_S = 3 * 3600
TEMP_DROP = 0.5  # K, with humidity confirmation
TEMP_DROP_ONLY = 0.8  # K, temperature sensor only
ABS_HUM_DROP = 0.3  # g/m³


@dataclass(slots=True)
class VentEvent:
    """A detected airing event."""

    start: float
    end: float
    drop_k: float
    confirmed_by_humidity: bool

    def as_dict(self) -> dict:
        return {
            "start": self.start,
            "end": self.end,
            "drop_k": round(self.drop_k, 2),
            "humidity": self.confirmed_by_humidity,
        }


def _clean(samples: Sequence[Sample]) -> list[Sample]:
    out: list[Sample] = []
    for ts, v in sorted(samples):
        if v is None:
            continue
        if out and ts == out[-1][0]:
            out[-1] = (ts, v)
        else:
            out.append((ts, v))
    return out


def _resolution(values: Sequence[float]) -> float:
    """Smallest step a sensor reports (0.1, 0.5 ...)."""
    steps = sorted({round(abs(b - a), 3) for a, b in zip(values, values[1:]) if abs(b - a) > 1e-6})
    return steps[0] if steps else 0.1


def _value_at(samples: list[Sample], times: list[float], ts: float) -> float | None:
    """Last known value at ts (step function)."""
    i = bisect_right(times, ts) - 1
    return samples[i][1] if i >= 0 else None


def detect_events(
    temps: Sequence[Sample],
    hums: Sequence[Sample] | None = None,
    sensitivity: float = 1.0,
) -> list[VentEvent]:
    """Find airing events.

    `sensitivity` > 1 raises the thresholds (fewer detections); it is
    increased when the user marks a detection as wrong.
    """
    temps = _clean(temps)
    if len(temps) < 3:
        return []
    hums_c = _clean(hums or [])
    hum_times = [t for t, _ in hums_c]

    intervals = [b[0] - a[0] for a, b in zip(temps, temps[1:])]
    typical = median(intervals) if intervals else 300.0
    window = max(BASE_WINDOW_S, 2.0 * min(typical, 1800.0))
    res = _resolution([v for _, v in temps])

    has_hum = len(hums_c) >= 3
    drop_thr = max(TEMP_DROP if has_hum else TEMP_DROP_ONLY, 2 * res) * sensitivity
    hum_thr = ABS_HUM_DROP * sensitivity

    times = [t for t, _ in temps]
    events: list[VentEvent] = []
    i = 0
    n = len(temps)
    while i < n:
        t0, v0 = temps[i]
        # highest value shortly before -> robust start level
        j = i + 1
        found = None
        while j < n and temps[j][0] - t0 <= window:
            drop = v0 - temps[j][1]
            if drop >= drop_thr:
                found = j
                break
            j += 1
        if found is None:
            i += 1
            continue

        t1 = temps[found][0]
        confirmed = False
        if has_hum:
            h0 = _value_at(hums_c, hum_times, t0)
            h1 = _value_at(hums_c, hum_times, t1 + 60)
            if h0 is not None and h1 is not None:
                ah0 = absolute_humidity(v0, h0)
                ah1 = absolute_humidity(temps[found][1], h1)
                confirmed = (ah0 - ah1) >= hum_thr
            if not confirmed:
                i += 1
                continue

        # follow the dip to its minimum and the recovery
        k = found
        low = temps[found][1]
        end = None
        while k < n and temps[k][0] - t0 <= MAX_EVENT_S:
            low = min(low, temps[k][1])
            if temps[k][1] >= v0 - res / 2 and k > found:
                end = temps[k][0]
                break
            k += 1
        if end is None:
            end = min(t0 + MAX_EVENT_S, temps[min(k, n - 1)][0])
        events.append(VentEvent(t0, end, v0 - low, confirmed))
        # continue after the event
        i = bisect_right(times, end)

    return _merge(events)


def _merge(events: list[VentEvent]) -> list[VentEvent]:
    merged: list[VentEvent] = []
    for ev in sorted(events, key=lambda e: e.start):
        if merged and ev.start <= merged[-1].end:
            last = merged[-1]
            last.end = max(last.end, ev.end)
            last.drop_k = max(last.drop_k, ev.drop_k)
            last.confirmed_by_humidity = last.confirmed_by_humidity or ev.confirmed_by_humidity
        else:
            merged.append(ev)
    return merged


def minutes_per_hour(events: Sequence[VentEvent]) -> dict[float, float]:
    """Minutes covered by events for every hour start (unix seconds)."""
    out: dict[float, float] = defaultdict(float)
    for ev in events:
        t = ev.start - ev.start % 3600
        while t < ev.end:
            overlap = min(ev.end, t + 3600) - max(ev.start, t)
            if overlap > 0:
                out[t] += overlap / 60.0
            t += 3600
    return dict(out)


def daily_profile(events: Sequence[VentEvent], days: float, utc_offset_s: float = 0.0) -> dict:
    """Typical airing times: local hours with an event on at least 30 % of days."""
    per_hour: dict[int, set[int]] = defaultdict(set)
    for ev in events:
        local = ev.start + utc_offset_s
        per_hour[int(local // 3600) % 24].add(int(local // 86400))
    typical = sorted(h for h, d in per_hour.items() if days > 0 and len(d) / days >= 0.3)
    return {
        "events_per_day": round(len(events) / days, 2) if days > 0 else None,
        "mean_duration_min": round(sum(e.end - e.start for e in events) / len(events) / 60, 1) if events else None,
        "typical_hours": typical,
    }
