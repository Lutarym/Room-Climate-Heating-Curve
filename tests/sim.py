"""Synthetic house used by the tests: rooms follow the heat balance model exactly."""

import math
import random

from custom_components.room_climate.analysis.curve import curve_flow
from custom_components.room_climate.analysis.outdoor import damp
from custom_components.room_climate.analysis.room_model import RoomModel
from custom_components.room_climate.analysis.structs import Hour, HourRoom, RoomSpec

START = 1_700_000_000 - 1_700_000_000 % 86400

ROOMS = [
    RoomSpec(id="wohnen", name="Wohnzimmer", area_m2=30, surface="radiator", control="fixed", target=21, exterior_wall_m=12),
    RoomSpec(id="bad", name="Bad", type="bath", area_m2=8, surface="radiator", control="fixed", target=23, exterior_wall_m=3),
    RoomSpec(id="schlaf", name="Schlafzimmer", area_m2=14, surface="floor", control="thermostat", has_valve=True, target=19, exterior_wall_m=7),
]
TRUE_C = {"wohnen": 0.8, "bad": 1.0, "schlaf": 0.5}


def simulate(days=30, curve=(45.0, 30.0, -15.0, 15.0), shift=0.0, tau=12.0, seed=1, h_wk=200.0):
    rnd = random.Random(seed)
    outdoor = {}
    for i in range(days * 24):
        ts = START + i * 3600
        outdoor[ts] = 2 + 8 * math.sin(2 * math.pi * i / (24 * 9)) + 3 * math.sin(2 * math.pi * (i % 24) / 24)
    damped = damp(outdoor, tau)
    hours = []
    for ts, o in sorted(outdoor.items()):
        flow = curve_flow(curve, shift, o)
        ret = flow - 5
        water = flow - 2.5
        h = Hour(ts=ts, outdoor_main=o + rnd.gauss(0, 0.1), outdoor_wp=o - 0.3, flow=flow, ret=ret,
                 flow_target=flow, curve=curve, shift=shift, heating_limit=16.0, heating=True)
        temps = []
        for spec in ROOMS:
            m = RoomModel(spec.id, TRUE_C[spec.id], spec.exponent, 0, 0, None, None, None, "high")
            t = m.expected_temp(water, damped[ts])
            valve = None
            if spec.control == "thermostat":
                if t > spec.target:
                    valve = max(5.0, 100 * (1 - (t - spec.target) / 3))
                    t = spec.target + 0.1
                else:
                    valve = 100.0
            t += rnd.gauss(0, 0.05)
            h.rooms[spec.id] = HourRoom(temp=t, hum=45.0, valve=valve, target=spec.target)
            temps.append((t, spec.area_m2))
        ti = sum(t * a for t, a in temps) / sum(a for _, a in temps)
        h.heat_w = max(0.0, h_wk * (ti - o) - 300 + rnd.gauss(0, 50))
        h.elec_w = h.heat_w / 3.5
        hours.append(h)
    return hours
