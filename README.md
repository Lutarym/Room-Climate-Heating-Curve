# Room Climate & Heating Curve by Lutarym

**English** · [Deutsch](README.de.md) · [Français](README.fr.md) · [日本語](README.ja.md)

Integration (`room_climate`) and card (`custom:room-climate-card`) for Home Assistant in one repository. The integration analyses the room climate of every room and derives the heating curve a Panasonic heat pump (HeishaMon by Lutarym) really needs. The card shows the house in 3D, edits all settings and shows the analysis.

The integration only **reads** the heating curve. It writes nothing to the heat pump; you apply the recommendation yourself.

The interface is available in German, English, French and Japanese.

## Installation via HACS

1. HACS, Custom repositories, add this repository as **Integration**.
2. Install "Room Climate & Heating Curve by Lutarym" and restart Home Assistant.
3. Settings, Devices & services, Add integration: **Room Climate & Heating Curve by Lutarym**.
4. Add the card to a dashboard:

```yaml
type: custom:room-climate-card
```

The integration serves the card itself; no dashboard resource is needed.

## Setup in the card

Card menu, **Settings** (administrators only):

| Tab | Content |
|---|---|
| System | HeishaMon device, outdoor sensors (main and comparison), PV, buffer tank (only if present), extra heat sources, heat load from an energy consultant, rating |
| Rooms | profile per room: usage, group, heating surface, control, target, sensors, thermostat with valve position (Shelly TRV), RTL setting, fan, window contacts, night setback, extra heat, sun side, exterior wall, room heat load, "in calculation" |
| Doors | doors between neighbouring rooms (suggested from the floor plan): open, ajar, closed or door contact |
| Floor plan | the familiar 3D card editor: house, roof, floors, rooms |
| Discovery | suggests entities automatically (area, name, device class) |

Everything is stored in the integration, not in the card configuration. If you already have a 3D card with a floor plan, copy its YAML once into `type: custom:room-climate-card`: the first time you open Settings the floor plan is imported; after saving it can be removed from the YAML.

Rooms in calculation by default: living room, kitchen, bedroom, kids room, office, bathroom. Not in calculation: hall, stairs, storage, technical room, garage, carport, annex. Each room also gets a switch in Home Assistant.

## What the analysis does

1. **Outdoor temperature**: main sensor; replaced when the sun shines on it (PV above 30 % of peak and more than 3 K above the comparison sensor). Building inertia is handled by damping with a time constant (3 to 48 h) chosen automatically.
2. **Valid hours** per room: real heating hours only, no DHW/defrost (over 15 min), no settling after a curve change (12 h radiators, 48 h floor heating, +12 h with buffer), no open window (+1 h), no detected airing, no setback, no target change, no extra heat, no sun in sun-exposed rooms.
3. **Airing without contacts**: fast temperature drop confirmed by falling absolute humidity. Continuous airing (tilted window) is detected when a room stays colder than its model and drier than its neighbours. Mark false detections with "was not airing" in the analysis.
4. **Room model** per room (or zone of rooms with open doors) from daily medians: `(T_water − T_room)^n = c · (T_room − T_out)`, with outlier rejection. Throttled thermostat rooms only count while the valve was open.
5. **Heating curve**: for each outdoor temperature the flow the most demanding room needs, plus 0.5 K margin; the lowest line through TOP31/TOP32 gives new TOP29/TOP30. Changes in steps of at most 2 K.
6. **Curve comparison**: every curve that was active, with comfort, underheating, flow at 0 °C, compressor starts and COP per outdoor temperature.
7. **Heat load** from the energy signature, compared with the consultant's value (±15 % counts as a match), heating limit and bivalence point.
8. **Hints**: bottleneck room, hydraulic balancing, heat pump outdoor sensor offset, frequent airing.

Status: *Collecting data* → *Recommendation ready* → after a change *Test running* → *Curve fits*.

## Data

- Recorder long-term statistics (hourly means) for all measurements, up to one year back.
- State history (recorder, last 10 days) for operating mode (TOP4), DHW (TOP20), defrost (TOP26), window/door contacts, thermostat targets and fine temperature values for airing detection.
- The integration keeps its own hourly values so state information is not lost when the recorder purges it.

HeishaMon entities are read as `sensor.heishamon_<device>_top29` etc. Different entities can be set under System.

## Entities

House: status, recommended flow cold/warm (TOP29/TOP30), next step, suggested heating limit (TOP77), critical room, comfort, flow at 0 °C, confidence, heat load, heat loss per kelvin, specific heat load.
Per room: state, comfort 7 days, required flow at −10 °C, switch "in calculation".

## Development

```bash
pip install -r requirements_test.txt
pytest
python3 card-src/build.py   # builds custom_components/room_climate/www/room-climate-card.js
```

`card-src/house-3d-card.js` is the unchanged 3D card, `card-src/room-climate-ext.js` the extension.

## License

GNU General Public License v3.0 (GPL-3.0), see LICENSE. Copyright 2026 Lutarym
