"""Psychrometric helpers."""

from __future__ import annotations

import math


def saturation_vapor_pressure(temp_c: float) -> float:
    """Saturation vapour pressure in hPa (Magnus formula over water)."""
    return 6.112 * math.exp((17.62 * temp_c) / (243.12 + temp_c))


def dew_point(temp_c: float, rel_humidity: float) -> float | None:
    """Dew point in °C."""
    if rel_humidity <= 0:
        return None
    rh = min(rel_humidity, 100.0)
    gamma = math.log(rh / 100.0) + (17.62 * temp_c) / (243.12 + temp_c)
    return (243.12 * gamma) / (17.62 - gamma)


def absolute_humidity(temp_c: float, rel_humidity: float) -> float:
    """Absolute humidity in g/m³."""
    vapor = saturation_vapor_pressure(temp_c) * min(max(rel_humidity, 0.0), 100.0) / 100.0
    return 216.7 * vapor / (273.15 + temp_c)


def surface_humidity(indoor_c: float, rel_humidity: float, outdoor_c: float, f_rsi: float = 0.7) -> tuple[float, float]:
    """Relative humidity and temperature at the coldest wall surface (DIN 4108-2)."""
    surface = outdoor_c + f_rsi * (indoor_c - outdoor_c)
    vapor = saturation_vapor_pressure(indoor_c) * rel_humidity / 100.0
    return min(100.0, 100.0 * vapor / saturation_vapor_pressure(surface)), surface


def mold_risk(indoor_c: float, rel_humidity: float, outdoor_c: float | None) -> str:
    """low / medium / high."""
    if outdoor_c is not None and outdoor_c < indoor_c:
        rh, _ = surface_humidity(indoor_c, rel_humidity, outdoor_c)
        return "high" if rh >= 80 else "medium" if rh >= 70 else "low"
    return "high" if rel_humidity >= 70 else "medium" if rel_humidity >= 60 else "low"
