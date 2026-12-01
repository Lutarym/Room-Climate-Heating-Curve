"""The house model: floor plan (card schema), room profiles, doors and plant.

The integration owns this model. The card reads and edits it via the
websocket API. Everything here is pure Python so it can be tested without
Home Assistant.
"""

from __future__ import annotations

import copy
import re
from typing import Any

from .analysis.structs import RoomSpec, Settings
from .const import (
    CARD_TYPE_USE,
    CONTROLS,
    DOOR_MODES,
    HEISHAMON_KEYS,
    NAME_USE,
    ROOM_USES,
    SURFACES,
)

MODEL_VERSION = 1


def _num(value: Any, default: float | None, lo: float | None = None, hi: float | None = None) -> float | None:
    try:
        v = float(value)
    except (TypeError, ValueError):
        return default
    if v != v:  # NaN
        return default
    if lo is not None:
        v = max(lo, v)
    if hi is not None:
        v = min(hi, v)
    return v


def _ent(value: Any) -> str | None:
    if isinstance(value, str) and re.fullmatch(r"[a-z_]+\.[a-z0-9_]+", value.strip()):
        return value.strip()
    return None


def _ents(value: Any) -> list[str]:
    if isinstance(value, str):
        value = [value]
    if not isinstance(value, list):
        return []
    out = []
    for v in value:
        e = _ent(v)
        if e and e not in out:
            out.append(e)
    return out


def _time(value: Any, default: str) -> str:
    if isinstance(value, str) and re.fullmatch(r"([01]?\d|2[0-3]):[0-5]\d", value.strip()):
        h, m = value.strip().split(":")
        return f"{int(h):02d}:{m}"
    return default


def slug(text: str) -> str:
    s = text.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        s = s.replace(a, b)
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")
    return s or "raum"


def guess_use(name: str, card_type: str) -> str:
    low = (name or "").lower()
    for word, use in NAME_USE:
        if word in low:
            return use
    return CARD_TYPE_USE.get(card_type, "other")


def empty_model() -> dict[str, Any]:
    return {
        "version": MODEL_VERSION,
        "card": {"floors": []},
        "rooms": {},
        "doors": [],
        "plant": normalize_plant({}),
        "feedback": {"rejected_ventilation": {}},
    }


def iter_card_rooms(card: dict[str, Any]):
    """(floor index, room dict) for every room of the floor plan."""
    for fi, floor in enumerate(card.get("floors") or []):
        if not isinstance(floor, dict):
            continue
        for room in floor.get("rooms") or []:
            if isinstance(room, dict):
                yield fi, room


def default_profile(name: str, card_type: str) -> dict[str, Any]:
    use = guess_use(name, card_type)
    _, calc, target = ROOM_USES[use]
    unheated = use in ("garage", "carport")
    return {
        "use": use,
        "in_calculation": calc,
        "group": "",
        "circuit": "hk1",
        "surface": "none" if unheated else "radiator",
        "control": "closed" if unheated else "thermostat",
        "thermostat": None,
        "valve": None,
        "rtl_setting": "",
        "target": target,
        "setback": {"enabled": False, "start": "22:00", "end": "06:00", "target": target - 2},
        "fan": None,
        "extra_heat": None,
        "sun_exposed": False,
        "exterior_wall_m": None,
        "height_m": None,
        "consultant_w": None,
        "vent_sensitivity": 1.0,
        "temp_entity": None,
        "hum_entity": None,
        "contacts": None,
    }


def normalize_profile(p: Any, name: str, card_type: str) -> dict[str, Any]:
    base = default_profile(name, card_type)
    if not isinstance(p, dict):
        return base
    out = dict(base)
    if p.get("use") in ROOM_USES:
        out["use"] = p["use"]
        if "in_calculation" not in p:
            out["in_calculation"] = ROOM_USES[out["use"]][1]
        if "target" not in p:
            out["target"] = ROOM_USES[out["use"]][2]
    if isinstance(p.get("in_calculation"), bool):
        out["in_calculation"] = p["in_calculation"]
    out["group"] = str(p.get("group") or "")[:40]
    out["surface"] = p.get("surface") if p.get("surface") in SURFACES else base["surface"]
    out["control"] = p.get("control") if p.get("control") in CONTROLS else base["control"]
    out["contacts"] = _ents(p["contacts"]) if isinstance(p.get("contacts"), list) else None
    for key in ("thermostat", "valve", "fan", "extra_heat", "temp_entity", "hum_entity"):
        out[key] = _ent(p.get(key))
    out["rtl_setting"] = str(p.get("rtl_setting") or "")[:20]
    out["target"] = _num(p.get("target"), out["target"], 5, 30)
    sb = p.get("setback") if isinstance(p.get("setback"), dict) else {}
    out["setback"] = {
        "enabled": bool(sb.get("enabled", False)),
        "start": _time(sb.get("start"), "22:00"),
        "end": _time(sb.get("end"), "06:00"),
        "target": _num(sb.get("target"), out["target"] - 2, 5, 30),
    }
    out["sun_exposed"] = bool(p.get("sun_exposed", False))
    out["exterior_wall_m"] = _num(p.get("exterior_wall_m"), None, 0, 200)
    out["height_m"] = _num(p.get("height_m"), None, 1.5, 8)
    out["consultant_w"] = _num(p.get("consultant_w"), None, 0, 50000)
    out["vent_sensitivity"] = _num(p.get("vent_sensitivity"), 1.0, 0.5, 3.0)
    return out


