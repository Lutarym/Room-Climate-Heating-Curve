"""Room Climate & Heating Curve: room climate analysis and heating curve recommendation."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import CARD_FILE, CARD_URL, DOMAIN, THREE_FILE, THREE_URL, VERSION
from .coordinator import RoomClimateConfigEntry, RoomClimateCoordinator
from .websocket import async_register as async_register_ws

PLATFORMS = [Platform.SENSOR, Platform.SWITCH]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the card and register the websocket commands."""
    base = Path(__file__).parent
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(CARD_URL, str(base / CARD_FILE), False),
            StaticPathConfig(THREE_URL, str(base / THREE_FILE), True),
        ]
    )
    add_extra_js_url(hass, f"{CARD_URL}?v={VERSION}")
    async_register_ws(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: RoomClimateConfigEntry) -> bool:
    coordinator = RoomClimateCoordinator(hass, entry)
    await coordinator.async_load()
    entry.runtime_data = coordinator
    await coordinator.async_config_entry_first_refresh()
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: RoomClimateConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
