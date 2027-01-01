"""Short, human readable state of the analysis in four languages."""

from __future__ import annotations

from typing import Any

MIN_DAYS = 7

TEXT = {
    "de": {
        "setup": "Einrichtung fehlt: Karte öffnen, Menü, Einstellungen. Grundriss und Räume anlegen.",
        "no_calc": "Kein Raum in Berechnung: Räumen einen Temperatursensor geben und „In Berechnung“ einschalten.",
        "curve": "Heizkurve nicht lesbar: unter Einstellungen, Anlage das HeishaMon-Gerät wählen.",
        "collecting": "Sammelt Daten: {days} von {need} gültigen Heiztagen ({hours} Stunden Daten).",
        "span": "Sammelt Daten: die Außentemperatur muss noch stärker schwanken (bisher {span} K, nötig 5 K).",
        "ready": "Empfehlung bereit: Vorlauf {cold} °C bei kalt, {warm} °C bei warm.",
        "test_running": "Test läuft seit der letzten Kurvenänderung. Räume schwingen sich ein.",
        "ok": "Die aktuelle Heizkurve passt.",
        "starting": "Startet, erste Auswertung läuft.",
    },
    "en": {
        "setup": "Setup missing: open the card, menu, Settings. Create floor plan and rooms.",
        "no_calc": "No room in calculation: give rooms a temperature sensor and switch on 'In calculation'.",
        "curve": "Heating curve not readable: choose the HeishaMon device under Settings, Plant.",
        "collecting": "Collecting data: {days} of {need} valid heating days ({hours} hours of data).",
        "span": "Collecting data: outdoor temperature must vary more (so far {span} K, needs 5 K).",
        "ready": "Recommendation ready: flow {cold} °C at cold, {warm} °C at warm.",
        "test_running": "Test running since the last curve change. Rooms are settling.",
        "ok": "The current heating curve fits.",
        "starting": "Starting, first analysis is running.",
    },
    "fr": {
        "setup": "Configuration manquante : ouvrir la carte, menu, Réglages. Créer le plan et les pièces.",
        "no_calc": "Aucune pièce dans le calcul : attribuer un capteur de température aux pièces et activer « Pris en compte dans le calcul ».",
        "curve": "Courbe de chauffe illisible : choisir l'appareil HeishaMon sous Réglages, Installation.",
        "collecting": "Collecte des données : {days} jours de chauffe valides sur {need} ({hours} heures de données).",
        "span": "Collecte des données : la température extérieure doit varier davantage (jusqu'ici {span} K, 5 K nécessaires).",
        "ready": "Recommandation disponible : départ {cold} °C par temps froid, {warm} °C par temps doux.",
        "test_running": "Test en cours depuis la dernière modification de la courbe. Les pièces se stabilisent.",
        "ok": "La courbe de chauffe actuelle convient.",
        "starting": "Démarrage, première analyse en cours.",
    },
    "ja": {
        "setup": "未設定です。カードを開き、メニューの「設定」で間取りと部屋を作成してください。",
        "no_calc": "計算対象の部屋がありません。部屋に温度センサーを割り当て、「計算に含める」をオンにしてください。",
        "curve": "暖房曲線を読み取れません。「設定」の「設備」でHeishaMonデバイスを選択してください。",
        "collecting": "データ収集中: 有効な暖房日 {days}/{need}日({hours}時間分のデータ)。",
        "span": "データ収集中: 外気温の変化がまだ不足しています(現在{span} K、必要5 K)。",
        "ready": "推奨値あり: 送水温度は低外気温時{cold} °C、高外気温時{warm} °C。",
        "test_running": "前回の曲線変更からテスト中です。室温が安定するのを待っています。",
        "ok": "現在の暖房曲線は適切です。",
        "starting": "起動中、最初の分析を実行しています。",
    },
}


def progress(data: dict[str, Any]) -> tuple[int, float | None]:
    """Valid days of the best room model and the outdoor span it covers."""
    best_days, span = 0, None
    for r in (data.get("rooms") or {}).values():
        m = r.get("model") or {}
        if not r.get("in_calculation"):
            continue
        d = m.get("days_used") or 0
        if d >= best_days:
            best_days = d
            if m.get("outdoor_min") is not None and m.get("outdoor_max") is not None:
                span = round(m["outdoor_max"] - m["outdoor_min"], 1)
    return best_days, span


def message(data: dict[str, Any] | None, language: str) -> str:
    t = TEXT.get((language or "").split("-")[0].lower(), TEXT["en"])
    if not data:
        return t["starting"]
    status = data.get("status")
    missing = data.get("missing") or []
    rooms = data.get("rooms") or {}
    if status == "setup" or "rooms" in missing:
        return t["setup"]
    if rooms and not any(r.get("in_calculation") for r in rooms.values()):
        return t["no_calc"]
    if "curve" in missing:
        return t["curve"]
    if status == "collecting":
        days, span = progress(data)
        if days >= MIN_DAYS and "outdoor_span" in missing:
            return t["span"].format(span=span if span is not None else 0)
        hours = (data.get("data") or {}).get("hours") or 0
        return t["collecting"].format(days=min(days, MIN_DAYS), need=MIN_DAYS, hours=hours)
    if status == "ready":
        rec = (data.get("curve") or {}).get("next_step") or (data.get("curve") or {}).get("recommended") or {}
        return t["ready"].format(cold=rec.get("flow_cold", "–"), warm=rec.get("flow_warm", "–"))
    return t.get(status or "", t["starting"])