def normalize_plant(p: Any) -> dict[str, Any]:
    p = p if isinstance(p, dict) else {}
    buf = p.get("buffer") if isinstance(p.get("buffer"), dict) else {}
    cons = p.get("consultant") if isinstance(p.get("consultant"), dict) else {}
    ents = p.get("entities") if isinstance(p.get("entities"), dict) else {}
    prefix = p.get("heishamon")
    if not (isinstance(prefix, str) and re.fullmatch(r"[a-z0-9_]+", prefix)):
        prefix = None
    return {
        "heishamon": prefix,
        "entities": {k: _ent(v) for k, v in ents.items() if k in HEISHAMON_KEYS and _ent(v)},
        "outdoor_main": _ent(p.get("outdoor_main")),
        "outdoor_compare": _ent(p.get("outdoor_compare")),
        "pv_entity": _ent(p.get("pv_entity")),
        "pv_peak_w": _num(p.get("pv_peak_w"), None, 0, 1e6),
        "buffer": {
            "present": bool(buf.get("present", False)),
            "inside": bool(buf.get("inside", True)),
            "mixer": bool(buf.get("mixer", False)),
            "flow_entity": _ent(buf.get("flow_entity")),
        },
        "extra_heat": bool(p.get("extra_heat", False)),
        "heat_pump_kw": _num(p.get("heat_pump_kw"), None, 0, 100),
        "design_outdoor": _num(p.get("design_outdoor"), -12.0, -30, 10),
        "design_indoor": _num(p.get("design_indoor"), 20.0, 15, 25),
        "consultant": {
            "kw": _num(cons.get("kw"), None, 0, 200),
            "outdoor": _num(cons.get("outdoor"), None, -30, 10),
            "indoor": _num(cons.get("indoor"), None, 15, 25),
        },
        "comfort_tolerance": _num(p.get("comfort_tolerance"), 0.5, 0.1, 2.0),
        "max_step": _num(p.get("max_step"), 2.0, 0.5, 5.0),
    }


def normalize_model(raw: Any, previous: dict[str, Any] | None = None) -> dict[str, Any]:
    """Validate a model coming from the card or the store; assign room ids.

    Rooms without an id (floor plan taken over from the Lovelace card) keep the
    id of the previous room with the same name on the same floor.
    """
    m = raw if isinstance(raw, dict) else {}
    known: dict[tuple[int, str], str] = {}
    if previous:
        for fi, room in iter_card_rooms(previous.get("card") or {}):
            if isinstance(room.get("id"), str):
                known.setdefault((fi, (room.get("name") or "").strip().lower()), room["id"])
    card = copy.deepcopy(m.get("card")) if isinstance(m.get("card"), dict) else {"floors": []}
    card.pop("type", None)
    if not isinstance(card.get("floors"), list):
        card["floors"] = []
    used: set[str] = set()
    profiles_in = m.get("rooms") if isinstance(m.get("rooms"), dict) else {}
    profiles: dict[str, Any] = {}
    for fi, room in iter_card_rooms(card):
        rid = room.get("id")
        if not rid:
            rid = known.get((fi, (room.get("name") or "").strip().lower()))
        if not (isinstance(rid, str) and re.fullmatch(r"[a-z0-9_]+", rid)) or rid in used:
            base = slug(room.get("name") or room.get("type") or "raum")
            rid, k = base, 2
            while rid in used:
                rid, k = f"{base}_{k}", k + 1
        room["id"] = rid
        used.add(rid)
        profiles[rid] = normalize_profile(profiles_in.get(rid), room.get("name") or "", room.get("type") or "room")

    doors = []
    for d in m.get("doors") or []:
        if not isinstance(d, dict):
            continue
        rooms = [x for x in d.get("rooms") or [] if x in used]
        if len(rooms) != 2 or rooms[0] == rooms[1]:
            continue
        mode = d.get("mode") if d.get("mode") in DOOR_MODES else "closed"
        doors.append({"rooms": sorted(rooms), "mode": mode, "contact": _ent(d.get("contact"))})
    # one entry per pair
    seen = {}
    for d in doors:
        seen[tuple(d["rooms"])] = d
    fb = m.get("feedback") if isinstance(m.get("feedback"), dict) else {}
    rej = fb.get("rejected_ventilation") if isinstance(fb.get("rejected_ventilation"), dict) else {}
    return {
        "version": MODEL_VERSION,
        "card": card,
        "rooms": profiles,
        "doors": list(seen.values()),
        "plant": normalize_plant(m.get("plant")),
        "feedback": {
            "rejected_ventilation": {
                k: sorted({float(t) for t in v if isinstance(t, (int, float))})[-200:]
                for k, v in rej.items()
                if k in used and isinstance(v, list)
            }
        },
    }


