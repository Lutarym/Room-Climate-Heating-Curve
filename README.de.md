# Room Climate & Heating Curve by Lutarym

[English](README.md) · **Deutsch** · [Français](README.fr.md) · [日本語](README.ja.md)

Integration (`room_climate`) und Karte (`custom:room-climate-card`) für Home Assistant in einem Repository. Die Integration wertet das Raumklima aller Räume aus und ermittelt daraus die Heizkurve, die eine Panasonic-Wärmepumpe (HeishaMon by Lutarym) wirklich braucht. Die Karte zeigt das Haus in 3D, bearbeitet alle Einstellungen und zeigt die Analyse.

Die Integration **liest** die Heizkurve nur. Sie schreibt nichts in die Wärmepumpe. Die Empfehlung setzt du selbst um.

Die Oberfläche gibt es auf Deutsch, Englisch, Französisch und Japanisch.

## Installation über HACS

1. HACS, Benutzerdefinierte Repositories, dieses Repository als **Integration** hinzufügen.
2. „Room Climate & Heating Curve by Lutarym“ installieren und Home Assistant neu starten.
3. Einstellungen, Geräte & Dienste, Integration hinzufügen: **Room Climate & Heating Curve by Lutarym**.
4. Auf einem Dashboard die Karte hinzufügen:

```yaml
type: custom:room-climate-card
```

Die Karte wird von der Integration selbst ausgeliefert. Eine eigene Dashboard-Ressource ist nicht nötig.

## Einrichten in der Karte

Menü der Karte, **Einstellungen** (nur für Administratoren):

| Reiter | Inhalt |
|---|---|
| Anlage | HeishaMon-Gerät, Außenfühler (Haupt und Vergleich), PV, Pufferspeicher (nur wenn vorhanden), Zusatzheizungen, Heizlast vom Energieberater, Bewertung |
| Räume | Steckbrief je Raum: Raumart, Gruppe, Heizfläche, Regelung, Soll, Sensoren, Thermostat mit Ventilstellung (Shelly TRV), RTL-Stufe, Lüfter, Fensterkontakte, Nachtabsenkung, Zusatzheizung, Sonnenseite, Außenwand, Raumheizlast, „In Berechnung“ |
| Türen | Türen zwischen benachbarten Räumen (aus dem Grundriss vorgeschlagen): offen, angelehnt, zu oder Türkontakt |
| Grundriss | der bekannte Editor der 3D-Karte: Haus, Dach, Etagen, Räume |
| Erkennung | schlägt Entitäten automatisch vor (Bereich, Name, Geräteklasse): HeishaMon, Außenfühler, PV, Raumsensoren, Fensterkontakte, Thermostate, Ventilstellung |

Gespeichert wird alles in der Integration, nicht in der Kartenkonfiguration. Hast du schon eine 3D-Karte mit Grundriss, kopiere ihre YAML-Konfiguration einmal in `type: custom:room-climate-card`: beim ersten Öffnen der Einstellungen wird der Grundriss übernommen, nach dem Speichern kann er aus der YAML entfernt werden.

Standardmäßig in Berechnung: Wohnzimmer, Küche, Schlafzimmer, Kinderzimmer, Büro, Bad. Nicht in Berechnung: Flur, Treppenhaus, Abstellraum, Technik, Garage, Carport, Anbau. Jeder Raum hat dafür auch einen Schalter in Home Assistant.

## Was die Analyse macht

1. **Außentemperatur**: Hauptfühler, bei Sonne auf dem Fühler (PV über 30 % der Spitze und mehr als 3 K über dem Vergleichsfühler) wird ersetzt. Die Gebäudeträgheit wird über eine Dämpfung berücksichtigt, deren Zeitkonstante (3 bis 48 h) automatisch gewählt wird.
2. **Gültige Stunden** je Raum: nur echte Heizstunden ohne Warmwasser/Abtauen (über 15 min), ohne Einschwingzeit nach einer Kurvenänderung (12 h Heizkörper, 48 h Fußboden, +12 h mit Puffer), ohne offenes Fenster (+1 h), ohne erkanntes Lüften, ohne Absenkung, ohne Solländerung, ohne Zusatzheizung, ohne Sonne in Sonnenräumen.
3. **Lüften ohne Fensterkontakt**: schneller Temperaturabfall, bestätigt durch fallende absolute Feuchte. Dauerlüften (gekipptes Fenster) wird erkannt, wenn ein Raum dauerhaft kälter ist als sein Modell und trockener als die Nachbarn. Falsche Erkennungen meldest du in der Analyse mit „war kein Lüften“.
4. **Raummodell**: je Raum (oder Zone aus Räumen mit offenen Türen) aus Tagesmedianen `(T_Wasser − T_Raum)^n = c · (T_Raum − T_außen)`, Ausreißer werden verworfen. Gedrosselte Thermostaträume zählen nur, wenn das Ventil offen war.
5. **Heizkurve**: für jede Außentemperatur der Vorlauf, den der anspruchsvollste Raum braucht, plus 0,5 K Reserve. Daraus die niedrigste Gerade durch TOP31/TOP32, also neue Werte für TOP29/TOP30. Geändert wird in Schritten von höchstens 2 K.
6. **Kurvenvergleich**: jede Kurve, die aktiv war, mit Komfort, Unterversorgung, Vorlauf bei 0 °C, Starts und COP je Außentemperatur.
7. **Heizlast** aus der Energiesignatur (Tageswerte der Wärmeleistung über der Temperaturdifferenz), mit Vergleich zur Berechnung des Energieberaters (±15 % gilt als passend), Heizgrenze und Bivalenzpunkt.
8. **Hinweise**: Engpass-Raum, hydraulischer Abgleich, Abweichung des WP-Außenfühlers, häufiges Lüften.

Status: *Sammelt Daten* → *Empfehlung bereit* → nach einer Änderung *Test läuft* → *Kurve passt*.

## Daten

- Langzeitstatistik des Recorders (Stundenmittel) für alle Messwerte, rückwirkend bis zu einem Jahr.
- Zustandsverlauf (Recorder, letzte 10 Tage) für Betriebsart (TOP4), Warmwasser (TOP20), Abtauen (TOP26), Fenster- und Türkontakte, Thermostat-Sollwerte und die feinen Temperaturwerte für die Lüften-Erkennung.
- Die Integration speichert eigene Stundenwerte, damit Informationen aus dem Zustandsverlauf nicht verloren gehen, wenn der Recorder sie löscht.

HeishaMon-Entitäten werden nach dem Muster `sensor.heishamon_<gerät>_top29` gelesen. Abweichende Entitäten lassen sich unter Anlage eintragen.

## Entitäten

Haus: Status, empfohlener Vorlauf kalt/warm (TOP29/TOP30), nächster Schritt, Vorschlag Heizgrenze (TOP77), kritischer Raum, Komfort, Vorlauf bei 0 °C, Sicherheit, Heizlast, Wärmeverlust je Kelvin, spezifische Heizlast.
Je Raum: Zustand, Komfort 7 Tage, benötigter Vorlauf bei −10 °C, Schalter „In Berechnung“.

## Entwicklung

```bash
pip install -r requirements_test.txt
pytest
python3 card-src/build.py   # baut custom_components/room_climate/www/room-climate-card.js
```

`card-src/house-3d-card.js` ist die unveränderte 3D-Karte, `card-src/room-climate-ext.js` die Erweiterung.

## Lizenz

GNU General Public License v3.0 (GPL-3.0), siehe LICENSE. Copyright 2026 Lutarym
