
/* ==================================================================
 * Room Climate & Heating Curve: connection to the room_climate integration
 *
 * Die Integration speichert Haus, Räume, Türen und Anlage. Die Karte
 * zeigt sie, bearbeitet alles im eigenen Einstellungsmenü, schlägt
 * Entitäten automatisch vor und zeigt die Analyse.
 * ================================================================== */

const RC_DOMAIN = 'room_climate';
const RC_VERSION = '0.2.3';

const RC_USES = [
  ['living', 'Wohnzimmer'], ['kitchen', 'Küche'], ['bedroom', 'Schlafzimmer'], ['kids', 'Kinderzimmer'],
  ['office', 'Büro'], ['bath', 'Bad'], ['hall', 'Flur'], ['stairs', 'Treppenhaus'], ['storage', 'Abstellraum'],
  ['technical', 'Technik'], ['garage', 'Garage'], ['carport', 'Carport'], ['annex', 'Anbau'], ['other', 'Sonstiges']
];
const RC_SURFACES = [
  ['floor', 'Fußbodenheizung'], ['floor_rtl', 'Fußbodenheizung mit RTL-Ventil'], ['radiator', 'Heizkörper'],
  ['radiator_fan', 'Heizkörper mit Lüfter'], ['wall', 'Wandheizung'], ['none', 'keine Heizfläche']
];
const RC_CONTROLS = [
  ['thermostat', 'Thermostat regelt'], ['fixed', 'fest eingestellt'], ['open', 'voll offen'], ['closed', 'zu / nicht beheizt']
];
const RC_DOOR_MODES = [
  ['open', 'meist offen'], ['partial', 'angelehnt'], ['closed', 'meist zu'], ['contact', 'Türkontakt']
];
const RC_STATUS = {
  setup: 'Einrichtung fehlt',
  collecting: 'Sammelt Daten',
  ready: 'Empfehlung bereit',
  test_running: 'Test läuft',
  ok: 'Kurve passt'
};
const RC_MISSING = {
  rooms: 'Es sind noch keine Räume angelegt.',
  room_models: 'Für den kritischen Raum gibt es noch kein Raummodell (zu wenige gültige Heiztage).',
  days: 'Noch zu wenige gültige Tage (mindestens 7).',
  outdoor_span: 'Die Außentemperatur hat noch zu wenig geschwankt (mindestens 5 K).',
  curve: 'Die Heizkurve der Wärmepumpe ist nicht lesbar (HeishaMon TOP29 bis TOP32).'
};
const RC_REASONS = {
  not_heating: 'nicht geheizt', dhw_defrost: 'Warmwasser/Abtauen', settling: 'Einschwingen', window: 'Fenster offen',
  ventilation: 'Lüften erkannt', ventilation_continuous: 'Dauerlüften', setback: 'Absenkung',
  target_change: 'Solländerung', extra_heat: 'Zusatzheizung', sun: 'Sonne', no_data: 'keine Daten'
};
const RC_STATE_COLOR = { ok: 0x2ecc71, too_cold: 0x2f6bff, too_warm: 0xe8a33d, critical: 0xe8582c, unknown: NO_VALUE };
const RC_STATE_LABEL = { ok: 'passt', too_cold: 'zu kalt', too_warm: 'zu warm', critical: 'kritischer Raum', unknown: 'keine Daten' };

const RC_CSS = `
room-climate-card .rc-ov { position: fixed; inset: 0; z-index: 7; background: rgba(0,0,0,.55); display: flex; align-items: stretch; justify-content: center; }
room-climate-card .rc-win { background: var(--card-background-color, #1c1f26); color: var(--primary-text-color, #e6e6e6); width: min(980px, 100%); margin: 24px 12px; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
@media (max-width: 600px) { room-climate-card .rc-win { margin: 0; border-radius: 0; } }
room-climate-card .rc-head { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--divider-color, #333); }
room-climate-card .rc-head h2 { font-size: 17px; margin: 0; flex: 1; font-weight: 600; }
room-climate-card .rc-tabs { display: flex; gap: 4px; padding: 8px 14px 0; flex-wrap: wrap; border-bottom: 1px solid var(--divider-color, #333); }
room-climate-card .rc-tab { background: none; border: none; color: inherit; padding: 8px 12px; cursor: pointer; border-bottom: 2px solid transparent; font: inherit; opacity: .75; }
room-climate-card .rc-tab.on { border-color: var(--primary-color, #03a9f4); opacity: 1; font-weight: 600; }
room-climate-card .rc-body { flex: 1; overflow: auto; padding: 14px; }
room-climate-card .rc-foot { display: flex; gap: 8px; justify-content: flex-end; align-items: center; padding: 10px 14px; border-top: 1px solid var(--divider-color, #333); }
room-climate-card .rc-foot .rc-msg { flex: 1; font-size: 13px; opacity: .8; }
room-climate-card .rc-b { background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); border: none; border-radius: 6px; padding: 7px 14px; font: inherit; cursor: pointer; }
room-climate-card .rc-b.sec { background: transparent; color: inherit; border: 1px solid var(--divider-color, #555); }
room-climate-card .rc-b.small { padding: 3px 8px; font-size: 12px; }
room-climate-card .rc-b:disabled { opacity: .5; cursor: default; }
room-climate-card .rc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px 16px; }
room-climate-card .rc-f { display: flex; flex-direction: column; gap: 3px; font-size: 13px; }
room-climate-card .rc-f > span { opacity: .8; }
room-climate-card .rc-f input[type=text], room-climate-card .rc-f input[type=number], room-climate-card .rc-f input[type=time], room-climate-card .rc-f select { background: var(--secondary-background-color, #111); color: inherit; border: 1px solid var(--divider-color, #444); border-radius: 6px; padding: 6px 8px; font: inherit; min-width: 0; }
room-climate-card .rc-chk { display: flex; gap: 8px; align-items: center; font-size: 13px; }
room-climate-card .rc-hint { font-size: 12px; opacity: .75; line-height: 1.45; }
room-climate-card .rc-warn { font-size: 12px; color: #e8a33d; line-height: 1.45; }
room-climate-card .rc-card { border: 1px solid var(--divider-color, #333); border-radius: 10px; padding: 12px; margin-bottom: 12px; }
room-climate-card .rc-card h3 { margin: 0 0 8px; font-size: 15px; font-weight: 600; display: flex; gap: 8px; align-items: center; }
room-climate-card .rc-card h4 { margin: 12px 0 6px; font-size: 13px; font-weight: 600; opacity: .9; }
room-climate-card details.rc-card > summary { cursor: pointer; font-weight: 600; display: flex; gap: 8px; align-items: center; }
room-climate-card .rc-pill { font-size: 11px; padding: 2px 8px; border-radius: 10px; background: var(--secondary-background-color, #333); font-weight: 400; }
room-climate-card .rc-pill.on { background: #2e7d32; color: #fff; }
room-climate-card .rc-chips { display: flex; flex-wrap: wrap; gap: 4px; }
room-climate-card .rc-chip { display: inline-flex; gap: 4px; align-items: center; background: var(--secondary-background-color, #333); border-radius: 12px; padding: 2px 4px 2px 10px; font-size: 12px; }
room-climate-card .rc-chip button { background: none; border: none; color: inherit; cursor: pointer; }
room-climate-card table.rc-t { width: 100%; border-collapse: collapse; font-size: 13px; }
room-climate-card table.rc-t th, room-climate-card table.rc-t td { text-align: left; padding: 5px 6px; border-bottom: 1px solid var(--divider-color, #333); vertical-align: top; }
room-climate-card table.rc-t th { font-weight: 600; opacity: .8; }
room-climate-card table.rc-t select, room-climate-card table.rc-t input { background: var(--secondary-background-color, #111); color: inherit; border: 1px solid var(--divider-color, #444); border-radius: 6px; padding: 5px 6px; font: inherit; max-width: 100%; }
room-climate-card .rc-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
room-climate-card .rc-kpi { border: 1px solid var(--divider-color, #333); border-radius: 8px; padding: 8px 10px; }
room-climate-card .rc-kpi .t { font-size: 12px; opacity: .75; }
room-climate-card .rc-kpi .v { font-size: 20px; font-weight: 600; }
room-climate-card .rc-kpi .s { font-size: 11px; opacity: .7; }
room-climate-card .rc-banner { border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; background: var(--secondary-background-color, #263238); }
room-climate-card .rc-banner b { font-size: 15px; }
room-climate-card .rc-svg { width: 100%; height: auto; display: block; }
room-climate-card .rc-svg text { fill: currentColor; font-size: 11px; }
room-climate-card .rc-legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; margin-top: 4px; }
room-climate-card .rc-legend i { display: inline-block; width: 14px; height: 3px; vertical-align: middle; margin-right: 4px; }
room-climate-card .rc-sug { display: flex; gap: 8px; align-items: center; font-size: 13px; padding: 4px 0; border-bottom: 1px solid var(--divider-color, #333); }
room-climate-card .rc-sug span { flex: 1; }
room-climate-card .rc-note { position: absolute; left: 10px; top: 52px; z-index: 3; max-width: min(380px, calc(100% - 20px)); background: rgba(20,24,32,.88); color: #e6e6e6; border: 1px solid #2f3542; border-radius: 10px; padding: 10px 12px; font-size: 13px; line-height: 1.45; }
room-climate-card .rc-note b { display: block; margin-bottom: 4px; }
room-climate-card .rc-note button { margin-top: 8px; }
room-climate-card .rc-dstatus { font-size: 12px; line-height: 1.45; margin-bottom: 6px; }
`;

// Angaben, die nur Lovelace betreffen und nicht zum Haus gehören
const RC_LOVELACE_KEYS = ['type', 'grid_options', 'view_layout', 'layout_options', 'visibility', 'card_mod'];

// Haus und Grundriss aus einer Kartenkonfiguration, ohne Lovelace-Angaben und Raum-IDs
function rcGeometry(cfg) {
  const c = JSON.parse(JSON.stringify(cfg || {}));
  RC_LOVELACE_KEYS.forEach((k) => delete c[k]);
  (c.floors || []).forEach((f) => (f.rooms || []).forEach((r) => delete r.id));
  return c;
}

function rcSig(cfg) {
  return stableStringify(rcGeometry(cfg));
}

function rcClone(v) {
  return JSON.parse(JSON.stringify(v === undefined ? null : v));
}

function rcGet(obj, path) {
  return path.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj);
}

function rcSet(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (o[k] === null || o[k] === undefined || typeof o[k] !== 'object') o[k] = {};
    o = o[k];
  }
  o[keys[keys.length - 1]] = value;
}

