"""Input and output structures of the analysis."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

# Heating surface -> radiator exponent n in (T_water - T_room)^n = c * (T_room - T_out)
SURFACE_EXPONENT: dict[str, float] = {
    "floor": 1.1,
    "floor_rtl": 1.1,
    "wall": 1.1,
    "radiator": 1.3,
    "radiator_fan": 1.0,
}
SLOW_SURFACES = {"floor", "floor_rtl", "wall"}


@dataclass(slots=True)
class RoomSpec:
    """Static description of a room (from the house model)."""

    id: str
    name: str
    type: str = "room"
    area_m2: float = 0.0
    surface: str = "radiator"  # see SURFACE_EXPONENT, or "none"
    control: str = "thermostat"  # thermostat | fixed | open | closed
    has_valve: bool = False  # valve position known (e.g. Shelly TRV)
    target: float = 21.0
    in_calculation: bool = True
    sun_exposed: bool = False  # exterior wall facing E/S/W
    exterior_wall_m: float = 0.0
    height_m: float = 2.6
    heated: bool = True
    consultant_w: float | None = None
    vent_sensitivity: float = 1.0  # >1 = fewer ventilation detections

    @property
    def exponent(self) -> float:
        return SURFACE_EXPONENT.get(self.surface, 1.3)

    @property
    def unthrottled(self) -> bool:
        """Room is not regulated by a thermostat (fixed/open/RTL)."""
        return self.control in ("fixed", "open") or self.surface == "floor_rtl"


@dataclass(slots=True)
class HourRoom:
    """One hour of one room."""

    temp: float | None = None
    temp_min: float | None = None
    temp_max: float | None = None
    hum: float | None = None
    valve: float | None = None  # % open
    window_min: float = 0.0  # minutes a window/door contact was open
    vent_min: float = 0.0  # minutes of detected ventilation (incl. recovery)
    target: float | None = None  # actual target in this hour (thermostat)
    setback: bool = False
    extra_min: float = 0.0  # minutes with extra heat source active


@dataclass(slots=True)
class Hour:
    """One hour of house data. Timestamps are unix seconds (hour start, UTC)."""

    ts: float
    outdoor_main: float | None = None
    outdoor_compare: float | None = None
    outdoor_wp: float | None = None  # TOP14
    flow: float | None = None  # TOP6
    ret: float | None = None  # TOP5
    flow_target: float | None = None  # TOP7
    buffer_flow: float | None = None  # heating circuit flow after buffer
    heat_w: float | None = None  # heat production
    elec_w: float | None = None  # electrical consumption
    pv_w: float | None = None
    curve: tuple[float, float, float, float] | None = None  # TOP29, TOP30, TOP31, TOP32
    shift: float | None = None  # TOP27
    heating_limit: float | None = None  # TOP77
    dhw_min: float = 0.0
    defrost_min: float = 0.0
    heating: bool | None = None  # heat pump in a heating mode
    compressor_starts_24h: float | None = None
    short_runs_24h: float | None = None
    rooms: dict[str, HourRoom] = field(default_factory=dict)


@dataclass(slots=True)
class Settings:
    """Global analysis settings."""

    pv_peak_w: float | None = None
    buffer: bool = False
    buffer_inside: bool = True
    design_outdoor: float = -12.0
    design_indoor: float = 20.0
    consultant_kw: float | None = None
    consultant_outdoor: float | None = None
    consultant_indoor: float | None = None
    heat_pump_kw: float | None = None
    comfort_tolerance: float = 0.5
    comfort_target_share: float = 0.95
    safety_margin: float = 0.5
    max_step: float = 2.0
    now: float | None = None


def r(value: float | None, digits: int = 2) -> float | None:
    """Round helper that keeps None."""
    return None if value is None else round(value, digits)


@dataclass(slots=True)
class Result:
    """Complete analysis result (serialisable via as_dict)."""

    status: str
    data: dict[str, Any]

    def as_dict(self) -> dict[str, Any]:
        return {"status": self.status, **self.data}
