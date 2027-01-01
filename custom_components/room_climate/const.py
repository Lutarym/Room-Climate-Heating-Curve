"""Constants of the Room Climate & Heating Curve integration."""

from __future__ import annotations

DOMAIN = "room_climate"
NAME = "Room Climate & Heating Curve"
VERSION = "0.2.3"

STORE_VERSION = 1
STORE_MODEL = f"{DOMAIN}.model"
STORE_HOURS = f"{DOMAIN}.hours"

CARD_URL = f"/{DOMAIN}/room-climate-card.js"
CARD_FILE = "www/room-climate-card.js"
# Three.js next to the card, so the 3D view works without internet access
THREE_URL = f"/{DOMAIN}/three.module.min.js"
THREE_FILE = "www/three.module.min.js"

SIGNAL_UPDATED = f"{DOMAIN}_updated"

UPDATE_MINUTES = 60
MAX_HISTORY_DAYS = 365
BACKFILL_DAYS = 365
RECHECK_HOURS = 6  # recent hours are rebuilt on every run

# Room usage -> (label, default in calculation, default target)
ROOM_USES: dict[str, tuple[str, bool, float]] = {
    "living": ("Wohnzimmer", True, 21.0),
    "kitchen": ("Küche", True, 20.0),
    "bedroom": ("Schlafzimmer", True, 18.0),
    "kids": ("Kinderzimmer", True, 20.0),
    "office": ("Büro", True, 20.0),
    "bath": ("Bad", True, 22.0),
    "hall": ("Flur", False, 18.0),
    "stairs": ("Treppenhaus", False, 18.0),
    "storage": ("Abstellraum", False, 16.0),
    "technical": ("Technik", False, 16.0),
    "garage": ("Garage", False, 10.0),
    "carport": ("Carport", False, 5.0),
    "annex": ("Anbau", False, 16.0),
    "other": ("Sonstiges", False, 20.0),
}

# card room type -> usage
CARD_TYPE_USE = {
    "room": "living",
    "hall": "hall",
    "stairs": "stairs",
    "bath": "bath",
    "kitchen": "kitchen",
    "utility": "technical",
    "storage": "storage",
    "garage": "garage",
    "carport": "carport",
    "annex": "annex",
}

# words in a room name -> usage (checked before the card type)
NAME_USE = (
    ("schlaf", "bedroom"),
    ("kind", "kids"),
    ("büro", "office"),
    ("buero", "office"),
    ("arbeit", "office"),
    ("office", "office"),
    ("wohn", "living"),
    ("ess", "living"),
    ("küche", "kitchen"),
    ("kueche", "kitchen"),
    ("bad", "bath"),
    ("dusch", "bath"),
    ("wc", "bath"),
    ("flur", "hall"),
    ("diele", "hall"),
    ("treppe", "stairs"),
    ("abstell", "storage"),
    ("technik", "technical"),
    ("hwr", "technical"),
    ("heiz", "technical"),
    ("garage", "garage"),
    ("carport", "carport"),
    ("anbau", "annex"),
)

SURFACES = ("floor", "floor_rtl", "radiator", "radiator_fan", "wall", "none")
CONTROLS = ("thermostat", "fixed", "open", "closed")
DOOR_MODES = ("open", "partial", "closed", "contact")

# HeishaMon by Lutarym: key -> entity suffix (sensor.<prefix>_<suffix>)
HEISHAMON_KEYS: dict[str, str] = {
    "outdoor_wp": "top14",
    "flow": "top6",
    "return": "top5",
    "flow_target": "top7",
    "curve_flow_cold": "top29",
    "curve_flow_warm": "top30",
    "curve_outdoor_cold": "top31",
    "curve_outdoor_warm": "top32",
    "shift": "top27",
    "operating_mode": "top4",
    "valve_dhw": "top20",
    "defrost": "top26",
    "heating_mode": "top76",
    "heating_limit": "top77",
    "heat_power": "top15",
    "elec_power": "top16",
    "compressor_starts": "compressor_starts_24h",
    "short_runs": "compressor_short_runs_24h",
}
# TOP4 values that mean "the heat pump heats the house"
HEATING_MODES = {0, 2, 4, 6}
