"""Switch per room: use the room for the heating curve."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import SIGNAL_UPDATED
from .coordinator import RoomClimateConfigEntry
from .entity import RoomClimateEntity
from .model import room_list


async def async_setup_entry(hass: HomeAssistant, entry: RoomClimateConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coord = entry.runtime_data
    async_add_entities(InCalculationSwitch(coord, r["id"]) for r in room_list(coord.model))


class InCalculationSwitch(RoomClimateEntity, SwitchEntity):
    _attr_translation_key = "in_calculation"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_icon = "mdi:calculator-variant"

    def __init__(self, coord, room_id: str) -> None:
        super().__init__(coord, "in_calculation", room_id)

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_UPDATED, self._changed))

    @callback
    def _changed(self, _kind: str) -> None:
        self.async_write_ha_state()

    @property
    def available(self) -> bool:
        return self.room_id in self.coordinator.model["rooms"]

    @property
    def is_on(self) -> bool:
        return bool(self.coordinator.model["rooms"].get(self.room_id, {}).get("in_calculation"))

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_in_calculation(self.room_id, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_in_calculation(self.room_id, False)