function rcNorm(s) {
  return String(s || '').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

function rcNum(v, d) {
  if (v === null || v === undefined || v === '') return '–';
  const n = Number(v);
  return isFinite(n) ? n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
}

function rcDate(ts) {
  if (!ts) return '–';
  const d = new Date(ts * 1000);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' +
    d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

function rcDay(ts) {
  if (!ts) return '–';
  return new Date(ts * 1000).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function rcCurveText(c) {
  if (!c) return '–';
  return rcNum(c.flow_cold, 1) + ' °C bei ' + rcNum(c.outdoor_cold, 0) + ' °C, ' +
    rcNum(c.flow_warm, 1) + ' °C bei ' + rcNum(c.outdoor_warm, 0) + ' °C' +
    (c.shift ? ', Verschiebung ' + (c.shift > 0 ? '+' : '') + rcNum(c.shift, 0) + ' K' : '');
}

function rcCurveAt(c, t) {
  if (!c) return null;
  const lo = Math.min(c.outdoor_cold, c.outdoor_warm), hi = Math.max(c.outdoor_cold, c.outdoor_warm);
  const x = Math.min(hi, Math.max(lo, t));
  const f = c.flow_cold + (c.flow_warm - c.flow_cold) * (x - c.outdoor_cold) / ((c.outdoor_warm - c.outdoor_cold) || 1);
  return f + (c.shift || 0);
}

/* ---------- Autoerkennung (nur im Browser, aus hass.states und den Registern) ---------- */

class RcDiscovery {
  constructor(hass) {
    this.hass = hass;
    this.states = hass.states || {};
    this.entities = hass.entities || {};
    this.devices = hass.devices || {};
    this.areas = hass.areas || {};
  }

  attr(id, k) {
    const st = this.states[id];
    return st && st.attributes ? st.attributes[k] : undefined;
  }

  name(id) {
    return this.attr(id, 'friendly_name') || id;
  }

  areaName(id) {
    const e = this.entities[id];
    if (!e) return '';
    let aid = e.area_id;
    if (!aid && e.device_id && this.devices[e.device_id]) aid = this.devices[e.device_id].area_id;
    return aid && this.areas[aid] ? this.areas[aid].name : '';
  }

  // eigene Entitäten dieser Integration nie vorschlagen
  own(id) {
    const e = this.entities[id];
    return (e && e.platform === 'room_climate') || /(^|\.)room_climate_/.test(id);
  }

  ids(pred) {
    return Object.keys(this.states).filter((id) => {
      if (this.own(id)) return false;
      try { return pred(id, this.states[id]); } catch (e) { return false; }
    }).sort();
  }

  // Geräteklasse aus dem Zustand, sonst aus dem Entitätsregister
  dclass(id) {
    const e = this.entities[id] || {};
    return this.attr(id, 'device_class') || e.device_class || e.original_device_class || '';
  }

  isNumeric(id) {
    const st = this.states[id];
    return !!st && (st.state === 'unavailable' || st.state === 'unknown' || isFinite(parseFloat(st.state)));
  }

  isTemp(id) {
    if (id.startsWith('climate.')) return this.attr(id, 'current_temperature') !== undefined;
    if (!/^(sensor|number|input_number)\./.test(id)) return false;
    const u = String(this.attr(id, 'unit_of_measurement') || '');
    return this.dclass(id) === 'temperature' || u === '°C' || u === '°F' || u === 'C' ||
      (/temp/.test(id) && this.isNumeric(id) && u !== '%');
  }

  isHum(id) {
    if (id.startsWith('climate.')) return this.attr(id, 'current_humidity') !== undefined;
    if (!/^(sensor|number|input_number)\./.test(id)) return false;
    const u = String(this.attr(id, 'unit_of_measurement') || '');
    return this.dclass(id) === 'humidity' || (u === '%' && /humid|feucht|_hum|luftf/.test(id + ' ' + rcNorm(this.name(id))));
  }

  isContact(id) {
    return id.startsWith('binary_sensor.') && (['window', 'door', 'opening', 'garage_door'].indexOf(this.dclass(id)) >= 0 ||
      /fenster|window|tuer|tur|door|kontakt|contact/.test(id));
  }

  isPower(id) {
    return id.startsWith('sensor.') && this.attr(id, 'device_class') === 'power';
  }

  lists() {
    return {
      temp: this.ids((id) => this.isTemp(id) && !/_top\d+$/.test(id)),
      hum: this.ids((id) => this.isHum(id)),
      contact: this.ids((id) => this.isContact(id)),
      climate: this.ids((id) => id.startsWith('climate.')),
      valve: this.ids((id) => (id.startsWith('sensor.') || id.startsWith('number.')) && /valve|ventil|position/.test(id + ' ' + rcNorm(this.name(id)))),
      power: this.ids((id) => this.isPower(id)),
      active: this.ids((id) => /^(switch|binary_sensor|input_boolean|climate|fan|sensor)\./.test(id)),
      fan: this.ids((id) => /^(fan|switch|input_boolean)\./.test(id))
    };
  }

  heishamon() {
    const out = new Map();
    Object.keys(this.states).forEach((id) => {
      const m = /^sensor\.(.+)_top14$/.exec(id);
      if (!m) return;
      const e = this.entities[id];
      const lutarym = e && e.platform === 'heishamon_lutarym';
      if (lutarym || m[1].startsWith('heishamon')) out.set(m[1], { prefix: m[1], lutarym: lutarym, name: this.name(id) });
    });
    return [...out.values()];
  }

  // Raumname passt zu Bereich oder Name der Entität
  // 3 = Bereich heißt wie der Raum, 2 = Bereich ähnlich, 1 = Name enthält den Raum
  matches(room, id) {
    const rn = rcNorm(room.name);
    if (!rn) return 0;
    const an = rcNorm(this.areaName(id));
    if (an && an === rn) return 3;
    if (an && (an.indexOf(rn) >= 0 || rn.indexOf(an) >= 0)) return 2;
    const nm = ' ' + rcNorm(this.name(id)) + ' ' + rcNorm(id.split('.')[1]).replace(/ /g, ' ') + ' ';
    const flat = nm.replace(/ /g, '');
    if (flat.indexOf(rn.replace(/ /g, '')) >= 0) return 1.5;
    // jedes Wort des Raumnamens (ab 3 Zeichen) kommt vor
    const words = rn.split(' ').filter((w) => w.length >= 3);
    return words.length && words.every((w) => flat.indexOf(w) >= 0) ? 1 : 0;
  }

  label(id) {
    const st = this.states[id];
    const area = this.areaName(id);
    let v = '';
    if (st) {
      const u = this.attr(id, 'unit_of_measurement');
      if (id.startsWith('climate.')) {
        const h = this.attr(id, 'current_humidity');
        v = this.attr(id, 'current_temperature') + ' °C' + (h !== undefined && h !== null ? ' · ' + h + ' %' : '');
      } else v = st.state + (u ? ' ' + u : '');
    }
    return this.name(id) + (area ? ' · ' + area : '') + (v ? ' · ' + v : '');
  }

  best(room, list, used) {
    let best = null, score = 0;
    list.forEach((id) => {
      if (used && used.has(id)) return;
      const s = this.matches(room, id);
      if (s > score) { score = s; best = id; }
    });
    return best;
  }

  valveFor(climateId) {
    const e = this.entities[climateId];
    if (!e || !e.device_id) {
      // ohne Geräteregister: Ventil-Sensor mit gleichem Namen
      const base = climateId.split('.')[1];
      return this.ids((id) => /^(sensor|number)\./.test(id) && id.split('.')[1].indexOf(base) === 0 && /valve|ventil|position/.test(id))[0] || null;
    }
    const cands = Object.keys(this.entities).filter((id) => {
      const x = this.entities[id];
      return x.device_id === e.device_id && id !== climateId && /^(sensor|number)\./.test(id) && /valve|ventil|position/.test(id);
    });
    return cands.sort((a, b) => (a.startsWith('sensor.') ? -1 : 1) - (b.startsWith('sensor.') ? -1 : 1))[0] || null;
  }

  outdoor() {
    return this.ids((id) => id.startsWith('sensor.') && this.isTemp(id) &&
      /aussen|außen|outdoor|outside|aussentemp/.test(id + ' ' + rcNorm(this.name(id))) && !/_top14$/.test(id));
  }

  // Vorschläge für leere Felder; jeder Vorschlag hat path, value und Text
  suggest(model) {
    const out = [];
    const L = this.lists();
    const add = (path, value, text) => {
      if (value && !rcGet(model, path)) out.push({ path: path, value: value, text: text, on: true });
    };
    const hm = this.heishamon();
    if (hm.length && !model.plant.heishamon) add('plant.heishamon', hm[0].prefix, 'HeishaMon: ' + hm[0].prefix);
    const outs = this.outdoor();
    add('plant.outdoor_main', outs[0], 'Außenfühler: ' + this.name(outs[0] || ''));
    if (outs[1]) add('plant.outdoor_compare', outs[1], 'Vergleichsfühler außen: ' + this.name(outs[1]));
    const pv = L.power.find((id) => /pv|solar|photovolt/.test(id));
    add('plant.pv_entity', pv, 'PV-Leistung: ' + this.name(pv || ''));
    const usedT = new Set(), usedH = new Set(), usedC = new Set();
    const eff = (r) => (r.id && model.rooms[r.id]) ? model.rooms[r.id] : r;
    (model.card.floors || []).forEach((f) => (f.rooms || []).forEach((r0) => {
      const r = eff(r0);
      if (r.temp_entity) usedT.add(r.temp_entity);
      if (r.hum_entity) usedH.add(r.hum_entity);
      (r.contacts || []).forEach((c) => usedC.add(c));
    }));
    (model.card.floors || []).forEach((f, fi) => (f.rooms || []).forEach((r0, ri) => {
      const r = Object.assign({ name: r0.name, id: r0.id }, eff(r0));
      const base = (r0.id && model.rooms[r0.id]) ? 'rooms.' + r0.id : 'card.floors.' + fi + '.rooms.' + ri;
      const label = (r.name || 'Raum') + ': ';
      if (!r.temp_entity) {
        const t = this.best(r, L.temp.filter((x) => !x.startsWith('climate.')), usedT) ||
          this.best(r, L.temp.filter((x) => x.startsWith('climate.')), usedT);
        if (t) { usedT.add(t); add(base + '.temp_entity', t, label + 'Temperatur ' + this.name(t)); }
      }
      if (!r.hum_entity) {
        const h = this.best(r, L.hum, usedH);
        if (h) { usedH.add(h); add(base + '.hum_entity', h, label + 'Luftfeuchte ' + this.name(h)); }
      }
      if (!(r.contacts || []).length) {
        const cs = L.contact.filter((id) => !usedC.has(id) && this.matches(r, id) >= 1.5 && this.dclass(id) !== 'door');
        if (cs.length) out.push({ path: base + '.contacts', value: cs, text: label + 'Fensterkontakte ' + cs.map((c) => this.name(c)).join(', '), on: true });
      }
      const prof = model.rooms[r.id];
      if (prof && !prof.thermostat) {
        const c = this.best(r, L.climate);
        if (c) {
          add('rooms.' + r.id + '.thermostat', c, label + 'Thermostat ' + this.name(c));
          const v = this.valveFor(c);
          if (v && !prof.valve) add('rooms.' + r.id + '.valve', v, label + 'Ventilstellung ' + this.name(v));
        }
      }
    }));
    return out;
  }
}

/* ---------- Grundriss: benachbarte Räume für Türen ---------- */

function rcAdjacent(card) {
  const pairs = [];
  (card.floors || []).forEach((f) => {
    const rs = (f.rooms || []).filter((r) => r.id);
    for (let i = 0; i < rs.length; i++) {
      for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i], b = rs[j];
        const tol = 0.2;
        const ovZ = Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z);
        const ovX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const touchX = Math.abs(a.x + a.w - b.x) < tol || Math.abs(b.x + b.w - a.x) < tol;
        const touchZ = Math.abs(a.z + a.d - b.z) < tol || Math.abs(b.z + b.d - a.z) < tol;
        if ((touchX && ovZ >= 0.5) || (touchZ && ovX >= 0.5)) pairs.push([a.id, b.id].sort());
      }
    }
  });
  return pairs;
}

/* ---------- Diagramme als SVG ---------- */

function rcChart(opts) {
  const W = 640, H = 300, L = 44, R = 12, T = 12, B = 34;
  const [x0, x1] = opts.x, [y0, y1] = opts.y;
  const sx = (x) => L + (x - x0) / (x1 - x0) * (W - L - R);
  const sy = (y) => H - B - (y - y0) / (y1 - y0) * (H - T - B);
  const parts = [];
  const step = (a, b, n) => {
    const raw = (b - a) / n;
    const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const d = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) || raw;
    const s = [];
    for (let v = Math.ceil(a / d) * d; v <= b + 1e-9; v += d) s.push(Math.round(v * 1000) / 1000);
    return s;
  };
  step(x0, x1, opts.xTicks || 7).forEach((x) => {
    parts.push('<line x1="' + sx(x) + '" x2="' + sx(x) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="currentColor" stroke-opacity=".12"/>');
    parts.push('<text x="' + sx(x) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + rcNum(x, x % 1 ? 1 : 0) + '</text>');
  });
  step(y0, y1, opts.yTicks || 5).forEach((y) => {
    parts.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + sy(y) + '" y2="' + sy(y) + '" stroke="currentColor" stroke-opacity=".12"/>');
    parts.push('<text x="' + (L - 6) + '" y="' + (sy(y) + 4) + '" text-anchor="end">' + rcNum(y, y % 1 ? 1 : 0) + '</text>');
  });
  parts.push('<text x="' + ((W + L) / 2) + '" y="' + (H - 4) + '" text-anchor="middle" opacity=".8">' + esc(opts.xLabel) + '</text>');
  parts.push('<text x="12" y="' + ((H - B + T) / 2) + '" transform="rotate(-90 12 ' + ((H - B + T) / 2) + ')" text-anchor="middle" opacity=".8">' + esc(opts.yLabel) + '</text>');
  (opts.lines || []).forEach((ln) => {
    const pts = ln.points.filter((p) => p[1] !== null && p[1] !== undefined && isFinite(p[1]));
    if (pts.length < 2) return;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1)).join(' ');
    parts.push('<path d="' + d + '" fill="none" stroke="' + ln.color + '" stroke-width="' + (ln.width || 2) + '"' +
      (ln.dash ? ' stroke-dasharray="' + ln.dash + '"' : '') + '/>');
  });
  (opts.points || []).forEach((pt) => {
    if (pt[1] === null || pt[1] === undefined) return;
    parts.push('<circle cx="' + sx(pt[0]).toFixed(1) + '" cy="' + sy(pt[1]).toFixed(1) + '" r="' + (pt[3] || 3) +
      '" fill="' + pt[2] + '" fill-opacity=".75"><title>' + esc(pt[4] || '') + '</title></circle>');
  });
  const legend = (opts.legend || []).map((l) => '<span><i style="background:' + l[1] + '"></i>' + esc(l[0]) + '</span>').join('');
  return '<svg class="rc-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.title || '') + '">' +
    parts.join('') + '</svg><div class="rc-legend">' + legend + '</div>';
}

/* ---------- Karte ---------- */

class RoomClimateCard extends House3DCard {

