"""Common entity base."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, NAME, VERSION
from .coordinator import RoomClimateCoordinator


class RoomClimateEntity(CoordinatorEntity[RoomClimateCoordinator]):
    _attr_has_entity_name = True

    def __init__(self, coordinator: RoomClimateCoordinator, key: str, room_id: str | None = None) -> None:
        super().__init__(coordinator)
        self.room_id = room_id
        entry_id = coordinator.config_entry.entry_id
        if room_id is None:
            self._attr_unique_id = f"{entry_id}_{key}"
            self._attr_device_info = DeviceInfo(
                identifiers={(DOMAIN, entry_id)},
                name=NAME,
                entry_type=DeviceEntryType.SERVICE,
                sw_version=VERSION,
            )
        else:
            self._attr_unique_id = f"{entry_id}_{room_id}_{key}"
            room = next((r for r in _rooms(coordinator) if r[0] == room_id), (room_id, room_id))
            self._attr_device_info = DeviceInfo(
                identifiers={(DOMAIN, f"{entry_id}_{room_id}")},
                name=f"Room Climate {room[1]}",
                entry_type=DeviceEntryType.SERVICE,
                via_device=(DOMAIN, entry_id),
            )

    @property
    def room_data(self) -> dict | None:
        data = self.coordinator.data or {}
        return (data.get("rooms") or {}).get(self.room_id)


def _rooms(coordinator: RoomClimateCoordinator) -> list[tuple[str, str]]:
    from .model import room_list

    return [(r["id"], r["name"]) for r in room_list(coordinator.model)]
