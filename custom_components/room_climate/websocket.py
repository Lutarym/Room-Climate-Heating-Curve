"""Websocket commands used by the card."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import DOMAIN, SIGNAL_UPDATED, VERSION


def _coordinator(hass: HomeAssistant):
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data if entries else None


def _not_set_up(connection, msg) -> None:
    connection.send_error(msg["id"], "not_set_up", "Room Climate & Heating Curve is not set up")


@callback
def async_register(hass: HomeAssistant) -> None:
    for handler in (ws_get, ws_save, ws_analysis, ws_subscribe, ws_reject, ws_refresh):
        websocket_api.async_register_command(hass, handler)


def _payload(coord) -> dict[str, Any]:
    return {"version": VERSION, "model": coord.model, "revision": coord.model_revision}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/model/get"})
@callback
def ws_get(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    coord = _coordinator(hass)
    if coord is None:
        return _not_set_up(connection, msg)
    connection.send_result(msg["id"], _payload(coord))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/model/save", vol.Required("model"): dict})
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    coord = _coordinator(hass)
    if coord is None:
        return _not_set_up(connection, msg)
    await coord.async_save_model(msg["model"])
    connection.send_result(msg["id"], _payload(coord))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/analysis/get"})
@callback
def ws_analysis(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    coord = _coordinator(hass)
    if coord is None:
        return _not_set_up(connection, msg)
    connection.send_result(msg["id"], {"analysis": coord.data, "revision": coord.model_revision})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    """Event {kind: model|analysis} whenever something changes."""

    @callback
    def forward(kind: str) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], {"kind": kind}))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_UPDATED, forward)
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ventilation/reject",
        vol.Required("room_id"): str,
        vol.Required("start"): vol.Coerce(float),
    }
)
@websocket_api.async_response
async def ws_reject(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    coord = _coordinator(hass)
    if coord is None:
        return _not_set_up(connection, msg)
    await coord.async_reject_ventilation(msg["room_id"], msg["start"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/refresh"})
@websocket_api.async_response
async def ws_refresh(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    coord = _coordinator(hass)
    if coord is None:
        return _not_set_up(connection, msg)
    await coord.async_refresh()
    connection.send_result(msg["id"])