def room_list(model: dict[str, Any]) -> list[dict[str, Any]]:
    """Flat list of rooms with card data and profile merged."""
    out = []
    for fi, room in iter_card_rooms(model["card"]):
        prof = model["rooms"].get(room["id"], {})
        floor = model["card"]["floors"][fi]
        out.append(
            {
                "id": room["id"],
                "name": room.get("name") or ROOM_USES[prof.get("use", "other")][0],
                "floor": fi,
                "floor_height": _num(floor.get("height"), 2.6),
                "area_m2": round((_num(room.get("w"), 3) or 3) * (_num(room.get("d"), 3) or 3), 2),
                **prof,
                # sensors set in the card settings win over the floor plan
                "temp_entity": prof.get("temp_entity") or _ent(room.get("temp_entity")),
                "hum_entity": prof.get("hum_entity") or _ent(room.get("hum_entity")),
                "contacts": prof["contacts"] if prof.get("contacts") is not None else _ents(room.get("contacts")),
            }
        )
    return out


def room_specs(model: dict[str, Any]) -> list[RoomSpec]:
    specs = []
    for r in room_list(model):
        heated = r["surface"] != "none" and r["control"] != "closed"
        specs.append(
            RoomSpec(
                id=r["id"],
                name=r["name"],
                type=r["use"],
                area_m2=r["area_m2"],
                surface=r["surface"],
                control=r["control"],
                has_valve=bool(r["valve"]),
                target=r["target"],
                in_calculation=bool(r["in_calculation"]) and heated and bool(r["temp_entity"]),
                sun_exposed=r["sun_exposed"],
                exterior_wall_m=r["exterior_wall_m"] or 0.0,
                height_m=r["height_m"] or r["floor_height"] or 2.6,
                heated=heated,
                consultant_w=r["consultant_w"],
                vent_sensitivity=r["vent_sensitivity"],
            )
        )
    return specs


def settings_from(model: dict[str, Any]) -> Settings:
    p = model["plant"]
    c = p["consultant"]
    return Settings(
        pv_peak_w=p["pv_peak_w"],
        buffer=p["buffer"]["present"],
        buffer_inside=p["buffer"]["inside"],
        design_outdoor=p["design_outdoor"],
        design_indoor=p["design_indoor"],
        consultant_kw=c["kw"],
        consultant_outdoor=c["outdoor"] if c["outdoor"] is not None else (p["design_outdoor"] if c["kw"] else None),
        consultant_indoor=c["indoor"],
        heat_pump_kw=p["heat_pump_kw"],
        comfort_tolerance=p["comfort_tolerance"],
        max_step=p["max_step"],
    )


def plant_entities(model: dict[str, Any]) -> dict[str, str]:
    """Entity per HeishaMon key: explicit override or <domain>.<prefix>_<suffix>."""
    p = model["plant"]
    out: dict[str, str] = {}
    for key, suffix in HEISHAMON_KEYS.items():
        if p["entities"].get(key):
            out[key] = p["entities"][key]
        elif p["heishamon"]:
            out[key] = f"sensor.{p['heishamon']}_{suffix}"
    return out


def static_zones(model: dict[str, Any]) -> list[list[str]]:
    """Rooms joined by doors that are always open or ajar."""
    return _components([d["rooms"] for d in model["doors"] if d["mode"] in ("open", "partial")])


def zones_with_contacts(model: dict[str, Any], open_share: dict[str, float]) -> list[list[str]]:
    """Static zones plus doors whose contact was open most of the time."""
    pairs = [d["rooms"] for d in model["doors"] if d["mode"] in ("open", "partial")]
    for d in model["doors"]:
        if d["mode"] == "contact" and d["contact"] and open_share.get(d["contact"], 0.0) >= 0.7:
            pairs.append(d["rooms"])
    return _components(pairs)


def _components(pairs: list[list[str]]) -> list[list[str]]:
    parent: dict[str, str] = {}

    def find(x: str) -> str:
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in pairs:
        parent[find(a)] = find(b)
    groups: dict[str, list[str]] = {}
    for x in list(parent):
        groups.setdefault(find(x), []).append(x)
    return [sorted(g) for g in groups.values() if len(g) > 1]


def entity_signature(model: dict[str, Any]) -> str:
    """Changes when the data source changes, so cached hours get rebuilt."""
    parts = sorted(plant_entities(model).items())
    p = model["plant"]
    parts += [("om", p["outdoor_main"]), ("oc", p["outdoor_compare"]), ("pv", p["pv_entity"]), ("bf", p["buffer"]["flow_entity"])]
    for r in room_list(model):
        parts.append((r["id"], r["temp_entity"], r["hum_entity"], r["valve"], r["thermostat"], tuple(r["contacts"]), r["extra_heat"]))
    return repr(parts)