  // Im Dashboard-Editor erscheint der vollständige Editor der 3D-Karte
  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return House3DCard.getStubConfig();
  }

  constructor() {
    super();
    this._rc = { started: false, model: null, analysis: null, state: 'init', revision: 0 };
    this._lovelace = {};
    this._ov = null;
  }

  setConfig(config) {
    this._lovelace = config || {};
    this._legacy = Array.isArray(this._lovelace.floors) && this._lovelace.floors.length > 0;
    this._applyCardConfig();
  }

  _applyCardConfig() {
    const m = this._rc.model;
    let cfg;
    if (this._legacy) {
      // Grundriss kommt aus der Kartenkonfiguration (Dashboard-Editor) und wird
      // automatisch in die Integration übernommen. Raum-IDs aus der Integration.
      cfg = rcClone(this._lovelace);
      if (m && m.card && rcSig(m.card) === rcSig(cfg)) {
        (cfg.floors || []).forEach((f, fi) => (f.rooms || []).forEach((r, ri) => {
          const mr = m.card.floors[fi] && m.card.floors[fi].rooms[ri];
          if (mr && mr.id) r.id = mr.id;
        }));
      }
      House3DCard.prototype.setConfig.call(this, this._withOverrides(cfg));
      this._paintRc();
      this._scheduleSync();
      return;
    }
    if (m && m.card && (m.card.floors || []).length) {
      cfg = Object.assign(rcClone(m.card), { type: 'custom:' + CARD_TAG });
      if (this._lovelace.title !== undefined) cfg.title = this._lovelace.title;
      if (this._lovelace.grid_options) cfg.grid_options = this._lovelace.grid_options;
    } else {
      cfg = Object.assign({}, this._lovelace);
    }
    House3DCard.prototype.setConfig.call(this, this._withOverrides(cfg));
    this._paintRc();
  }

  // Sensoren, die in den Einstellungen gesetzt wurden, auch im 3D-Haus anzeigen
  _withOverrides(cfg) {
    const m = this._rc.model;
    if (!m || !m.rooms) return cfg;
    (cfg.floors || []).forEach((f) => (f.rooms || []).forEach((r) => {
      const p = r.id && m.rooms[r.id];
      if (!p) return;
      if (p.temp_entity) r.temp_entity = p.temp_entity;
      if (p.hum_entity) r.hum_entity = p.hum_entity;
      if (Array.isArray(p.contacts)) r.contacts = p.contacts.slice();
    }));
    return cfg;
  }

  // Grundriss der Karte in die Integration übernehmen, wenn er sich geändert hat
  _scheduleSync() {
    if (!this._legacy || this._rc.state !== 'ok' || !this.isAdmin() || !this._rc.model) return;
    const sig = rcSig(this._lovelace);
    if (sig === rcSig(this._rc.model.card) || sig === this._syncSig) return;
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(async () => {
      if (!this.isConnected) return;
      this._syncSig = sig;
      try {
        const model = rcClone(this._rc.model);
        model.card = rcGeometry(this._lovelace);
        const r = await this._hass.callWS({ type: RC_DOMAIN + '/model/save', model: model });
        this._rc.model = r.model;
        this._applyCardConfig();
      } catch (e) {
        this._syncSig = null;
        console.warn('room-climate-card: Grundriss konnte nicht übernommen werden', e);
      }
    }, 1500);
  }

  set hass(hass) {
    super.hass = hass;
    if (!this._rc.started && hass && hass.connection) this._start();
    if (this._ov && this._ov.kind === 'settings' && this._ov.planEditor) this._ov.planEditor.hass = hass;
  }

  get hass() {
    return this._hass;
  }

  disconnectedCallback() {
    if (super.disconnectedCallback) super.disconnectedCallback();
    this._stop();
  }

  connectedCallback() {
    if (super.connectedCallback) super.connectedCallback();
    if (!this._rc.started && this._hass) this._start();
  }

  _stop() {
    this._rc.started = false;
    const u = this._rc.unsub;
    this._rc.unsub = null;
    if (u) Promise.resolve(u).then((f) => { try { if (typeof f === 'function') f(); } catch (e) { /* schon beendet */ } });
  }

  async _start() {
    this._rc.started = true;
    try {
      await this._loadModel();
      await this._loadAnalysis();
      this._rc.unsub = this._hass.connection.subscribeMessage((ev) => {
        if (ev.kind === 'model') this._loadModel();
        else this._loadAnalysis();
      }, { type: RC_DOMAIN + '/subscribe' });
    } catch (e) {
      const code = e && (e.code || e.error);
      this._rc.state = (code === 'not_set_up' || code === 'unknown_command') ? 'missing' : 'error';
      this._rc.error = (e && e.message) || String(code || e);
      this._paintRc();
    }
  }

  async _loadModel() {
    const r = await this._hass.callWS({ type: RC_DOMAIN + '/model/get' });
    this._rc.model = r.model;
    this._rc.revision = r.revision;
    this._rc.state = 'ok';
    this._applyCardConfig();
  }

  async _loadAnalysis() {
    try {
      const r = await this._hass.callWS({ type: RC_DOMAIN + '/analysis/get' });
      this._rc.analysis = r.analysis;
    } catch (e) {
      this._rc.analysis = null;
    }
    if (this._built) {
      this.buildModeButtons();
      this.buildLegend();
      this.refreshView();
    }
    this._paintRc();
    if (this._ov && this._ov.kind === 'analysis') this._renderOverlay();
  }

  isAdmin() {
    return !!(this._hass && this._hass.user && this._hass.user.is_admin);
  }

  /* ---------- Menü ---------- */

  buildDom() {
    super.buildDom();
    if (!this.querySelector('#rc-style')) {
      const st = document.createElement('style');
      st.id = 'rc-style';
      st.textContent = RC_CSS;
      this.insertBefore(st, this.firstChild);
    }
    const drawer = this.querySelector('#drawer');
    const head = drawer && drawer.querySelector('.h3d-dhead');
    if (head) {
      const sec = document.createElement('div');
      sec.className = 'h3d-sec';
      sec.innerHTML = '<div class="h3d-h">Room Climate &amp; Heating Curve</div><div class="rc-dstatus" id="rc-dstatus"></div>' +
        '<div class="h3d-modes"><button type="button" id="rc-open-analysis">Analyse</button>' +
        '<button type="button" id="rc-open-settings">Einstellungen</button></div>';
      head.insertAdjacentElement('afterend', sec);
      sec.querySelector('#rc-open-analysis').addEventListener('click', () => this.openOverlay('analysis'));
      sec.querySelector('#rc-open-settings').addEventListener('click', () => this.openOverlay('settings'));
    }
    const tl = this.querySelector('.h3d-tl');
    if (tl) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'h3d-btn';
      b.id = 'rc-quick';
      b.title = 'Analyse der Heizkurve öffnen';
      b.textContent = 'Heizkurve';
      b.addEventListener('click', () => this.openOverlay('analysis'));
      tl.appendChild(b);
      const g = document.createElement('button');
      g.type = 'button';
      g.className = 'h3d-btn';
      g.id = 'rc-gear';
      g.title = 'Einstellungen Raumklima & Heizkurve';
      g.innerHTML = '&#9881;';
      g.addEventListener('click', () => this.openOverlay('settings'));
      tl.appendChild(g);
    }
    const stage = this.querySelector('#stage');
    if (stage && !this.querySelector('#rc-note')) {
      const n = document.createElement('div');
      n.className = 'rc-note';
      n.id = 'rc-note';
      n.style.display = 'none';
      stage.appendChild(n);
    }
    this._paintRc();
  }

  _paintRc() {
    const box = this.querySelector('#rc-dstatus');
    if (!box) return;
    const s = this._rc;
    let html;
    if (s.state === 'missing') {
      html = 'Die Integration „Room Climate &amp; Heating Curve“ ist nicht eingerichtet. Einstellungen, Geräte &amp; Dienste, Integration hinzufügen.';
    } else if (s.state === 'error') {
      html = 'Fehler: ' + esc(s.error || '');
    } else if (s.state === 'init') {
      html = 'Verbinde …';
    } else {
      const a = s.analysis;
      const st = a ? (RC_STATUS[a.status] || a.status) : 'noch keine Auswertung';
      html = 'Status: <b>' + esc(st) + '</b>';
      if (a && a.critical_room && a.rooms && a.rooms[a.critical_room]) html += '<br>Kritischer Raum: ' + esc(a.rooms[a.critical_room].name);
      const rooms = s.model && Object.keys(s.model.rooms || {}).length;
      if (!rooms && this._legacy) html += '<br>Grundriss dieser Karte in den Einstellungen übernehmen.';
      else if (!rooms) html += '<br>Noch kein Haus angelegt: Einstellungen öffnen.';
    }
    box.innerHTML = html;
    const sb = this.querySelector('#rc-open-settings');
    if (sb) sb.disabled = !this.isAdmin() || s.state !== 'ok';
    const ab = this.querySelector('#rc-open-analysis');
    if (ab) ab.disabled = s.state !== 'ok';
    const q = this.querySelector('#rc-quick');
    if (q) q.style.display = s.state === 'ok' ? '' : 'none';
    const g = this.querySelector('#rc-gear');
    if (g) g.style.display = s.state === 'ok' && this.isAdmin() ? '' : 'none';
    this._paintNote();
  }

  // Hinweis im Bild, solange etwas eingerichtet werden muss oder Daten fehlen
  _paintNote() {
    const n = this.querySelector('#rc-note');
    if (!n) return;
    const s = this._rc;
    const a = s.analysis;
    let title = '', text = '', btn = '';
    const rooms = s.model ? Object.keys(s.model.rooms || {}).length : 0;
    if (s.state === 'missing') {
      title = 'Integration nicht eingerichtet';
      text = 'Einstellungen, Geräte &amp; Dienste, Integration hinzufügen: „Room Climate &amp; Heating Curve“. Danach die Seite neu laden.';
    } else if (s.state === 'error') {
      title = 'Keine Verbindung zur Integration';
      text = esc(s.error || '');
    } else if (s.state === 'ok' && !rooms && !this._legacy) {
      title = 'Noch kein Haus angelegt';
      text = 'Dashboard bearbeiten, diese Karte bearbeiten: Haus, Etagen und Räume wie gewohnt im Editor anlegen. Der Grundriss wird automatisch übernommen.';
    } else if (s.state === 'ok' && a) {
      const miss = a.missing || [];
      if (miss.indexOf('curve') >= 0) {
        title = 'Heizkurve nicht lesbar';
        text = 'Unter Einstellungen, Anlage das HeishaMon-Gerät wählen.';
        btn = 'plant';
      } else if (a.rooms && !Object.keys(a.rooms).some((k) => a.rooms[k].in_calculation)) {
        title = 'Kein Raum in Berechnung';
        text = 'Unter Einstellungen, Räume einen Temperatursensor eintragen und „In Berechnung“ einschalten. Die Erkennung schlägt Sensoren vor.';
        btn = 'rooms';
      } else if (a.status === 'collecting') {
        let days = 0;
        Object.keys(a.rooms || {}).forEach((k) => {
          const r = a.rooms[k];
          if (r.in_calculation && r.model && r.model.days_used > days) days = r.model.days_used;
        });
        const h = (a.data && a.data.hours) || 0;
        title = 'Sammelt Daten';
        text = Math.min(days, 7) + ' von 7 gültigen Heiztagen, ' + h + ' Stunden Daten. Details unter Heizkurve.';
      }
    }
    if (!title || !this.isAdmin()) btn = '';
    n.style.display = title ? '' : 'none';
    n.innerHTML = title ? '<b>' + title + '</b>' + text + (btn ? '<br><button type="button" class="h3d-btn" id="rc-note-btn">&#9881; Einstellungen öffnen</button>' : '') : '';
    const nb = n.querySelector('#rc-note-btn');
    if (nb) nb.addEventListener('click', () => this.openOverlay('settings', btn));
  }

  /* ---------- Darstellung „Analyse“ im 3D-Modell ---------- */

  availableModes() {
    const base = super.availableModes();
    return this._rc && this._rc.analysis && this._rc.analysis.rooms ? base.concat([{ value: 'analysis', label: 'Analyse' }]) : base;
  }

  mode() {
    const m = super.mode();
    if (m === 'analysis' && !(this._rc && this._rc.analysis && this._rc.analysis.rooms)) return 'temp';
    return m;
  }

  _roomResult(fi, ri) {
    const room = this.config.floors[fi] && this.config.floors[fi].rooms[ri];
    const a = this._rc && this._rc.analysis;
    return room && room.id && a && a.rooms ? a.rooms[room.id] : null;
  }

  valueColor(fi, ri, room) {
    if (this.mode() === 'analysis') {
      const r = this._roomResult(fi, ri);
      if (!r) return NO_VALUE;
      if (!r.in_calculation) return 0x5d6675;
      return RC_STATE_COLOR[r.state] !== undefined ? RC_STATE_COLOR[r.state] : NO_VALUE;
    }
    return super.valueColor(fi, ri, room);
  }

  labelLines(fi, ri) {
    if (this.mode() !== 'analysis') return super.labelLines(fi, ri);
    const r = this._roomResult(fi, ri);
    const out = [];
    if (TAG_STYLES.indexOf(this.styleNow()) >= 0) return out;
    if (r && r.temperature !== null && r.temperature !== undefined) out.push(rcNum(r.temperature, 1) + ' °C');
    if (r && r.deviation !== null && r.deviation !== undefined) out.push((r.deviation > 0 ? '+' : '') + rcNum(r.deviation, 1) + ' K zum Soll');
    if (r && !r.in_calculation) out.push('nicht in Berechnung');
    return out;
  }

  buildLegend() {
    if (this.mode() !== 'analysis' || this.styleNow() === 'thermal') return super.buildLegend();
    const item = (color, text) =>
      '<div class="h3d-li"><span class="h3d-sw" style="background:' + toCss(color) + '"></span>' + esc(text) + '</div>';
    this.querySelector('#legend').innerHTML = Object.keys(RC_STATE_LABEL).map((k) => item(RC_STATE_COLOR[k], RC_STATE_LABEL[k])).join('') +
      item(0x5d6675, 'nicht in Berechnung') +
      '<div class="h3d-li-note">Zustand gegenüber der Solltemperatur. Kritisch ist der Raum, der die Heizkurve bestimmt.</div>';
  }

  renderInfo() {
    super.renderInfo();
    const sel = this.selected;
    const box = this.querySelector('#info-panel');
    if (!sel || !box) return;
    const r = this._roomResult(sel.fi, sel.ri);
    if (!r) return;
    const m = r.model || {};
    const rows = [
      ['Zustand', RC_STATE_LABEL[r.state] || '–'],
      ['Soll', rcNum(r.target, 1) + ' °C'],
      ['Komfort 7 Tage', r.comfort_7d === null || r.comfort_7d === undefined ? '–' : rcNum(r.comfort_7d * 100, 0) + ' %'],
      ['Vorlauf nötig bei −10 °C', r.flow_needed && r.flow_needed['-10'] ? rcNum(r.flow_needed['-10'], 1) + ' °C' : '–'],
      ['Raummodell', m.quality ? ({ none: 'keins', low: 'grob', medium: 'mittel', high: 'gut' }[m.quality] || m.quality) + ', ' + (m.days_used || 0) + ' Tage' : '–'],
      ['In Berechnung', r.in_calculation ? 'ja' : 'nein']
    ];
    const html = '<div class="h3d-box h3d-rows" id="rc-roombox"><div class="h3d-h">Heizkurven-Analyse</div>' +
      rows.map((x) => '<div class="h3d-row"><span>' + esc(x[0]) + '</span><span>' + esc(x[1]) + '</span></div>').join('') + '</div>';
    const old = box.querySelector('#rc-roombox');
    if (old) old.outerHTML = html;
    else {
      const name = box.querySelector('.h3d-sub');
      if (name) name.insertAdjacentHTML('afterend', html); else box.insertAdjacentHTML('beforeend', html);
    }
    this._infoHtml = box.innerHTML;
  }

  /* ---------- Fenster für Analyse und Einstellungen ---------- */

  openOverlay(kind, tab) {
    if (this._rc.state !== 'ok') return;
    if (kind === 'settings' && !this.isAdmin()) return;
    this.setMenu(false);
    this.closeOverlay(true);
    const el = document.createElement('div');
    el.className = 'rc-ov';
    el.addEventListener('click', (e) => { if (e.target === el) this.closeOverlay(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeOverlay(); });
    // Ereignisse der Felder nicht an die 3D-Ansicht oder Lovelace weitergeben
    ['pointerdown', 'wheel', 'touchstart'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    this.appendChild(el);
    this._ov = { kind: kind, el: el, tab: tab || (kind === 'settings' ? (this._rc.model && Object.keys(this._rc.model.rooms || {}).length ? 'plant' : 'plan') : 'overview') };
    if (kind === 'settings') {
      this._ov.draft = rcClone(this._rc.model);
      if (this._legacy) this._ov.draft.card = rcGeometry(this._lovelace);
      if (this._legacy) (this._ov.draft.card.floors || []).forEach((f, fi) => (f.rooms || []).forEach((r, ri) => {
        const id = this.config.floors[fi] && this.config.floors[fi].rooms[ri] && this.config.floors[fi].rooms[ri].id;
        if (id) r.id = id;
      }));
      // Sensoren aus dem Grundriss als Startwert in den Steckbrief
      (this._ov.draft.card.floors || []).forEach((f) => (f.rooms || []).forEach((r) => {
        const p = r.id && this._ov.draft.rooms[r.id];
        if (!p) return;
        if (!p.temp_entity) p.temp_entity = r.temp_entity || null;
        if (!p.hum_entity) p.hum_entity = r.hum_entity || null;
        if (!Array.isArray(p.contacts)) p.contacts = (r.contacts || []).slice();
      }));
      this._ov.dirty = false;
      this._ov.disc = new RcDiscovery(this._hass);
    }
    this._renderOverlay();
  }

  closeOverlay(force) {
    if (!this._ov) return;
    if (!force && this._ov.kind === 'settings' && this._ov.dirty &&
      !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
    this._ov.el.remove();
    this._ov = null;
  }

  _renderOverlay() {
    const ov = this._ov;
    if (!ov) return;
    const tabs = ov.kind === 'settings'
      ? [['plant', 'Anlage'], ['rooms', 'Räume'], ['doors', 'Türen'], ['plan', 'Grundriss'], ['discover', 'Erkennung']]
      : [['overview', 'Übersicht'], ['curve', 'Heizkurve'], ['rooms', 'Räume'], ['periods', 'Kurvenvergleich'], ['load', 'Heizlast'], ['vent', 'Lüften']];
    const body = ov.el.querySelector('.rc-body');
    const scroll = body ? body.scrollTop : 0;
    const keepPlan = ov.kind === 'settings' && ov.tab === 'plan' && ov.planEditor && body && body.contains(ov.planEditor);
    if (keepPlan) {
      ov.el.querySelector('.rc-foot').innerHTML = this._footHtml();
      this._bindFoot();
      return;
    }
    ov.el.innerHTML = '<div class="rc-win" role="dialog" aria-modal="true">' +
      '<div class="rc-head"><h2>' + (ov.kind === 'settings' ? 'Einstellungen Room Climate &amp; Heating Curve' : 'Analyse der Heizkurve') + '</h2>' +
      '<button type="button" class="rc-b sec" id="rc-close" title="Schließen">&#10005;</button></div>' +
      '<div class="rc-tabs">' + tabs.map((t) => '<button type="button" class="rc-tab' + (t[0] === ov.tab ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<div class="rc-body"></div><div class="rc-foot">' + this._footHtml() + '</div></div>';
    ov.el.querySelector('#rc-close').addEventListener('click', () => this.closeOverlay());
    ov.el.querySelectorAll('.rc-tab').forEach((b) => b.addEventListener('click', () => {
      ov.tab = b.dataset.tab;
      this._renderOverlay();
    }));
    const nb = ov.el.querySelector('.rc-body');
    if (ov.kind === 'settings') this._renderSettings(nb);
    else this._renderAnalysis(nb);
    nb.scrollTop = scroll;
    this._bindFoot();
  }

  _footHtml() {
    const ov = this._ov;
    if (ov.kind !== 'settings') {
      const a = this._rc.analysis;
      return '<span class="rc-msg">' + (a && a.updated ? 'Stand ' + esc(new Date(a.updated).toLocaleString('de-DE')) : '') +
        '. Die Empfehlung wird nicht automatisch in die Wärmepumpe geschrieben.</span>' +
        (this.isAdmin() ? '<button type="button" class="rc-b sec" id="rc-refresh">Neu berechnen</button>' : '');
    }
    return '<span class="rc-msg">' + esc(ov.msg || (ov.dirty ? 'Ungespeicherte Änderungen' : 'Alles gespeichert')) + '</span>' +
      '<button type="button" class="rc-b sec" id="rc-cancel">Schließen</button>' +
      '<button type="button" class="rc-b" id="rc-save"' + (ov.dirty ? '' : ' disabled') + '>Speichern</button>';
  }

  _bindFoot() {
    const ov = this._ov;
    const q = (id) => ov.el.querySelector('#' + id);
    if (q('rc-refresh')) q('rc-refresh').addEventListener('click', async (e) => {
      e.target.disabled = true;
      e.target.textContent = 'Rechnet …';
      try { await this._hass.callWS({ type: RC_DOMAIN + '/refresh' }); } catch (err) { /* Fehler zeigt der Status */ }
      await this._loadAnalysis();
    });
    if (q('rc-cancel')) q('rc-cancel').addEventListener('click', () => this.closeOverlay());
    if (q('rc-save')) q('rc-save').addEventListener('click', () => this._save());
  }

  async _save() {
    const ov = this._ov;
    ov.msg = 'Speichert …';
    this._renderOverlay();
    try {
      const out = rcClone(ov.draft);
      (out.card.floors || []).forEach((f) => (f.rooms || []).forEach((cr) => {
        const p = cr.id && out.rooms[cr.id];
        if (!p) return;
        if (p.temp_entity === (cr.temp_entity || null)) p.temp_entity = null;
        if (p.hum_entity === (cr.hum_entity || null)) p.hum_entity = null;
        if (Array.isArray(p.contacts) && stableStringify(p.contacts) === stableStringify(cr.contacts || [])) p.contacts = null;
      }));
      const r = await this._hass.callWS({ type: RC_DOMAIN + '/model/save', model: out });
      this._rc.model = r.model;
      ov.draft = rcClone(r.model);
      if (this._legacy) ov.draft.card = rcClone(r.model.card);
      (ov.draft.card.floors || []).forEach((f) => (f.rooms || []).forEach((cr) => {
        const p = cr.id && ov.draft.rooms[cr.id];
        if (!p) return;
        if (!p.temp_entity) p.temp_entity = cr.temp_entity || null;
        if (!p.hum_entity) p.hum_entity = cr.hum_entity || null;
        if (!Array.isArray(p.contacts)) p.contacts = (cr.contacts || []).slice();
      }));
      ov.dirty = false;
      ov.msg = 'Gespeichert. Die Analyse wird neu berechnet.';
      this._applyCardConfig();
      if (ov.planEditor) ov.planEditor.setConfig(Object.assign(rcClone(ov.draft.card), { type: 'custom:' + CARD_TAG }));
    } catch (e) {
      ov.msg = 'Speichern fehlgeschlagen: ' + ((e && e.message) || e);
    }
    this._renderOverlay();
  }

  _change(path, value, rerender) {
    const ov = this._ov;
    rcSet(ov.draft, path, value);
    ov.dirty = true;
    ov.msg = '';
    if (rerender) this._renderOverlay();
    else {
      ov.el.querySelector('.rc-foot').innerHTML = this._footHtml();
      this._bindFoot();
    }
  }

  /* ---------- Einstellungen: Bausteine ---------- */

  _dl(kind) {
    const id = 'rc-dl-' + kind;
    if (this._ov.el.querySelector('#' + id)) return id;
    const L = this._ov.lists || (this._ov.lists = this._ov.disc.lists());
    const dl = document.createElement('datalist');
    dl.id = id;
    (L[kind] || []).forEach((e) => {
      const o = document.createElement('option');
      o.value = e;
      o.label = this._ov.disc.name(e);
      dl.appendChild(o);
    });
    this._ov.el.appendChild(dl);
    return id;
  }

  _field(label, path, kind, opts) {
    opts = opts || {};
    const v = rcGet(this._ov.draft, path);
    const attrs = ' data-path="' + esc(path) + '" data-kind="' + kind + '"' + (opts.rerender ? ' data-rerender="1"' : '');
    let input;
    if (kind === 'bool') {
      return '<label class="rc-chk"><input type="checkbox"' + attrs + (v ? ' checked' : '') + '> <span>' + esc(label) + '</span></label>' +
        (opts.hint ? '<div class="rc-hint">' + opts.hint + '</div>' : '');
    }
    if (kind === 'select') {
      input = '<select' + attrs + '>' + (opts.empty ? '<option value="">' + esc(opts.empty) + '</option>' : '') +
        opts.options.map((o) => '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    } else if (kind === 'num') {
      input = '<input type="number" step="' + (opts.step || 'any') + '"' + attrs + ' value="' + (v === null || v === undefined ? '' : esc(v)) + '" placeholder="' + esc(opts.placeholder || '') + '">';
    } else if (kind === 'time') {
      input = '<input type="time"' + attrs + ' value="' + esc(v || '') + '">';
    } else if (kind === 'ent' && opts.list) {
      const disc = this._ov.disc;
      const L = this._ov.lists || (this._ov.lists = disc.lists());
      const room = opts.room;
      let ids = (L[opts.list] || []).slice();
      if (v && ids.indexOf(v) < 0) ids.unshift(v);
      const score = (id) => (room ? disc.matches(room, id) : 0);
      ids.sort((a, b) => (score(b) - score(a)) || disc.name(a).localeCompare(disc.name(b)));
      const top = ids.filter((id) => score(id) > 0);
      const rest = ids.filter((id) => score(id) <= 0);
      const opt = (id) => '<option value="' + esc(id) + '"' + (id === v ? ' selected' : '') + '>' + esc(disc.label(id)) + '</option>';
      input = '<select' + attrs + '><option value="">– keine –</option>' +
        (top.length ? '<optgroup label="Passend zum Raum">' + top.map(opt).join('') + '</optgroup><optgroup label="Alle">' : '') +
        rest.map(opt).join('') + (top.length ? '</optgroup>' : '') + '</select>';
      if (!ids.length) opts.hint = (opts.hint ? opts.hint + ' ' : '') + '<span class="rc-warn">Keine passende Entität gefunden.</span>';
      else if (v && this._hass.states[v] === undefined) opts.hint = (opts.hint ? opts.hint + ' ' : '') + '<span class="rc-warn">Entität nicht gefunden.</span>';
    } else {
      const list = opts.list ? ' list="' + this._dl(opts.list) + '"' : '';
      input = '<input type="text"' + attrs + list + ' value="' + esc(v || '') + '" placeholder="' + esc(opts.placeholder || '') + '">';
      if (kind === 'ent' && v && this._hass.states[v] === undefined) opts.hint = (opts.hint ? opts.hint + ' ' : '') + '<span class="rc-warn">Entität nicht gefunden.</span>';
      else if (kind === 'ent' && v) opts.hint = (opts.hint ? opts.hint + ' ' : '') + esc(this._ov.disc.name(v)) + (this._hass.states[v] ? ': ' + esc(this._hass.states[v].state) + ' ' + esc(this._ov.disc.attr(v, 'unit_of_measurement') || '') : '');
    }
    return '<label class="rc-f"><span>' + esc(label) + '</span>' + input + (opts.hint ? '<div class="rc-hint">' + opts.hint + '</div>' : '') + '</label>';
  }

  _chips(label, path, kind) {
    const v = rcGet(this._ov.draft, path) || [];
    return '<div class="rc-f"><span>' + esc(label) + '</span><div class="rc-chips">' +
      v.map((e, i) => '<span class="rc-chip">' + esc(this._ov.disc.name(e)) + ' <button type="button" data-chipdel="' + esc(path) + '" data-i="' + i + '" title="Entfernen">&#10005;</button></span>').join('') +
      '</div><input type="text" list="' + this._dl(kind) + '" data-chipadd="' + esc(path) + '" placeholder="Entität hinzufügen"></div>';
  }

  _bindFields(root) {
    root.querySelectorAll('[data-path]').forEach((el) => {
      el.addEventListener('change', () => {
        const k = el.dataset.kind;
        let v;
        if (k === 'bool') v = el.checked;
        else if (k === 'num') v = el.value === '' ? null : Number(el.value.replace(',', '.'));
        else v = el.value.trim() || null;
        if (k === 'select' && v === null) v = '';
        this._change(el.dataset.path, v, !!el.dataset.rerender || k === 'bool' || k === 'select' || k === 'ent');
      });
    });
    root.querySelectorAll('[data-chipadd]').forEach((el) => {
      el.addEventListener('change', () => {
        const v = el.value.trim();
        if (!v) return;
        const list = (rcGet(this._ov.draft, el.dataset.chipadd) || []).slice();
        if (list.indexOf(v) < 0) list.push(v);
        this._change(el.dataset.chipadd, list, true);
      });
    });
    root.querySelectorAll('[data-chipdel]').forEach((el) => {
      el.addEventListener('click', () => {
        const list = (rcGet(this._ov.draft, el.dataset.chipdel) || []).slice();
        list.splice(parseInt(el.dataset.i, 10), 1);
        this._change(el.dataset.chipdel, list, true);
      });
    });
  }

  _rooms() {
    const out = [];
    (this._ov.draft.card.floors || []).forEach((f, fi) => (f.rooms || []).forEach((r, ri) => out.push({ fi: fi, ri: ri, floor: f, room: r })));
    return out;
  }

  _roomName(id) {
    const r = this._rooms().find((x) => x.room.id === id);
    return r ? (r.room.name || 'Raum ' + (r.ri + 1)) : id;
  }

  _renderSettings(body) {
    const t = this._ov.tab;
    if (t === 'plan') return this._renderPlan(body);
    let html = '';
    if (t === 'plant') html = this._plantHtml();
    else if (t === 'rooms') html = this._roomsHtml();
    else if (t === 'doors') html = this._doorsHtml();
    else if (t === 'discover') html = this._discoverHtml();
    body.innerHTML = html;
    this._bindFields(body);
    if (t === 'discover') this._bindDiscover(body);
    if (t === 'doors') this._bindDoors(body);
  }

  /* ---------- Anlage ---------- */

  _plantHtml() {
    const d = this._ov.draft;
    const p = d.plant;
    const disc = this._ov.disc;
    const hm = disc.heishamon();
    const opts = hm.map((h) => [h.prefix, h.prefix + (h.lutarym ? ' (HeishaMon by Lutarym)' : '')]);
    if (p.heishamon && !opts.some((o) => o[0] === p.heishamon)) opts.push([p.heishamon, p.heishamon + ' (nicht gefunden)']);
    let curve = '';
    if (p.heishamon) {
      const v = (s) => {
        const st = this._hass.states['sensor.' + p.heishamon + '_' + s];
        return st ? st.state : '–';
      };
      curve = '<div class="rc-hint">Aktuelle Heizkurve Zone 1: ' + esc(v('top29')) + ' °C bei ' + esc(v('top31')) + ' °C außen, ' +
        esc(v('top30')) + ' °C bei ' + esc(v('top32')) + ' °C außen, Verschiebung ' + esc(v('top27')) + ' K, Heizgrenze ' + esc(v('top77')) +
        ' °C, Betriebsart ' + esc(v('top4')) + '.</div>';
    }
    const n = !Object.keys(d.rooms || {}).length ? '<div class="rc-banner">Noch keine Räume angelegt. Zeichne zuerst unter <b>Grundriss</b> das Haus oder übernimm den Grundriss deiner bisherigen Karte.</div>' : '';
    return n +
      '<div class="rc-card"><h3>Wärmepumpe (HeishaMon)</h3><div class="rc-grid">' +
      this._field('HeishaMon-Gerät', 'plant.heishamon', 'select', { options: opts, empty: hm.length ? '– wählen –' : 'kein HeishaMon gefunden', rerender: true }) +
      this._field('Nennleistung Wärmepumpe (kW)', 'plant.heat_pump_kw', 'num', { step: 0.1, placeholder: 'z. B. 9' }) +
      '</div>' + curve +
      '<div class="rc-hint">Gelesen wird nur Heizkreis 1 (Zone 1). Die Integration schreibt nichts in die Wärmepumpe.</div>' +
      '<details style="margin-top:8px"><summary class="rc-hint">Eigene Entitäten statt HeishaMon-Standard</summary><div class="rc-grid" style="margin-top:8px">' +
      [['flow', 'Vorlauf (TOP6)'], ['return', 'Rücklauf (TOP5)'], ['outdoor_wp', 'Außentemp. WP (TOP14)'], ['heat_power', 'Wärmeleistung (TOP15)'],
        ['elec_power', 'Stromaufnahme (TOP16)']].map((x) => this._field(x[1], 'plant.entities.' + x[0], 'ent', { list: x[0].indexOf('power') > 0 ? 'power' : 'temp', placeholder: 'Standard' })).join('') +
      '</div></details></div>' +

      '<div class="rc-card"><h3>Außentemperatur</h3><div class="rc-grid">' +
      this._field('Außenfühler am Gebäude (Haupt)', 'plant.outdoor_main', 'ent', { list: 'temp', hint: 'Möglichst schattig, Nordseite. Ohne Angabe wird TOP14 der WP verwendet.' }) +
      this._field('Zweiter Außenfühler (Vergleich)', 'plant.outdoor_compare', 'ent', { list: 'temp', hint: 'Optional. Hilft, Sonne auf dem Hauptfühler zu erkennen.' }) +
      this._field('PV-Leistung', 'plant.pv_entity', 'ent', { list: 'power', hint: 'Optional. Zeigt Sonnenstunden an.' }) +
      this._field('PV-Spitzenleistung (W)', 'plant.pv_peak_w', 'num', { step: 100, placeholder: 'z. B. 9800' }) +
      '</div></div>' +

      '<div class="rc-card"><h3>Pufferspeicher</h3>' +
      this._field('Pufferspeicher vorhanden', 'plant.buffer.present', 'bool') +
      (p.buffer.present ? '<div class="rc-grid" style="margin-top:8px">' +
        this._field('Puffer steht innerhalb der beheizten Hülle', 'plant.buffer.inside', 'bool', { hint: 'Verluste wärmen dann das Haus mit.' }) +
        this._field('Mischer nach dem Puffer', 'plant.buffer.mixer', 'bool') +
        this._field('Vorlauffühler nach dem Puffer (Heizkreis)', 'plant.buffer.flow_entity', 'ent', { list: 'temp', hint: 'Wenn vorhanden, rechnet die Analyse mit diesem Vorlauf.' }) +
        '</div><div class="rc-hint">Mit Puffer wartet die Analyse nach einer Kurvenänderung 12 Stunden länger.</div>' : '') +
      '</div>' +

      '<div class="rc-card"><h3>Zusätzliche Wärmequellen</h3>' +
      this._field('Es gibt zusätzliche Wärmequellen (Kamin, Infrarot, Klimagerät, Heizlüfter)', 'plant.extra_heat', 'bool',
        { hint: 'Wenn ja, fragt jeder Raum unter Räume nach der Quelle. Stunden mit Zusatzheizung zählen nicht.' }) +
      '</div>' +

      '<div class="rc-card"><h3>Heizlast</h3><div class="rc-grid">' +
      this._field('Norm-Außentemperatur (°C)', 'plant.design_outdoor', 'num', { step: 1 }) +
      this._field('Innentemperatur für die Heizlast (°C)', 'plant.design_indoor', 'num', { step: 0.5 }) +
      this._field('Heizlast vom Energieberater (kW)', 'plant.consultant.kw', 'num', { step: 0.1, placeholder: 'falls bekannt' }) +
      this._field('… gerechnet bei Außentemperatur (°C)', 'plant.consultant.outdoor', 'num', { step: 1, placeholder: 'wie Norm' }) +
      this._field('… und Innentemperatur (°C)', 'plant.consultant.indoor', 'num', { step: 0.5, placeholder: '20' }) +
      '</div><div class="rc-hint">Die Analyse vergleicht die gemessene mit der berechneten Heizlast. Bis 15 % Abweichung gilt als passend.</div></div>' +

      '<div class="rc-card"><h3>Bewertung</h3><div class="rc-grid">' +
      this._field('Komfort-Toleranz (K)', 'plant.comfort_tolerance', 'num', { step: 0.1, hint: 'Raum gilt als warm genug bis so weit unter Soll.' }) +
      this._field('Größter Schritt je Änderung (K)', 'plant.max_step', 'num', { step: 0.5 }) +
      '</div></div>';
  }

  /* ---------- Räume ---------- */

  _roomsHtml() {
    const d = this._ov.draft;
    const rooms = this._rooms();
    if (!rooms.length) return '<div class="rc-banner">Noch keine Räume. Lege sie unter <b>Grundriss</b> an.</div>';
    const unsaved = rooms.filter((x) => !x.room.id || !d.rooms[x.room.id]);
    let html = unsaved.length ? '<div class="rc-banner">' + unsaved.length + ' neue Räume bekommen ihren Steckbrief nach dem Speichern.</div>' : '';
    html += '<div class="rc-hint" style="margin-bottom:10px">Pro Raum: wie er beheizt und geregelt wird. Räume mit „In Berechnung“ bestimmen die Heizkurve.</div>';
    let lastFloor = -1;
    rooms.forEach((x) => {
      if (x.fi !== lastFloor) {
        html += '<h4>' + esc(x.floor.name || 'Etage') + '</h4>';
        lastFloor = x.fi;
      }
      const id = x.room.id;
      const p = id && d.rooms[id];
      const base = 'card.floors.' + x.fi + '.rooms.' + x.ri;
      const open = this._ov.openRoom === (id || base);
      const sum = '<summary>' + esc(x.room.name || 'Raum') + ' <span class="rc-pill' + (p && p.in_calculation ? ' on' : '') + '">' +
        (p ? (p.in_calculation ? 'in Berechnung' : 'nicht in Berechnung') : 'neu') + '</span>' +
        (p ? '<span class="rc-pill">' + esc((RC_SURFACES.find((s) => s[0] === p.surface) || ['', ''])[1]) + '</span>' : '') + '</summary>';
      if (!p) {
        html += '<details class="rc-card">' + sum + '<div class="rc-grid" style="margin-top:8px">' +
          this._field('Temperatursensor', base + '.temp_entity', 'ent', { room: x.room, list: 'temp' }) +
          this._field('Feuchtesensor', base + '.hum_entity', 'ent', { room: x.room, list: 'hum' }) + '</div></details>';
        return;
      }
      const r = 'rooms.' + id;
      let inner = '<div class="rc-grid" style="margin-top:8px">' +
        this._field('Raumart', r + '.use', 'select', { options: RC_USES }) +
        this._field('Gruppe', r + '.group', 'text', { placeholder: 'z. B. Schlafbereich' }) +
        this._field('Heizfläche', r + '.surface', 'select', { options: RC_SURFACES }) +
        this._field('Regelung', r + '.control', 'select', { options: RC_CONTROLS }) +
        this._field('Solltemperatur (°C)', r + '.target', 'num', { step: 0.5 }) +
        this._field('Temperatursensor', r + '.temp_entity', 'ent', { room: x.room, list: 'temp' }) +
        this._field('Feuchtesensor', r + '.hum_entity', 'ent', { room: x.room, list: 'hum', hint: 'Mit Feuchte wird Lüften sicherer erkannt.' }) +
        '</div><div style="margin-top:8px">' + this._field('In Berechnung', r + '.in_calculation', 'bool',
          { hint: 'Nur beheizte Räume mit Temperatursensor zählen. Auch als Schalter in Home Assistant.' }) + '</div>';
      if (p.control === 'thermostat') {
        inner += '<h4>Thermostat</h4><div class="rc-grid">' +
          this._field('Thermostat (climate)', r + '.thermostat', 'ent', { room: x.room, list: 'climate', hint: 'Das Soll wird dann vom Thermostat gelesen.' }) +
          this._field('Ventilstellung', r + '.valve', 'ent', { room: x.room, list: 'valve', hint: 'Shelly TRV: wird zum Thermostat automatisch gesucht.' }) + '</div>';
        if (p.thermostat && !p.valve) {
          const v = this._ov.disc.valveFor(p.thermostat);
          if (v) inner += '<div class="rc-hint">Gefunden: ' + esc(this._ov.disc.name(v)) + ' <button type="button" class="rc-b small" data-setv="' + esc(r + '.valve') + '" data-v="' + esc(v) + '">übernehmen</button></div>';
        }
      }
      if (p.surface === 'floor_rtl') {
        inner += '<h4>RTL-Ventil</h4><div class="rc-grid">' + this._field('Eingestellte Stufe am RTL', r + '.rtl_setting', 'text', { placeholder: 'z. B. 3', hint: 'Nur von Hand verstellbar. Bitte nach jeder Änderung hier eintragen.' }) + '</div>';
      }
      if (p.surface === 'radiator_fan') {
        inner += '<h4>Lüfter</h4><div class="rc-grid">' + this._field('Lüfter-Entität', r + '.fan', 'ent', { room: x.room, list: 'fan' }) + '</div>';
      }
      inner += '<h4>Fenster</h4>' + this._chips('Fensterkontakte', r + '.contacts', 'contact') +
        '<div class="rc-hint">Türkontakte zu Nachbarräumen trägst du unter Türen ein.</div>';
      inner += '<h4>Nachtabsenkung</h4>' + this._field('Raum wird nachts abgesenkt', r + '.setback.enabled', 'bool',
        { hint: 'Bei einer Wärmepumpe wird meist empfohlen, nicht abzusenken: das Wiederaufheizen braucht höhere Vorlauftemperaturen. Abgesenkte Stunden und die Aufheizzeit danach zählen nicht.' });
      if (p.setback.enabled) {
        inner += '<div class="rc-grid" style="margin-top:6px">' + this._field('Beginn', r + '.setback.start', 'time') + this._field('Ende', r + '.setback.end', 'time') +
          this._field('Absenktemperatur (°C)', r + '.setback.target', 'num', { step: 0.5 }) + '</div>';
      }
      if (d.plant.extra_heat) {
        inner += '<h4>Zusatzheizung</h4><div class="rc-grid">' + this._field('Zusatzheizung im Raum (Schalter, Leistung oder Kontakt)', r + '.extra_heat', 'ent', { room: x.room, list: 'active' }) + '</div>';
      }
      inner += '<h4>Für die Heizlast (optional)</h4><div class="rc-grid">' +
        this._field('Sonnenseite (Fenster nach Ost, Süd oder West)', r + '.sun_exposed', 'bool') +
        this._field('Länge der Außenwände (m)', r + '.exterior_wall_m', 'num', { step: 0.1 }) +
        this._field('Raumheizlast laut Energieberater (W)', r + '.consultant_w', 'num', { step: 10 }) +
        this._field('Lüften-Erkennung: Empfindlichkeit', r + '.vent_sensitivity', 'num', { step: 0.1, hint: '1 = normal. Höher heißt seltener erkannt. Steigt automatisch, wenn du „war kein Lüften“ meldest.' }) +
        '</div>';
      html += '<details class="rc-card" data-room="' + esc(id) + '"' + (open ? ' open' : '') + '>' + sum + inner + '</details>';
    });
    // Offenen Raum merken, damit er nach dem Neuzeichnen offen bleibt
    setTimeout(() => {
      if (!this._ov) return;
      this._ov.el.querySelectorAll('details[data-room]').forEach((det) => det.addEventListener('toggle', () => {
        if (det.open) this._ov.openRoom = det.dataset.room;
      }));
      this._ov.el.querySelectorAll('[data-setv]').forEach((b) => b.addEventListener('click', () => this._change(b.dataset.setv, b.dataset.v, true)));
    });
    return html;
  }

  /* ---------- Türen ---------- */

  _doorsHtml() {
    const d = this._ov.draft;
    const adj = rcAdjacent(d.card);
    const known = new Map((d.doors || []).map((x) => [x.rooms.slice().sort().join('|'), x]));
    adj.forEach((p) => { if (!known.has(p.join('|'))) known.set(p.join('|'), { rooms: p, mode: null, contact: null, auto: true }); });
    const all = [...known.values()];
    const ids = this._rooms().filter((x) => x.room.id).map((x) => [x.room.id, x.room.name || x.room.id]);
    let html = '<div class="rc-hint" style="margin-bottom:10px">Offene Türen verbinden Räume zu einer Zone: die Wärme verteilt sich, die Analyse rechnet die Räume dann gemeinsam. ' +
      'Nebeneinanderliegende Räume werden aus dem Grundriss vorgeschlagen. Treppenhäuser und Durchgänge zwischen Etagen kannst du unten ergänzen.</div>';
    if (!all.length) html += '<div class="rc-banner">Keine benachbarten Räume gefunden.</div>';
    html += '<table class="rc-t"><tr><th>Räume</th><th>Tür ist</th><th>Türkontakt</th><th></th></tr>';
    all.forEach((door, i) => {
      const key = door.rooms.join('|');
      html += '<tr><td>' + esc(this._roomName(door.rooms[0])) + ' ↔ ' + esc(this._roomName(door.rooms[1])) + '</td>' +
        '<td><select data-door="' + esc(key) + '" data-f="mode"><option value="">– keine Tür / unbekannt –</option>' +
        RC_DOOR_MODES.map((m) => '<option value="' + m[0] + '"' + (door.mode === m[0] ? ' selected' : '') + '>' + m[1] + '</option>').join('') + '</select></td>' +
        '<td>' + (door.mode === 'contact' ? '<input type="text" list="' + this._dl('contact') + '" data-door="' + esc(key) + '" data-f="contact" value="' + esc(door.contact || '') + '">' : '') + '</td>' +
        '<td>' + (door.auto ? '' : '<button type="button" class="rc-b small sec" data-doordel="' + esc(key) + '">entfernen</button>') + '</td></tr>';
    });
    html += '</table><h4>Verbindung ergänzen</h4><div class="rc-grid">' +
      '<label class="rc-f"><span>Raum A</span><select id="rc-da">' + ids.map((x) => '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>').join('') + '</select></label>' +
      '<label class="rc-f"><span>Raum B</span><select id="rc-db">' + ids.map((x) => '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>').join('') + '</select></label>' +
      '<div class="rc-f"><span>&nbsp;</span><button type="button" class="rc-b sec" id="rc-dadd">Hinzufügen</button></div></div>' +
      '<div class="rc-hint" style="margin-top:8px">Türkontakt: Die Räume gelten als verbunden, wenn die Tür in den letzten Tagen überwiegend offen war.</div>';
    return html;
  }

  _bindDoors(body) {
    const d = this._ov.draft;
    const find = (key) => (d.doors || []).find((x) => x.rooms.slice().sort().join('|') === key);
    const upsert = (key, field, value) => {
      d.doors = d.doors || [];
      let door = find(key);
      if (!door) { door = { rooms: key.split('|'), mode: 'closed', contact: null }; d.doors.push(door); }
      door[field] = value;
      if (field === 'mode' && !value) d.doors = d.doors.filter((x) => x !== door);
      this._ov.dirty = true;
      this._renderOverlay();
    };
    body.querySelectorAll('[data-door]').forEach((el) => el.addEventListener('change', () => upsert(el.dataset.door, el.dataset.f, el.value.trim() || null)));
    body.querySelectorAll('[data-doordel]').forEach((el) => el.addEventListener('click', () => {
      d.doors = (d.doors || []).filter((x) => x.rooms.slice().sort().join('|') !== el.dataset.doordel);
      this._ov.dirty = true;
      this._renderOverlay();
    }));
    const add = body.querySelector('#rc-dadd');
    if (add) add.addEventListener('click', () => {
      const a = body.querySelector('#rc-da').value, b = body.querySelector('#rc-db').value;
      if (!a || !b || a === b) return;
      const key = [a, b].sort().join('|');
      if (!find(key)) upsert(key, 'mode', 'open');
    });
  }

  /* ---------- Grundriss: bestehender Editor der Karte ---------- */

  _renderPlan(body) {
    const ov = this._ov;
    if (this._legacy) {
      body.innerHTML = '<div class="rc-banner"><b>Grundriss im Dashboard-Editor</b><div style="margin-top:6px">Haus, Etagen und Räume bearbeitest du wie gewohnt: ' +
        'Dashboard bearbeiten, diese Karte bearbeiten. Der Grundriss wird danach automatisch in die Integration übernommen.</div></div>';
      return;
    }
    body.innerHTML = '<div class="rc-hint" style="margin-bottom:10px">Haus, Etagen und Räume wie gewohnt bearbeiten. Gespeichert wird in der Integration, ' +
      'nicht in der Kartenkonfiguration.' + '' + '</div>';
    if (!ov.planEditor) {
      const ed = document.createElement(EDITOR_TAG);
      ed.addEventListener('config-changed', (e) => {
        e.stopPropagation();
        const cfg = rcClone(e.detail.config);
        delete cfg.type;
        ov.draft.card = cfg;
        ov.dirty = true;
        ov.msg = '';
        ov.el.querySelector('.rc-foot').innerHTML = this._footHtml();
        this._bindFoot();
      });
      ov.planEditor = ed;
      ed.setConfig(Object.assign(rcClone(ov.draft.card), { type: 'custom:' + CARD_TAG }));
      ed.hass = this._hass;
    }
    body.appendChild(ov.planEditor);
  }

  /* ---------- Erkennung ---------- */

  _discoverHtml() {
    const ov = this._ov;
    if (!ov.sugs) ov.sugs = ov.disc.suggest(ov.draft);
    const hm = ov.disc.heishamon();
    let html = '<div class="rc-hint" style="margin-bottom:10px">Die Karte sucht passende Entitäten in deinem Home Assistant: nach Bereich, Name und Geräteklasse. ' +
      'Nur leere Felder werden vorgeschlagen. Häkchen setzen und übernehmen, danach speichern.</div>' +
      '<div class="rc-card"><h3>Gefunden</h3><div class="rc-hint">' + (hm.length ? 'HeishaMon: ' + hm.map((h) => esc(h.prefix)).join(', ') : 'Kein HeishaMon gefunden.') +
      '<br>' + esc(ov.disc.lists().temp.length) + ' Temperatur-, ' + esc(ov.disc.lists().hum.length) + ' Feuchte-, ' + esc(ov.disc.lists().contact.length) +
      ' Kontakt- und ' + esc(ov.disc.lists().climate.length) + ' Thermostat-Entitäten.</div></div>';
    if (!ov.sugs.length) html += '<div class="rc-banner">Keine neuen Vorschläge. Alles Erkennbare ist bereits eingetragen.</div>';
    else {
      html += '<div class="rc-card"><h3>Vorschläge</h3>' + ov.sugs.map((s, i) =>
        '<label class="rc-sug"><input type="checkbox" data-sug="' + i + '"' + (s.on ? ' checked' : '') + '><span>' + esc(s.text) + '</span></label>').join('') +
        '<div style="margin-top:10px;display:flex;gap:8px"><button type="button" class="rc-b" id="rc-apply">Ausgewählte übernehmen</button>' +
        '<button type="button" class="rc-b sec" id="rc-again">Neu suchen</button></div></div>';
    }
    return html;
  }

  _bindDiscover(body) {
    const ov = this._ov;
    body.querySelectorAll('[data-sug]').forEach((el) => el.addEventListener('change', () => { ov.sugs[parseInt(el.dataset.sug, 10)].on = el.checked; }));
    const ap = body.querySelector('#rc-apply');
    if (ap) ap.addEventListener('click', () => {
      ov.sugs.filter((s) => s.on).forEach((s) => rcSet(ov.draft, s.path, s.value));
      ov.dirty = true;
      ov.sugs = null;
      ov.msg = 'Vorschläge übernommen. Bitte speichern.';
      if (ov.planEditor) ov.planEditor.setConfig(Object.assign(rcClone(ov.draft.card), { type: 'custom:' + CARD_TAG }));
      this._renderOverlay();
    });
    const ag = body.querySelector('#rc-again');
    if (ag) ag.addEventListener('click', () => { ov.sugs = null; this._renderOverlay(); });
  }

  /* ---------- Analyse ---------- */

  _renderAnalysis(body) {
    const a = this._rc.analysis;
    if (!a) {
      body.innerHTML = '<div class="rc-banner">Noch keine Auswertung vorhanden.</div>';
      return;
    }
    const t = this._ov.tab;
    let html = '';
    if (t === 'overview') html = this._aOverview(a);
    else if (t === 'curve') html = this._aCurve(a);
    else if (t === 'rooms') html = this._aRooms(a);
    else if (t === 'periods') html = this._aPeriods(a);
    else if (t === 'load') html = this._aLoad(a);
    else if (t === 'vent') html = this._aVent(a);
    body.innerHTML = html;
    body.querySelectorAll('[data-vrej]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      b.textContent = 'gemeldet';
      try {
        await this._hass.callWS({ type: RC_DOMAIN + '/ventilation/reject', room_id: b.dataset.vrej, start: Number(b.dataset.start) });
      } catch (e) { b.textContent = 'Fehler'; }
    }));
  }

  _kpi(title, value, sub) {
    return '<div class="rc-kpi"><div class="t">' + esc(title) + '</div><div class="v">' + value + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';
  }

  _hintText(h, a) {
    const name = (id) => (a.rooms && a.rooms[id] ? a.rooms[id].name : id);
    if (h.kind === 'bottleneck') return esc(name(h.room)) + ' bestimmt die Heizkurve allein. Ohne diesen Engpass könnte der Vorlauf bei ' + rcNum(h.outdoor, 0) + ' °C um etwa ' + rcNum(h.saving_k, 1) + ' K niedriger sein (größere Heizfläche, Lüfter oder hydraulischer Abgleich).';
    if (h.kind === 'hydraulic_balance') return 'Hydraulischer Abgleich prüfen: Ventile in ' + h.open_rooms.map(name).map(esc).join(', ') + ' sind fast immer ganz offen, in ' + h.throttled_rooms.map(name).map(esc).join(', ') + ' stark gedrosselt.';
    if (h.kind === 'wp_sensor_offset') return 'Der Außenfühler der Wärmepumpe (TOP14) weicht im Mittel um ' + rcNum(h.offset_k, 1) + ' K vom Gebäudefühler ab. Die Kurve der WP richtet sich nach TOP14.';
    if (h.kind === 'frequent_airing') return 'In ' + esc(name(h.room)) + ' wird oft gelüftet. Mehr als die Hälfte der Stunden zählt nicht. Prüfe unter Lüften, ob die Erkennung stimmt.';
    return esc(JSON.stringify(h));
  }

  _aOverview(a) {
    const c = a.curve || {};
    const st = RC_STATUS[a.status] || a.status;
    let text = '';
    if (a.status === 'ready') text = 'Die Heizkurve kann ' + (a.direction === 'lower' ? 'gesenkt' : 'angehoben') + ' werden. Empfohlen ist, in Schritten von höchstens 2 K zu ändern und dann zu beobachten.';
    else if (a.status === 'test_running') text = 'Seit der letzten Kurvenänderung am ' + esc(rcDate(c.last_change)) + ' läuft die Beobachtung. Die Räume brauchen Zeit, sich einzuschwingen.';
    else if (a.status === 'ok') text = 'Die aktuelle Kurve passt: alle Räume in Berechnung erreichen ihr Soll, ohne dass der Vorlauf höher als nötig ist.';
    else if (a.status === 'setup') text = 'Bitte in den Einstellungen Haus, Räume und Wärmepumpe einrichten.';
    else text = 'Die Analyse sammelt noch Daten.';
    const miss = (a.missing || []).map((m) => '<li>' + esc(RC_MISSING[m] || m) + '</li>').join('');
    const crit = a.critical_room && a.rooms && a.rooms[a.critical_room] ? a.rooms[a.critical_room].name : '–';
    const cur = a.current_period || {};
    const hl = a.heat_load || {};
    let html = '<div class="rc-banner"><b>' + esc(st) + '</b><div style="margin-top:6px">' + text + '</div>' + (miss ? '<ul>' + miss + '</ul>' : '') + '</div>';
    html += '<div class="rc-kpis">' +
      this._kpi('Aktuelle Kurve', c.current ? rcNum(c.current.flow_cold + (c.current.shift || 0), 1) + ' / ' + rcNum(c.current.flow_warm + (c.current.shift || 0), 1) + ' °C' : '–', 'Vorlauf bei kalt / warm (TOP29/TOP30 inkl. Verschiebung)') +
      this._kpi('Empfehlung', c.recommended ? rcNum(c.recommended.flow_cold, 1) + ' / ' + rcNum(c.recommended.flow_warm, 1) + ' °C' : '–', c.recommended ? 'bei ' + rcNum(c.recommended.outdoor_cold, 0) + ' / ' + rcNum(c.recommended.outdoor_warm, 0) + ' °C außen' : '') +
      this._kpi('Nächster Schritt', c.next_step ? rcNum(c.next_step.flow_cold, 1) + ' / ' + rcNum(c.next_step.flow_warm, 1) + ' °C' : '–', 'höchstens 2 K je Änderung') +
      this._kpi('Kritischer Raum', esc(crit), 'bestimmt den nötigen Vorlauf') +
      this._kpi('Komfort', cur.comfort === null || cur.comfort === undefined ? '–' : rcNum(cur.comfort * 100, 0) + ' %', 'Stunden im Soll, aktuelle Kurve') +
      this._kpi('Sicherheit', esc({ none: 'keine', low: 'gering', medium: 'mittel', high: 'hoch' }[c.confidence] || '–'), 'Güte des Raummodells') +
      this._kpi('Heizlast', hl.heat_load_kw ? rcNum(hl.heat_load_kw, 1) + ' kW' : '–', 'bei ' + rcNum(hl.design_outdoor, 0) + ' °C außen') +
      this._kpi('Heizgrenze', c.heating_limit_suggestion ? rcNum(c.heating_limit_suggestion, 1) + ' °C' : '–', 'Vorschlag, aktuell ' + rcNum(c.heating_limit, 0) + ' °C (TOP77)') +
      '</div>';
    if ((a.hints || []).length) html += '<div class="rc-card" style="margin-top:12px"><h3>Hinweise</h3><ul>' + a.hints.map((h) => '<li>' + this._hintText(h, a) + '</li>').join('') + '</ul></div>';
    const data = a.data || {};
    html += '<div class="rc-hint" style="margin-top:12px">Datenbasis: ' + esc(data.hours || 0) + ' Stunden seit ' + esc(rcDay(data.first)) +
      '. Dämpfung der Außentemperatur: ' + rcNum(a.tau_hours, 0) + ' h. Spreizung: ' + rcNum(a.spread_k, 1) + ' K.' +
      (a.outdoor && a.outdoor.sun_hours ? ' Sonne auf dem Außenfühler in ' + a.outdoor.sun_hours + ' Stunden erkannt und ersetzt.' : '') + '</div>';
    return html;
  }

  _aCurve(a) {
    const c = a.curve || {};
    const xs = [];
    for (let t = -15; t <= 20; t += 1) xs.push(t);
    const lines = [], legend = [];
    if (c.current) { lines.push({ points: xs.map((t) => [t, rcCurveAt(c.current, t)]), color: '#90a4ae', width: 2.5 }); legend.push(['aktuelle Kurve', '#90a4ae']); }
    if (c.recommended) { lines.push({ points: xs.map((t) => [t, rcCurveAt(c.recommended, t)]), color: '#2ecc71', width: 2.5, dash: '6 4' }); legend.push(['Empfehlung', '#2ecc71']); }
    const same = c.next_step && c.recommended && c.next_step.flow_cold === c.recommended.flow_cold && c.next_step.flow_warm === c.recommended.flow_warm;
    if (c.next_step && !same) { lines.push({ points: xs.map((t) => [t, rcCurveAt(c.next_step, t)]), color: '#f1c40f', width: 2 }); legend.push(['nächster Schritt', '#f1c40f']); }
    const crit = a.critical_room;
    const pts = (c.requirement || []).map((q) => [q.outdoor, q.flow, q.room === crit ? '#e8582c' : '#4fc3f7', q.extrapolated ? 2 : 3.5,
      (a.rooms[q.room] ? a.rooms[q.room].name : q.room) + ': ' + rcNum(q.flow, 1) + ' °C bei ' + q.outdoor + ' °C' + (q.extrapolated ? ' (hochgerechnet)' : '')]);
    legend.push(['Bedarf (Raummodell), rot = kritischer Raum', '#e8582c']);
    const days = (a.measured_days || []).filter((d) => d.room === crit).map((d) => [d.outdoor, d.flow, '#b39ddb', 2.5, 'Tag: Vorlauf ' + rcNum(d.flow, 1) + ' °C bei ' + rcNum(d.outdoor, 1) + ' °C, Raum ' + rcNum(d.temp, 1) + ' °C']);
    if (days.length) legend.push(['gemessene Tage', '#b39ddb']);
    const ys = [].concat(...lines.map((l) => l.points.map((p) => p[1]))).concat(pts.map((p) => p[1])).concat(days.map((p) => p[1])).filter((v) => v !== null && isFinite(v));
    const y0 = Math.floor(Math.min(20, ...ys) / 5) * 5, y1 = Math.ceil(Math.max(45, ...ys) / 5) * 5;
    let html = '<div class="rc-card"><h3>Heizkurve</h3>' + rcChart({ x: [-15, 20], y: [y0, y1], xLabel: 'Außentemperatur °C', yLabel: 'Vorlauf °C', lines: lines, points: days.concat(pts), legend: legend, xTicks: 7, title: 'Heizkurve' }) + '</div>';
    html += '<table class="rc-t"><tr><th></th><th>Kurve</th></tr>' +
      '<tr><td>Aktuell</td><td>' + rcCurveText(c.current) + '</td></tr>' +
      '<tr><td>Empfehlung</td><td>' + rcCurveText(c.recommended) + '</td></tr>' +
      '<tr><td>Nächster Schritt</td><td>' + rcCurveText(c.next_step) + '</td></tr>' +
      '<tr><td>Heizgrenze</td><td>aktuell ' + rcNum(c.heating_limit, 0) + ' °C, Vorschlag ' + rcNum(c.heating_limit_suggestion, 1) + ' °C</td></tr>' +
      '<tr><td>Letzte Änderung</td><td>' + esc(rcDate(c.last_change)) + '</td></tr></table>' +
      '<div class="rc-hint" style="margin-top:8px">So einstellen (HeishaMon): TOP29 = Vorlauf bei kalt, TOP30 = Vorlauf bei warm, TOP31/TOP32 = Außentemperaturen der Eckpunkte, ' +
      'Verschiebung TOP27 auf 0. Die Empfehlung enthält 0,5 K Reserve. Die Integration schreibt noch nichts in die Wärmepumpe.</div>';
    return html;
  }

  _aRooms(a) {
    const rows = Object.keys(a.rooms || {}).map((id) => [id, a.rooms[id]]);
    const qual = { none: 'keins', low: 'grob', medium: 'mittel', high: 'gut' };
    let html = '<table class="rc-t"><tr><th>Raum</th><th>Ist / Soll</th><th>Zustand</th><th>Komfort 7 T.</th><th>Vorlauf nötig bei −10 / 0 °C</th><th>Modell</th><th>Ventil</th></tr>';
    rows.forEach(([id, r]) => {
      const m = r.model || {};
      html += '<tr><td>' + esc(r.name) + (r.in_calculation ? '' : '<div class="rc-hint">nicht in Berechnung</div>') + (m.zone ? '<div class="rc-hint">Zone mit offenen Türen</div>' : '') + '</td>' +
        '<td>' + rcNum(r.temperature, 1) + ' / ' + rcNum(r.target, 1) + ' °C</td>' +
        '<td><span style="color:' + toCss(RC_STATE_COLOR[r.state] || NO_VALUE) + '">●</span> ' + esc(RC_STATE_LABEL[r.state] || '–') + '</td>' +
        '<td>' + (r.comfort_7d === null || r.comfort_7d === undefined ? '–' : rcNum(r.comfort_7d * 100, 0) + ' %') + '</td>' +
        '<td>' + rcNum(r.flow_needed && r.flow_needed['-10'], 1) + ' / ' + rcNum(r.flow_needed && r.flow_needed['0'], 1) + ' °C</td>' +
        '<td>' + esc(qual[m.quality] || '–') + (m.days_used ? '<div class="rc-hint">' + m.days_used + ' Tage, ' + rcNum(m.outdoor_min, 0) + ' bis ' + rcNum(m.outdoor_max, 0) + ' °C</div>' : '') + '</td>' +
        '<td>' + (r.valve_mean === null || r.valve_mean === undefined ? '–' : rcNum(r.valve_mean, 0) + ' %') + '</td></tr>';
      const ex = r.excluded_hours || {};
      const exs = Object.keys(ex).filter((k) => ex[k] > 0).sort((x, y) => ex[y] - ex[x]).map((k) => esc(RC_REASONS[k] || k) + ' ' + ex[k] + ' h').join(', ');
      if (exs) html += '<tr><td></td><td colspan="6" class="rc-hint">Gültig ' + (r.valid_hours || 0) + ' h. Nicht gezählt: ' + exs + '</td></tr>';
    });
    return html + '</table>';
  }

  _aPeriods(a) {
    const ps = (a.periods || []).slice().reverse();
    if (!ps.length) return '<div class="rc-banner">Noch keine Kurvenzeiträume mit gültigen Stunden.</div>';
    const best = a.best_period;
    let html = '<div class="rc-hint" style="margin-bottom:8px">Jede Kurve, die aktiv war, mit ihren Kennzahlen. Am besten ist die niedrigste Kurve, bei der mindestens 95 % der Raumstunden im Soll lagen.</div>';
    html += '<table class="rc-t"><tr><th>Kurve</th><th>Zeitraum</th><th>Stunden</th><th>Komfort</th><th>Unterversorgung</th><th>Vorlauf bei 0 °C</th><th>Starts/Tag</th><th>COP</th></tr>';
    ps.forEach((p) => {
      const isBest = best && best.start === p.start;
      const cop = Object.keys(p.cop_by_outdoor || {}).map((k) => k + '°: ' + rcNum(p.cop_by_outdoor[k], 1)).join(', ');
      html += '<tr' + (isBest ? ' style="background:rgba(46,204,113,.12)"' : '') + '><td>' + rcCurveText(p.curve) + (isBest ? '<div class="rc-hint">beste bisher</div>' : '') + '</td>' +
        '<td>' + esc(rcDay(p.start)) + ' – ' + esc(rcDay(p.end)) + '</td><td>' + p.hours + '</td>' +
        '<td>' + (p.comfort === null ? '–' : rcNum(p.comfort * 100, 0) + ' %') + '</td><td>' + rcNum(p.underheat_kh, 0) + ' Kh</td>' +
        '<td>' + rcNum(p.flow_at_0, 1) + ' °C</td><td>' + rcNum(p.starts_per_day, 1) + '</td><td class="rc-hint">' + esc(cop || '–') + '</td></tr>';
    });
    html += '</table>';
    if (a.fair_compare) {
      const f = a.fair_compare;
      html += '<div class="rc-hint" style="margin-top:8px">Fairer Vergleich in gleichen Außentemperaturen (' + f.classes.map((x) => x + ' °C').join(', ') + '): aktuelle Kurve ' +
        rcNum((f.a || 0) * 100, 0) + ' %, beste Kurve ' + rcNum((f.b || 0) * 100, 0) + ' % im Soll.</div>';
    }
    return html;
  }

  _aLoad(a) {
    const hl = a.heat_load || {};
    if (hl.status !== 'ok') {
      const ex = hl.excluded_days || {};
      return '<div class="rc-banner"><b>Heizlast: sammelt Daten</b><div>Gültige Tage: ' + (hl.days || 0) + ' von mindestens 10. Ausgeschlossen: ' +
        esc(Object.keys(ex).map((k) => k + ' ' + ex[k]).join(', ') || 'keine') + '. Benötigt wird die Wärmeleistung der WP (TOP15) und Tage mit unterschiedlicher Außentemperatur.</div></div>';
    }
    const pts = (hl.points || []).map((p) => [p.delta_t, p.power_w / 1000, '#4fc3f7', 3, rcNum(p.outdoor, 1) + ' °C außen: ' + rcNum(p.power_w / 1000, 2) + ' kW']);
    const maxDt = Math.max(hl.design_indoor - hl.design_outdoor, ...pts.map((p) => p[0])) + 2;
    const line = { points: [[0, -hl.gains_w / 1000], [maxDt, (hl.h_w_per_k * maxDt - hl.gains_w) / 1000]], color: '#2ecc71', width: 2 };
    const ymax = Math.ceil(Math.max(hl.heat_load_kw || 1, ...pts.map((p) => p[1])) + 1);
    let html = '<div class="rc-kpis">' +
      this._kpi('Heizlast', rcNum(hl.heat_load_kw, 2) + ' kW', 'bei ' + rcNum(hl.design_outdoor, 0) + ' °C außen, ' + rcNum(hl.design_indoor, 0) + ' °C innen') +
      this._kpi('mit inneren Gewinnen', rcNum(hl.heat_load_with_gains_kw, 2) + ' kW', 'Gewinne ' + rcNum(hl.gains_w, 0) + ' W') +
      this._kpi('Wärmeverlust', rcNum(hl.h_w_per_k, 0) + ' W/K', 'Bestimmtheit R² ' + rcNum(hl.r_squared, 2)) +
      this._kpi('Spezifisch', rcNum(hl.specific_w_m2, 0) + ' W/m²', rcNum(hl.heated_area_m2, 0) + ' m² beheizt') +
      this._kpi('Heizgrenze', rcNum(hl.heating_limit, 1) + ' °C', 'ab hier heizt das Haus von allein') +
      this._kpi('Sicherheit', esc({ low: 'gering', medium: 'mittel', high: 'hoch' }[hl.confidence] || '–'), hl.days + ' Tage, ' + rcNum(hl.outdoor_span, 0) + ' K Spanne') +
      (hl.heat_pump_ratio ? this._kpi('Wärmepumpe', rcNum(hl.heat_pump_ratio * 100, 0) + ' %', 'der Heizlast, Bivalenzpunkt ' + rcNum(hl.bivalent_point, 1) + ' °C') : '') +
      '</div>';
    if (hl.consultant) {
      const c = hl.consultant;
      const verdict = { lower: 'Gemessen deutlich niedriger als berechnet', match: 'Gemessen passt zur Berechnung (±15 %)', higher: 'Gemessen deutlich höher als berechnet' }[c.verdict];
      html += '<div class="rc-banner" style="margin-top:12px"><b>Vergleich mit dem Energieberater</b><div>' + esc(verdict) + ': ' + rcNum(hl.heat_load_kw, 2) + ' kW gemessen, ' +
        rcNum(c.same_conditions_kw, 2) + ' kW laut Berechnung unter gleichen Bedingungen (' + (c.deviation > 0 ? '+' : '') + rcNum(c.deviation * 100, 0) + ' %).</div></div>';
    }
    html += '<div class="rc-card" style="margin-top:12px"><h3>Energiesignatur</h3>' + rcChart({ x: [0, Math.ceil(maxDt / 5) * 5], y: [0, ymax], xLabel: 'Temperaturdifferenz innen − außen (K)', yLabel: 'Heizleistung kW', lines: [line], points: pts, legend: [['Tageswerte', '#4fc3f7'], ['Gerade P = H·ΔT − Gewinne', '#2ecc71']], xTicks: 6, title: 'Energiesignatur' }) + '</div>';
    const rooms = hl.rooms || {};
    const ids = Object.keys(rooms);
    if (ids.length) {
      html += '<table class="rc-t"><tr><th>Raum</th><th>Anteil Heizlast</th><th>Quelle</th></tr>' + ids.map((id) => {
        const r = rooms[id];
        return '<tr><td>' + esc((a.rooms[id] || {}).name || id) + '</td><td>' + rcNum(r.source === 'consultant' ? r.consultant_w : r.estimate_w, 0) + ' W' + (r.source === 'consultant' && r.estimate_w ? '<div class="rc-hint">grob geschätzt ' + rcNum(r.estimate_w, 0) + ' W</div>' : '') + '</td><td class="rc-hint">' + (r.source === 'consultant' ? 'Energieberater' : 'grob nach Außenwand und Fläche') + '</td></tr>';
      }).join('') + '</table>';
    }
    return html;
  }

  _aVent(a) {
    const v = a.ventilation || {};
    const ids = Object.keys(v);
    if (!ids.length) return '<div class="rc-banner">Noch kein Lüften erkannt. Erkannt wird ein schneller Temperaturabfall, möglichst zusammen mit trockenerer Luft.</div>';
    let html = '<div class="rc-hint" style="margin-bottom:8px">Lüften ohne Fensterkontakt wird an einem schnellen Temperaturabfall erkannt, bestätigt durch fallende absolute Feuchte. ' +
      'Diese Stunden zählen nicht für die Heizkurve. Ist eine Erkennung falsch, melde sie: die Erkennung wird für diesen Raum zurückhaltender.</div>';
    ids.forEach((id) => {
      const r = v[id];
      const name = (a.rooms[id] || {}).name || id;
      const evs = (r.events || []).slice(-12).reverse();
      html += '<div class="rc-card"><h3>' + esc(name) + ' <span class="rc-pill">' + rcNum(r.events_per_day, 1) + ' pro Tag</span>' +
        (r.typical_hours && r.typical_hours.length ? '<span class="rc-pill">meist um ' + r.typical_hours.map((h) => h + ' Uhr').join(', ') + '</span>' : '') + '</h3>';
      if (!evs.length) html += '<div class="rc-hint">Keine Ereignisse.</div>';
      else html += '<table class="rc-t"><tr><th>Beginn</th><th>Dauer</th><th>Abfall</th><th>Feuchte</th><th></th></tr>' + evs.map((e) =>
        '<tr><td>' + esc(rcDate(e.start)) + '</td><td>' + rcNum((e.end - e.start) / 60, 0) + ' min</td><td>' + rcNum(e.drop_k, 1) + ' K</td><td>' + (e.humidity ? 'bestätigt' : '–') + '</td>' +
        '<td>' + (this.isAdmin() ? '<button type="button" class="rc-b small sec" data-vrej="' + esc(id) + '" data-start="' + e.start + '">war kein Lüften</button>' : '') + '</td></tr>').join('') + '</table>';
      html += '</div>';
    });
    return html;
  }
}

/* ---------- Kleiner Editor für Lovelace ---------- */

class RoomClimateCardConfig extends HTMLElement {
  setConfig(config) {
    this._config = Object.assign({}, config || {});
    this.render();
  }

  set hass(h) {
    this._hass = h;
  }

  render() {
    const legacy = Array.isArray(this._config.floors) && this._config.floors.length;
    this.innerHTML = '<div style="display:flex;flex-direction:column;gap:10px;padding:4px 0">' +
      '<label style="display:flex;flex-direction:column;gap:4px"><span>Titel (optional)</span>' +
      '<input type="text" id="t" style="padding:8px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)"></label>' +
      '<div style="font-size:13px;line-height:1.5;opacity:.85">Haus, Räume, Türen und Wärmepumpe werden in der Integration gespeichert. ' +
      'Bearbeiten: in der Karte das Menü öffnen und <b>Einstellungen</b> wählen.' +
      (legacy ? '<br><b>Diese Kartenkonfiguration enthält noch einen eigenen Grundriss.</b> Öffne in der Karte die Einstellungen und speichere: der Grundriss wird in die Integration übernommen. Danach kann er hier entfernt werden.' : '') +
      '</div></div>';
    const t = this.querySelector('#t');
    t.value = this._config.title || '';
    t.addEventListener('change', () => {
      const next = Object.assign({}, this._config);
      if (t.value) next.title = t.value; else delete next.title;
      this._config = next;
      this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
    });
  }
}

/* ========================== Anmeldung ========================== */

(function register() {
  if (window.customElements.get(CARD_TAG)) {
    console.warn('Room climate card is already loaded.');
    return;
  }
  if (!window.customElements.get(EDITOR_TAG)) window.customElements.define(EDITOR_TAG, House3DCardEditor);
  if (!window.customElements.get('room-climate-card-config')) window.customElements.define('room-climate-card-config', RoomClimateCardConfig);
  window.customElements.define(CARD_TAG, RoomClimateCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: 'Room Climate & Heating Curve by Lutarym',
      description: '3D house with room climate, settings and heating curve analysis (room_climate integration)',
      preview: false
    });
  }
  console.info('%c ROOM-CLIMATE %c ' + RC_VERSION + ' ', 'background:#2e7d32;color:#fff;border-radius:3px 0 0 3px',
    'background:#1c2029;color:#fff;border-radius:0 3px 3px 0');
})();
