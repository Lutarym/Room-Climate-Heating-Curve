"""Keeps the house model, the hourly data cache and the analysis result."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator
from homeassistant.util import dt as dt_util

from .analysis.engine import analyse
from .analysis.ventilation import VentEvent, daily_profile
from .const import (
    BACKFILL_DAYS,
    DOMAIN,
    MAX_HISTORY_DAYS,
    RECHECK_HOURS,
    SIGNAL_UPDATED,
    STORE_HOURS,
    STORE_MODEL,
    STORE_VERSION,
    UPDATE_MINUTES,
)
from .datasource import fetch
from .hourly import (
    build_hours,
    contact_open_share,
    hour_from_dict,
    hour_starts,
    hour_to_dict,
    ventilation,
)
from .model import (
    empty_model,
    entity_signature,
    normalize_model,
    room_specs,
    settings_from,
    zones_with_contacts,
)

_LOGGER = logging.getLogger(__name__)
HISTORY_DAYS = 10  # state history (recorder retention) used per run at most
VENT_KEEP_DAYS = 30

type RoomClimateConfigEntry = ConfigEntry["RoomClimateCoordinator"]


class RoomClimateCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Runs the analysis once per hour."""

    config_entry: RoomClimateConfigEntry

    def __init__(self, hass: HomeAssistant, entry: RoomClimateConfigEntry) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(minutes=UPDATE_MINUTES),
        )
        self._model_store: Store[dict[str, Any]] = Store(hass, STORE_VERSION, STORE_MODEL)
        self._hours_store: Store[dict[str, Any]] = Store(hass, STORE_VERSION, STORE_HOURS)
        self.model: dict[str, Any] = empty_model()
        self.cache: dict[str, Any] = {"signature": None, "hours": {}, "vent": {}}
        self.model_revision = 0

    async def async_load(self) -> None:
        stored = await self._model_store.async_load()
        if stored:
            self.model = normalize_model(stored)
        cache = await self._hours_store.async_load()
        if cache and isinstance(cache.get("hours"), dict):
            self.cache = cache

    # ---------------------------------------------------------------- model

    async def async_save_model(self, raw: dict[str, Any]) -> dict[str, Any]:
        old_rooms = set(self.model["rooms"])
        self.model = normalize_model(raw, self.model)
        self.model_revision += 1
        await self._model_store.async_save(self.model)
        async_dispatcher_send(self.hass, SIGNAL_UPDATED, "model")
        if set(self.model["rooms"]) != old_rooms and self.config_entry:
            # room entities change: reload the entry (also refreshes)
            self.hass.config_entries.async_schedule_reload(self.config_entry.entry_id)
        else:
            await self.async_request_refresh()
        return self.model

    async def async_set_in_calculation(self, room_id: str, value: bool) -> None:
        if room_id not in self.model["rooms"]:
            return
        self.model["rooms"][room_id]["in_calculation"] = value
        self.model_revision += 1
        await self._model_store.async_save(self.model)
        async_dispatcher_send(self.hass, SIGNAL_UPDATED, "model")
        await self.async_request_refresh()

    async def async_reject_ventilation(self, room_id: str, start: float) -> None:
        """User says a detected airing was none: remember it and detect less often."""
        if room_id not in self.model["rooms"]:
            return
        fb = self.model["feedback"]["rejected_ventilation"].setdefault(room_id, [])
        fb.append(float(start))
        prof = self.model["rooms"][room_id]
        prof["vent_sensitivity"] = min(3.0, round(prof["vent_sensitivity"] + 0.1, 2))
        await self._model_store.async_save(self.model)
        # rebuild the recent hours with the new sensitivity
        self.cache["recheck_from"] = start - 3 * 3600
        await self.async_request_refresh()

    # ---------------------------------------------------------------- data

    async def _async_update_data(self) -> dict[str, Any]:
        model = self.model
        now = dt_util.utcnow()
        end = now.replace(minute=0, second=0, microsecond=0)
        sig = "v2:" + str(entity_signature(model))
        if self.cache.get("signature") != sig:
            self.cache = {"signature": sig, "hours": {}, "vent": {}}
        hours: dict[str, Any] = self.cache["hours"]

        if not model["rooms"]:
            return {"status": "setup", "missing": ["rooms"], "updated": now.isoformat()}

        last = max((float(k) for k in hours), default=None)
        if last is None:
            start = end - timedelta(days=BACKFILL_DAYS)
        else:
            start = dt_util.utc_from_timestamp(last) - timedelta(hours=RECHECK_HOURS - 1)
        if self.cache.get("recheck_from"):
            start = min(start, dt_util.utc_from_timestamp(self.cache.pop("recheck_from")))
        states_start = max(start, end - timedelta(days=HISTORY_DAYS))
        stats, states = await fetch(self.hass, model, start - timedelta(hours=1), states_start - timedelta(hours=3), end)

        tz = dt_util.get_default_time_zone()
        starts = hour_starts(start, end)
        vent = ventilation(model, states, states_start.timestamp(), end.timestamp())
        new = await self.hass.async_add_executor_job(build_hours, model, starts, stats, states, tz, vent)
        for h in new:
            if h.flow is not None or any(x.temp is not None for x in h.rooms.values()):
                hours[str(int(h.ts))] = hour_to_dict(h)
        # keep the detected events for the card
        for rid, events in vent.items():
            kept = [e for e in self.cache["vent"].get(rid, []) if e[0] < states_start.timestamp()]
            kept += [[e.start, e.end, round(e.drop_k, 2), e.confirmed_by_humidity] for e in events]
            self.cache["vent"][rid] = [e for e in kept if e[0] >= end.timestamp() - VENT_KEEP_DAYS * 86400]
        cutoff = end.timestamp() - MAX_HISTORY_DAYS * 86400
        for k in [k for k in hours if float(k) < cutoff]:
            del hours[k]
        self._hours_store.async_delay_save(lambda: self.cache, 30)

        door_contacts = [d["contact"] for d in model["doors"] if d["mode"] == "contact" and d["contact"]]
        share = contact_open_share(states, door_contacts, (end - timedelta(days=HISTORY_DAYS)).timestamp(), end.timestamp())
        zones = zones_with_contacts(model, share)
        settings = settings_from(model)
        settings.now = end.timestamp()
        offset = dt_util.now().utcoffset()
        offset_s = offset.total_seconds() if offset else 0.0
        all_hours = [hour_from_dict(v) for v in hours.values()]
        specs = room_specs(model)
        vent_out = {}
        days_seen = max(1.0, min(HISTORY_DAYS, len(all_hours) / 24))
        for rid, evs in self.cache["vent"].items():
            objs = [VentEvent(e[0], e[1], e[2], e[3]) for e in evs]
            vent_out[rid] = {
                "events": [o.as_dict() for o in objs[-50:]],
                **daily_profile(objs, min(days_seen, VENT_KEEP_DAYS), offset_s),
            }
        extras = {
            "ventilation": vent_out,
            "zones": zones,
            "data": {
                "hours": len(all_hours),
                "first": min((h.ts for h in all_hours), default=None),
                "last": max((h.ts for h in all_hours), default=None),
            },
        }
        result = await self.hass.async_add_executor_job(analyse, all_hours, specs, settings, zones, offset_s, extras)
        out = result.as_dict()
        out["updated"] = now.isoformat()
        return out

    def async_update_listeners(self) -> None:
        super().async_update_listeners()
        async_dispatcher_send(self.hass, SIGNAL_UPDATED, "analysis")
