"""Sensors with the results of the analysis."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE, UnitOfPower, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .coordinator import RoomClimateConfigEntry
from .entity import RoomClimateEntity
from .model import room_list
from .status_text import MIN_DAYS, message, progress

STATUS = ["setup", "collecting", "ready", "test_running", "ok"]
ROOM_STATES = ["ok", "too_cold", "too_warm", "critical", "unknown"]
CONFIDENCE = ["none", "low", "medium", "high"]


def _g(d: Any, *path: str) -> Any:
    for p in path:
        if not isinstance(d, dict):
            return None
        d = d.get(p)
    return d


def _pct(v: float | None) -> float | None:
    return None if v is None else round(100 * v, 1)


@dataclass(frozen=True, kw_only=True)
class RCSensor(SensorEntityDescription):
    value: Callable[[dict], Any]
    attrs: Callable[[dict], dict] | None = None


TEMP = {"native_unit_of_measurement": UnitOfTemperature.CELSIUS, "device_class": SensorDeviceClass.TEMPERATURE, "suggested_display_precision": 1}

HOUSE: tuple[RCSensor, ...] = (
    RCSensor(
        key="status",
        translation_key="status",
        device_class=SensorDeviceClass.ENUM,
        options=STATUS,
        value=lambda d: d.get("status") if d.get("status") in STATUS else None,
        attrs=lambda d: {
            "valid_days": progress(d)[0],
            "days_needed": MIN_DAYS,
            "direction": d.get("direction"),
            "missing": d.get("missing"),
            "hints": d.get("hints"),
            "updated": d.get("updated"),
            "data_hours": _g(d, "data", "hours"),
        },
    ),
    RCSensor(key="recommended_flow_cold", translation_key="recommended_flow_cold", **TEMP,
             value=lambda d: _g(d, "curve", "recommended", "flow_cold"),
             attrs=lambda d: {"heishamon": "TOP29", **(_g(d, "curve", "recommended") or {})}),
    RCSensor(key="recommended_flow_warm", translation_key="recommended_flow_warm", **TEMP,
             value=lambda d: _g(d, "curve", "recommended", "flow_warm"),
             attrs=lambda d: {"heishamon": "TOP30"}),
    RCSensor(key="next_step_flow_cold", translation_key="next_step_flow_cold", **TEMP,
             value=lambda d: _g(d, "curve", "next_step", "flow_cold"),
             attrs=lambda d: {"heishamon": "TOP29", "max_step_k": 2}),
    RCSensor(key="next_step_flow_warm", translation_key="next_step_flow_warm", **TEMP,
             value=lambda d: _g(d, "curve", "next_step", "flow_warm"),
             attrs=lambda d: {"heishamon": "TOP30"}),
    RCSensor(key="heating_limit_suggestion", translation_key="heating_limit_suggestion", **TEMP,
             value=lambda d: _g(d, "curve", "heating_limit_suggestion"),
             attrs=lambda d: {"heishamon": "TOP77", "current": _g(d, "curve", "heating_limit")}),
    RCSensor(key="critical_room", translation_key="critical_room",
             value=lambda d: _g(d, "rooms", d.get("critical_room") or "", "name") or d.get("critical_room"),
             attrs=lambda d: {"room_id": d.get("critical_room")}),
    RCSensor(key="comfort", translation_key="comfort", native_unit_of_measurement=PERCENTAGE,
             state_class=SensorStateClass.MEASUREMENT,
             value=lambda d: _pct(_g(d, "current_period", "comfort")),
             attrs=lambda d: {"underheat_kh": _g(d, "current_period", "underheat_kh"), "since": _g(d, "current_period", "start")}),
    RCSensor(key="flow_at_zero", translation_key="flow_at_zero", **TEMP,
             value=lambda d: _g(d, "current_period", "flow_at_0")),
    RCSensor(key="confidence", translation_key="confidence", device_class=SensorDeviceClass.ENUM, options=CONFIDENCE,
             value=lambda d: _g(d, "curve", "confidence")),
    RCSensor(key="heat_load", translation_key="heat_load", native_unit_of_measurement=UnitOfPower.KILO_WATT,
             device_class=SensorDeviceClass.POWER, suggested_display_precision=2,
             value=lambda d: _g(d, "heat_load", "heat_load_kw"),
             attrs=lambda d: {k: v for k, v in (d.get("heat_load") or {}).items() if k not in ("rooms", "points")}),
    RCSensor(key="heat_loss_coefficient", translation_key="heat_loss_coefficient", native_unit_of_measurement="W/K",
             suggested_display_precision=0, value=lambda d: _g(d, "heat_load", "h_w_per_k")),
    RCSensor(key="specific_heat_load", translation_key="specific_heat_load", native_unit_of_measurement="W/m²",
             suggested_display_precision=0, value=lambda d: _g(d, "heat_load", "specific_w_m2")),
)

ROOM: tuple[RCSensor, ...] = (
    RCSensor(key="state", translation_key="room_state", device_class=SensorDeviceClass.ENUM, options=ROOM_STATES,
             value=lambda r: r.get("state"),
             attrs=lambda r: {k: r.get(k) for k in ("target", "temperature", "deviation", "valve_mean", "model", "excluded_hours", "valid_hours", "in_calculation")}),
    RCSensor(key="comfort_7d", translation_key="room_comfort", native_unit_of_measurement=PERCENTAGE,
             state_class=SensorStateClass.MEASUREMENT, value=lambda r: _pct(r.get("comfort_7d"))),
    RCSensor(key="flow_needed", translation_key="flow_needed", **TEMP,
             value=lambda r: _g(r, "flow_needed", "-10"),
             attrs=lambda r: {"at_outdoor": -10, "at_0": _g(r, "flow_needed", "0")}),
)


async def async_setup_entry(hass: HomeAssistant, entry: RoomClimateConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coord = entry.runtime_data
    entities: list[SensorEntity] = [MessageSensor(coord)] + [HouseSensor(coord, d) for d in HOUSE]
    for r in room_list(coord.model):
        entities += [RoomSensor(coord, d, r["id"]) for d in ROOM]
    async_add_entities(entities)


class HouseSensor(RoomClimateEntity, SensorEntity):
    """House value; unavailable while the analysis has no value yet."""

    entity_description: RCSensor

    def __init__(self, coord, description: RCSensor) -> None:
        super().__init__(coord, description.key)
        self.entity_description = description

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        if self.entity_description.key == "status":
            return True
        return self.entity_description.value(self.coordinator.data or {}) is not None

    @property
    def native_value(self):
        return self.entity_description.value(self.coordinator.data or {})

    @property
    def extra_state_attributes(self):
        fn = self.entity_description.attrs
        return fn(self.coordinator.data or {}) if fn else None


class MessageSensor(RoomClimateEntity, SensorEntity):
    """What the analysis is doing right now and what the user should do."""

    entity_description = SensorEntityDescription(key="message", translation_key="message", icon="mdi:information-outline")

    def __init__(self, coord) -> None:
        super().__init__(coord, "message")

    @property
    def native_value(self) -> str:
        return message(self.coordinator.data, self.hass.config.language if self.hass else "en")[:255]

class RoomSensor(RoomClimateEntity, SensorEntity):
    entity_description: RCSensor

    def __init__(self, coord, description: RCSensor, room_id: str) -> None:
        super().__init__(coord, description.key, room_id)
        self.entity_description = description

    @property
    def available(self) -> bool:
        if not (super().available and self.room_data is not None):
            return False
        return self.entity_description.key == "state" or self.entity_description.value(self.room_data) is not None

    @property
    def native_value(self):
        return self.entity_description.value(self.room_data or {})

    @property
    def extra_state_attributes(self):
        fn = self.entity_description.attrs
        return fn(self.room_data or {}) if fn else None
