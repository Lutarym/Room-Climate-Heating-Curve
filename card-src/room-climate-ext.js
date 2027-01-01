
/* ==================================================================
 * Room Climate & Heating Curve: connection to the room_climate integration
 *
 * Die Integration speichert Haus, Räume, Türen und Anlage. Die Karte
 * zeigt sie, bearbeitet alles im eigenen Einstellungsmenü, schlägt
 * Entitäten automatisch vor und zeigt die Analyse.
 * ================================================================== */

const RC_DOMAIN = 'room_climate';
const RC_VERSION = '0.2.3';

// ---------- Sprachen ----------
// Ergänzt die Texte der 3D-Karte (T, TEXTS und uiLang stammen aus house-3d-card.js).
// Schlüssel ist der deutsche Text, Reihenfolge: Englisch, Französisch, Japanisch.
Object.assign(TEXTS, {
  'Wohnzimmer': ['Living room', 'Salon', 'リビング'],
  'Schlafzimmer': ['Bedroom', 'Chambre', '寝室'],
  'Kinderzimmer': ['Children’s room', 'Chambre d’enfant', '子供部屋'],
  'Büro': ['Office', 'Bureau', '書斎'],
  'Technik': ['Technical room', 'Local technique', '機械室'],
  'Sonstiges': ['Other', 'Autre', 'その他'],
  'Fußbodenheizung': ['Underfloor heating', 'Plancher chauffant', '床暖房'],
  'Fußbodenheizung mit RTL-Ventil': ['Underfloor heating with RTL valve', 'Plancher chauffant avec vanne RTL', '床暖房(RTLバルブ付き)'],
  'Heizkörper': ['Radiator', 'Radiateur', 'ラジエーター'],
  'Heizkörper mit Lüfter': ['Radiator with fan', 'Radiateur avec ventilateur', 'ラジエーター(ファン付き)'],
  'Wandheizung': ['Wall heating', 'Mur chauffant', '壁暖房'],
  'keine Heizfläche': ['no heating surface', 'pas de surface chauffante', '放熱器なし'],
  'Thermostat regelt': ['controlled by thermostat', 'réglé par thermostat', 'サーモスタットで制御'],
  'fest eingestellt': ['fixed setting', 'réglage fixe', '固定設定'],
  'voll offen': ['fully open', 'ouvert en grand', '全開'],
  'zu / nicht beheizt': ['closed / not heated', 'fermé / non chauffé', '閉 / 暖房なし'],
  'meist offen': ['mostly open', 'le plus souvent ouverte', 'ほぼ開いている'],
  'angelehnt': ['ajar', 'entrouverte', '少し開いている'],
  'meist zu': ['mostly closed', 'le plus souvent fermée', 'ほぼ閉まっている'],
  'Türkontakt': ['Door contact', 'Contact de porte', 'ドアセンサー'],
  'Einrichtung fehlt': ['Setup missing', 'Configuration manquante', '設定が必要'],
  'Sammelt Daten': ['Collecting data', 'Collecte de données', 'データ収集中'],
  'Empfehlung bereit': ['Recommendation ready', 'Recommandation prête', '推奨値あり'],
  'Test läuft': ['Test running', 'Test en cours', 'テスト中'],
  'Kurve passt': ['Curve fits', 'Courbe adaptée', 'カーブは適切'],
  'Es sind noch keine Räume angelegt.': ['No rooms have been created yet.', 'Aucune pièce n’a encore été créée.', 'まだ部屋が作成されていません。'],
  'Für den kritischen Raum gibt es noch kein Raummodell (zu wenige gültige Heiztage).': ['There is no room model for the critical room yet (too few valid heating days).', 'Il n’y a pas encore de modèle pour la pièce critique (trop peu de jours de chauffe valides).', '基準となる部屋のモデルがまだありません(有効な暖房日が不足)。'],
  'Noch zu wenige gültige Tage (mindestens 7).': ['Too few valid days so far (at least 7).', 'Encore trop peu de jours valides (au moins 7).', '有効な日数がまだ不足しています(7日以上必要)。'],
  'Die Außentemperatur hat noch zu wenig geschwankt (mindestens 5 K).': ['The outdoor temperature has not varied enough yet (at least 5 K).', 'La température extérieure n’a pas encore assez varié (au moins 5 K).', '外気温の変動がまだ不足しています(5 K以上必要)。'],
  'Die Heizkurve der Wärmepumpe ist nicht lesbar (HeishaMon TOP29 bis TOP32).': ['The heating curve of the heat pump cannot be read (HeishaMon TOP29 to TOP32).', 'La courbe de chauffe de la pompe à chaleur est illisible (HeishaMon TOP29 à TOP32).', 'ヒートポンプの暖房カーブを読み取れません(HeishaMon TOP29～TOP32)。'],
  'nicht geheizt': ['not heating', 'pas de chauffage', '暖房なし'],
  'Warmwasser/Abtauen': ['hot water/defrost', 'eau chaude/dégivrage', '給湯/除霜'],
  'Einschwingen': ['settling', 'stabilisation', '安定待ち'],
  'Lüften erkannt': ['airing detected', 'aération détectée', '換気を検出'],
  'Dauerlüften': ['continuous airing', 'aération prolongée', '連続換気'],
  'Absenkung': ['setback', 'abaissement', '温度低減'],
  'Solländerung': ['target changed', 'consigne modifiée', '目標温度の変更'],
  'Zusatzheizung': ['Additional heating', 'Chauffage d’appoint', '補助暖房'],
  'Sonne': ['sun', 'soleil', '日射'],
  'keine Daten': ['no data', 'pas de données', 'データなし'],
  'passt': ['OK', 'correct', '適温'],
  'zu kalt': ['too cold', 'trop froid', '低すぎる'],
  'zu warm': ['too warm', 'trop chaud', '高すぎる'],
  'kritischer Raum': ['critical room', 'pièce critique', '基準となる部屋'],
  '{a} °C bei {b} °C, {c} °C bei {d} °C': ['{a} °C at {b} °C, {c} °C at {d} °C', '{a} °C à {b} °C, {c} °C à {d} °C', '外気{b} °Cで{a} °C、{d} °Cで{c} °C'],
  ', Verschiebung {k} K': [', shift {k} K', ', décalage {k} K', '、シフト{k} K'],
  'Außenfühler: {e}': ['Outdoor sensor: {e}', 'Sonde extérieure : {e}', '外気温センサー: {e}'],
  'Vergleichsfühler außen: {e}': ['Outdoor comparison sensor: {e}', 'Sonde extérieure de comparaison : {e}', '比較用外気温センサー: {e}'],
  'PV-Leistung: {e}': ['PV power: {e}', 'Puissance PV : {e}', '太陽光発電電力: {e}'],
  'Raum': ['Room', 'Pièce', '部屋'],
  'Fensterkontakte': ['Window contacts', 'Contacts de fenêtre', '窓センサー'],
  'Thermostat': ['Thermostat', 'Thermostat', 'サーモスタット'],
  'Ventilstellung': ['Valve position', 'Position de la vanne', 'バルブ開度'],
  'Analyse': ['Analysis', 'Analyse', '分析'],
  'Einstellungen': ['Settings', 'Paramètres', '設定'],
  'Analyse der Heizkurve öffnen': ['Open heating curve analysis', 'Ouvrir l’analyse de la courbe de chauffe', '暖房カーブの分析を開く'],
  'Heizkurve': ['Heating curve', 'Courbe de chauffe', '暖房カーブ'],
  'Einstellungen Raumklima & Heizkurve': ['Room climate & heating curve settings', 'Paramètres climat des pièces et courbe de chauffe', '室内環境と暖房カーブの設定'],
  'Die Integration „{name}“ ist nicht eingerichtet. Einstellungen, Geräte &amp; Dienste, Integration hinzufügen.': ['The integration “{name}” is not set up. Go to Settings, Devices &amp; services, Add integration.', 'L’intégration « {name} » n’est pas configurée. Paramètres, Appareils et services, Ajouter une intégration.', '統合「{name}」が設定されていません。設定、デバイスとサービス、統合を追加の順に進んでください。'],
  'Fehler: {e}': ['Error: {e}', 'Erreur : {e}', 'エラー: {e}'],
  'Verbinde …': ['Connecting …', 'Connexion …', '接続中…'],
  'noch keine Auswertung': ['no analysis yet', 'pas encore d’analyse', '分析はまだありません'],
  'Status: {s}': ['Status: {s}', 'État : {s}', '状態: {s}'],
  'Kritischer Raum: {r}': ['Critical room: {r}', 'Pièce critique : {r}', '基準となる部屋: {r}'],
  'Grundriss dieser Karte in den Einstellungen übernehmen.': ['Adopt this card’s floor plan in the settings.', 'Reprenez le plan de cette carte dans les paramètres.', '設定でこのカードの間取り図を取り込んでください。'],
  'Noch kein Haus angelegt: Einstellungen öffnen.': ['No house created yet: open the settings.', 'Aucune maison créée : ouvrez les paramètres.', '家がまだ作成されていません。設定を開いてください。'],
  'Integration nicht eingerichtet': ['Integration not set up', 'Intégration non configurée', '統合が設定されていません'],
  'Einstellungen, Geräte &amp; Dienste, Integration hinzufügen: „{name}“. Danach die Seite neu laden.': ['Settings, Devices &amp; services, Add integration: “{name}”. Then reload the page.', 'Paramètres, Appareils et services, Ajouter une intégration : « {name} ». Rechargez ensuite la page.', '設定、デバイスとサービス、統合を追加で「{name}」を選び、その後ページを再読み込みしてください。'],
  'Keine Verbindung zur Integration': ['No connection to the integration', 'Pas de connexion à l’intégration', '統合に接続できません'],
  'Noch kein Haus angelegt': ['No house created yet', 'Aucune maison créée', '家がまだ作成されていません'],
  'Dashboard bearbeiten, diese Karte bearbeiten: Haus, Etagen und Räume wie gewohnt im Editor anlegen. Der Grundriss wird automatisch übernommen.': ['Edit the dashboard, edit this card: create house, floors and rooms in the editor as usual. The floor plan is adopted automatically.', 'Modifiez le tableau de bord, puis cette carte : créez la maison, les étages et les pièces dans l’éditeur. Le plan est repris automatiquement.', 'ダッシュボードとこのカードを編集し、エディターで家、フロア、部屋を作成してください。間取り図は自動的に取り込まれます。'],
  'Heizkurve nicht lesbar': ['Heating curve not readable', 'Courbe de chauffe illisible', '暖房カーブを読み取れません'],
  'Unter Einstellungen, Anlage das HeishaMon-Gerät wählen.': ['Select the HeishaMon device under Settings, System.', 'Choisissez l’appareil HeishaMon sous Paramètres, Installation.', '設定の「設備」でHeishaMonデバイスを選択してください。'],
  'Kein Raum in Berechnung': ['No room in the calculation', 'Aucune pièce dans le calcul', '計算対象の部屋がありません'],
  'Unter Einstellungen, Räume einen Temperatursensor eintragen und „In Berechnung“ einschalten. Die Erkennung schlägt Sensoren vor.': ['Under Settings, Rooms, enter a temperature sensor and turn on “In calculation”. The detection suggests sensors.', 'Sous Paramètres, Pièces, indiquez un capteur de température et activez « Dans le calcul ». La détection propose des capteurs.', '設定の「部屋」で温度センサーを入力し、「計算対象」をオンにしてください。自動検出がセンサーを提案します。'],
  '{d} von 7 gültigen Heiztagen, {h} Stunden Daten. Details unter Heizkurve.': ['{d} of 7 valid heating days, {h} hours of data. Details under Heating curve.', '{d} jours de chauffe valides sur 7, {h} heures de données. Détails sous Courbe de chauffe.', '有効な暖房日 {d}/7日、データ{h}時間分。詳細は「暖房カーブ」へ。'],
  '&#9881; Einstellungen öffnen': ['&#9881; Open settings', '&#9881; Ouvrir les paramètres', '&#9881; 設定を開く'],
  '{k} K zum Soll': ['{k} K vs. target', '{k} K / consigne', '目標との差 {k} K'],
  'nicht in Berechnung': ['not in calculation', 'hors calcul', '計算対象外'],
  'in Berechnung': ['in calculation', 'dans le calcul', '計算対象'],
  'Zustand gegenüber der Solltemperatur. Kritisch ist der Raum, der die Heizkurve bestimmt.': ['State compared with the target temperature. The critical room is the one that determines the heating curve.', 'État par rapport à la température de consigne. La pièce critique est celle qui détermine la courbe de chauffe.', '目標温度に対する状態。基準となる部屋とは、暖房カーブを決める部屋のことです。'],
  'Zustand': ['State', 'État', '状態'],
  'Soll': ['Target', 'Consigne', '目標'],
  'Komfort 7 Tage': ['Comfort 7 days', 'Confort 7 jours', '快適度(7日間)'],
  'Komfort 7 T.': ['Comfort 7 d', 'Confort 7 j', '快適度 7日'],
  'Vorlauf nötig bei −10 °C': ['Flow needed at −10 °C', 'Départ requis à −10 °C', '−10 °Cでの必要送水温度'],
  'Vorlauf nötig bei −10 / 0 °C': ['Flow needed at −10 / 0 °C', 'Départ requis à −10 / 0 °C', '−10 / 0 °Cでの必要送水温度'],
  'Raummodell': ['Room model', 'Modèle de pièce', '部屋モデル'],
  '{n} Tage': ['{n} days', '{n} jours', '{n}日'],
  'keins': ['none', 'aucun', 'なし'],
  'grob': ['rough', 'approximatif', '粗い'],
  'mittel': ['medium', 'moyen', '中'],
  'gut': ['good', 'bon', '良好'],
  'gering': ['low', 'faible', '低'],
  'hoch': ['high', 'élevé', '高'],
  'keine': ['none', 'aucune', 'なし'],
  'ja': ['yes', 'oui', 'はい'],
  'nein': ['no', 'non', 'いいえ'],
  'neu': ['new', 'nouveau', '新規'],
  'In Berechnung': ['In calculation', 'Dans le calcul', '計算対象'],
  'Heizkurven-Analyse': ['Heating curve analysis', 'Analyse de la courbe de chauffe', '暖房カーブの分析'],
  'Analyse der Heizkurve': ['Heating curve analysis', 'Analyse de la courbe de chauffe', '暖房カーブの分析'],
  'Ungespeicherte Änderungen verwerfen?': ['Discard unsaved changes?', 'Abandonner les modifications non enregistrées ?', '保存していない変更を破棄しますか?'],
  'Anlage': ['System', 'Installation', '設備'],
  'Türen': ['Doors', 'Portes', 'ドア'],
  'Erkennung': ['Detection', 'Détection', '自動検出'],
  'Übersicht': ['Overview', 'Aperçu', '概要'],
  'Kurvenvergleich': ['Curve comparison', 'Comparaison des courbes', 'カーブ比較'],
  'Heizlast': ['Heat load', 'Charge de chauffage', '暖房負荷'],
  'Lüften': ['Airing', 'Aération', '換気'],
  'Schließen': ['Close', 'Fermer', '閉じる'],
  'Stand {t}.': ['As of {t}.', 'État au {t}.', '{t} 時点。'],
  'Die Empfehlung wird nicht automatisch in die Wärmepumpe geschrieben.': ['The recommendation is not written to the heat pump automatically.', 'La recommandation n’est pas écrite automatiquement dans la pompe à chaleur.', '推奨値はヒートポンプへ自動では書き込まれません。'],
  'Neu berechnen': ['Recalculate', 'Recalculer', '再計算'],
  'Ungespeicherte Änderungen': ['Unsaved changes', 'Modifications non enregistrées', '未保存の変更があります'],
  'Alles gespeichert': ['Everything saved', 'Tout est enregistré', 'すべて保存済み'],
  'Speichern': ['Save', 'Enregistrer', '保存'],
  'Rechnet …': ['Calculating …', 'Calcul …', '計算中…'],
  'Speichert …': ['Saving …', 'Enregistrement …', '保存中…'],
  'Gespeichert. Die Analyse wird neu berechnet.': ['Saved. The analysis is being recalculated.', 'Enregistré. L’analyse est recalculée.', '保存しました。分析を再計算しています。'],
  'Speichern fehlgeschlagen: {e}': ['Saving failed: {e}', 'Échec de l’enregistrement : {e}', '保存に失敗しました: {e}'],
  '– keine –': ['– none –', '– aucune –', '– なし –'],
  'Passend zum Raum': ['Matching the room', 'Correspondant à la pièce', 'この部屋の候補'],
  'Alle': ['All', 'Toutes', 'すべて'],
  'Keine passende Entität gefunden.': ['No matching entity found.', 'Aucune entité correspondante trouvée.', '該当するエンティティが見つかりません。'],
  'Entität nicht gefunden.': ['Entity not found.', 'Entité introuvable.', 'エンティティが見つかりません。'],
  'Entfernen': ['Remove', 'Supprimer', '削除'],
  'Entität hinzufügen': ['Add entity', 'Ajouter une entité', 'エンティティを追加'],
  '{x} (nicht gefunden)': ['{x} (not found)', '{x} (introuvable)', '{x}(見つかりません)'],
  'Aktuelle Heizkurve Zone 1: {a} °C bei {b} °C außen, {c} °C bei {d} °C außen, Verschiebung {e} K, Heizgrenze {f} °C, Betriebsart {g}.': ['Current heating curve zone 1: {a} °C at {b} °C outside, {c} °C at {d} °C outside, shift {e} K, heating limit {f} °C, operating mode {g}.', 'Courbe de chauffe actuelle zone 1 : {a} °C à {b} °C extérieur, {c} °C à {d} °C extérieur, décalage {e} K, limite de chauffe {f} °C, mode {g}.', '現在の暖房カーブ(ゾーン1): 外気{b} °Cで{a} °C、外気{d} °Cで{c} °C、シフト{e} K、暖房停止温度{f} °C、運転モード{g}。'],
  'Noch keine Räume angelegt. Zeichne zuerst unter {b} das Haus oder übernimm den Grundriss deiner bisherigen Karte.': ['No rooms created yet. First draw the house under {b} or adopt the floor plan of your existing card.', 'Aucune pièce créée. Dessinez d’abord la maison sous {b} ou reprenez le plan de votre carte actuelle.', 'まだ部屋がありません。まず「{b}」で家を描くか、これまでのカードの間取り図を取り込んでください。'],
  'Wärmepumpe (HeishaMon)': ['Heat pump (HeishaMon)', 'Pompe à chaleur (HeishaMon)', 'ヒートポンプ (HeishaMon)'],
  'HeishaMon-Gerät': ['HeishaMon device', 'Appareil HeishaMon', 'HeishaMonデバイス'],
  '– wählen –': ['– select –', '– choisir –', '– 選択 –'],
  'kein HeishaMon gefunden': ['no HeishaMon found', 'aucun HeishaMon trouvé', 'HeishaMonが見つかりません'],
  'Nennleistung Wärmepumpe (kW)': ['Rated heat pump output (kW)', 'Puissance nominale de la pompe à chaleur (kW)', 'ヒートポンプの定格出力(kW)'],
  'z. B. 9': ['e.g. 9', 'p. ex. 9', '例: 9'],
  'z. B. 3': ['e.g. 3', 'p. ex. 3', '例: 3'],
  'z. B. 9800': ['e.g. 9800', 'p. ex. 9800', '例: 9800'],
  'Gelesen wird nur Heizkreis 1 (Zone 1). Die Integration schreibt nichts in die Wärmepumpe.': ['Only heating circuit 1 (zone 1) is read. The integration does not write anything to the heat pump.', 'Seul le circuit de chauffage 1 (zone 1) est lu. L’intégration n’écrit rien dans la pompe à chaleur.', '読み取るのは暖房回路1(ゾーン1)のみです。統合はヒートポンプに何も書き込みません。'],
  'Eigene Entitäten statt HeishaMon-Standard': ['Own entities instead of the HeishaMon defaults', 'Entités propres au lieu des valeurs par défaut HeishaMon', 'HeishaMonの標準以外のエンティティを使う'],
  'Vorlauf (TOP6)': ['Flow (TOP6)', 'Départ (TOP6)', '送水 (TOP6)'],
  'Rücklauf (TOP5)': ['Return (TOP5)', 'Retour (TOP5)', '戻り (TOP5)'],
  'Außentemp. WP (TOP14)': ['Outdoor temp. HP (TOP14)', 'Temp. ext. PAC (TOP14)', '外気温 HP (TOP14)'],
  'Wärmeleistung (TOP15)': ['Heat output (TOP15)', 'Puissance thermique (TOP15)', '暖房出力 (TOP15)'],
  'Stromaufnahme (TOP16)': ['Power consumption (TOP16)', 'Puissance absorbée (TOP16)', '消費電力 (TOP16)'],
  'Standard': ['Default', 'Par défaut', '標準'],
  'Außenfühler am Gebäude (Haupt)': ['Outdoor sensor on the building (main)', 'Sonde extérieure sur le bâtiment (principale)', '建物の外気温センサー(メイン)'],
  'Möglichst schattig, Nordseite. Ohne Angabe wird TOP14 der WP verwendet.': ['Shaded if possible, on the north side. If empty, TOP14 of the heat pump is used.', 'À l’ombre si possible, côté nord. Sans indication, TOP14 de la PAC est utilisé.', 'できるだけ日陰の北側に。未入力の場合はヒートポンプのTOP14を使用します。'],
  'Zweiter Außenfühler (Vergleich)': ['Second outdoor sensor (comparison)', 'Deuxième sonde extérieure (comparaison)', '2つ目の外気温センサー(比較用)'],
  'Optional. Hilft, Sonne auf dem Hauptfühler zu erkennen.': ['Optional. Helps to detect sun on the main sensor.', 'Facultatif. Aide à détecter le soleil sur la sonde principale.', '任意。メインセンサーへの直射日光の検出に役立ちます。'],
  'PV-Leistung': ['PV power', 'Puissance PV', '太陽光発電電力'],
  'Optional. Zeigt Sonnenstunden an.': ['Optional. Indicates hours of sunshine.', 'Facultatif. Indique les heures d’ensoleillement.', '任意。日照時間を示します。'],
  'PV-Spitzenleistung (W)': ['PV peak power (W)', 'Puissance crête PV (W)', '太陽光発電の最大出力(W)'],
  'Pufferspeicher': ['Buffer tank', 'Ballon tampon', 'バッファータンク'],
  'Pufferspeicher vorhanden': ['Buffer tank present', 'Ballon tampon présent', 'バッファータンクあり'],
  'Puffer steht innerhalb der beheizten Hülle': ['Buffer is inside the heated envelope', 'Le ballon est dans le volume chauffé', 'タンクは暖房区画内にある'],
  'Verluste wärmen dann das Haus mit.': ['Losses then help to heat the house.', 'Les pertes contribuent alors à chauffer la maison.', '放熱が家の暖房に寄与します。'],
  'Mischer nach dem Puffer': ['Mixing valve after the buffer', 'Vanne mélangeuse après le ballon', 'タンクの後に混合弁'],
  'Vorlauffühler nach dem Puffer (Heizkreis)': ['Flow sensor after the buffer (heating circuit)', 'Sonde de départ après le ballon (circuit de chauffage)', 'タンク後の送水温度センサー(暖房回路)'],
  'Wenn vorhanden, rechnet die Analyse mit diesem Vorlauf.': ['If present, the analysis uses this flow temperature.', 'Si elle existe, l’analyse utilise cette température de départ.', 'ある場合、分析はこの送水温度を使用します。'],
  'Mit Puffer wartet die Analyse nach einer Kurvenänderung 12 Stunden länger.': ['With a buffer, the analysis waits 12 hours longer after a curve change.', 'Avec un ballon tampon, l’analyse attend 12 heures de plus après une modification de la courbe.', 'タンクがある場合、カーブ変更後の分析は12時間長く待機します。'],
  'Zusätzliche Wärmequellen': ['Additional heat sources', 'Sources de chaleur supplémentaires', '追加の熱源'],
  'Es gibt zusätzliche Wärmequellen (Kamin, Infrarot, Klimagerät, Heizlüfter)': ['There are additional heat sources (fireplace, infrared, air conditioner, fan heater)', 'Il y a d’autres sources de chaleur (cheminée, infrarouge, climatiseur, radiateur soufflant)', '追加の熱源がある(暖炉、赤外線、エアコン、ファンヒーター)'],
  'Wenn ja, fragt jeder Raum unter Räume nach der Quelle. Stunden mit Zusatzheizung zählen nicht.': ['If so, each room asks for the source under Rooms. Hours with additional heating do not count.', 'Si oui, chaque pièce demande la source sous Pièces. Les heures avec chauffage d’appoint ne comptent pas.', 'ある場合は「部屋」で部屋ごとに熱源を指定します。補助暖房中の時間は数えません。'],
  'Norm-Außentemperatur (°C)': ['Design outdoor temperature (°C)', 'Température extérieure de base (°C)', '設計外気温(°C)'],
  'Innentemperatur für die Heizlast (°C)': ['Indoor temperature for the heat load (°C)', 'Température intérieure pour la charge de chauffage (°C)', '暖房負荷計算の室温(°C)'],
  'Heizlast vom Energieberater (kW)': ['Heat load from the energy consultant (kW)', 'Charge de chauffage du conseiller énergie (kW)', '専門家が計算した暖房負荷(kW)'],
  'falls bekannt': ['if known', 'si connue', 'わかる場合'],
  '… gerechnet bei Außentemperatur (°C)': ['… calculated at outdoor temperature (°C)', '… calculée à la température extérieure (°C)', '… 計算時の外気温(°C)'],
  'wie Norm': ['same as design', 'comme la base', '設計値と同じ'],
  '… und Innentemperatur (°C)': ['… and indoor temperature (°C)', '… et à la température intérieure (°C)', '… 計算時の室温(°C)'],
  'Die Analyse vergleicht die gemessene mit der berechneten Heizlast. Bis 15 % Abweichung gilt als passend.': ['The analysis compares the measured with the calculated heat load. A deviation of up to 15% counts as a match.', 'L’analyse compare la charge mesurée à la charge calculée. Un écart jusqu’à 15 % est considéré comme concordant.', '測定した暖房負荷と計算値を比較します。15%以内の差は一致とみなします。'],
  'Bewertung': ['Evaluation', 'Évaluation', '評価'],
  'Komfort-Toleranz (K)': ['Comfort tolerance (K)', 'Tolérance de confort (K)', '快適度の許容差(K)'],
  'Raum gilt als warm genug bis so weit unter Soll.': ['A room counts as warm enough down to this much below the target.', 'La pièce est considérée comme assez chaude jusqu’à cet écart sous la consigne.', '目標温度をこの値まで下回っても、十分暖かいとみなします。'],
  'Größter Schritt je Änderung (K)': ['Largest step per change (K)', 'Plus grand pas par modification (K)', '1回の変更の最大幅(K)'],
  'Noch keine Räume. Lege sie unter {b} an.': ['No rooms yet. Create them under {b}.', 'Aucune pièce. Créez-les sous {b}.', 'まだ部屋がありません。「{b}」で作成してください。'],
  '{n} neue Räume bekommen ihren Steckbrief nach dem Speichern.': ['{n} new rooms get their profile after saving.', '{n} nouvelles pièces recevront leur fiche après l’enregistrement.', '新しい{n}部屋の詳細設定は保存後に表示されます。'],
  'Pro Raum: wie er beheizt und geregelt wird. Räume mit „In Berechnung“ bestimmen die Heizkurve.': ['For each room: how it is heated and controlled. Rooms with “In calculation” determine the heating curve.', 'Pour chaque pièce : comment elle est chauffée et réglée. Les pièces « Dans le calcul » déterminent la courbe de chauffe.', '部屋ごとの暖房と制御の方法。「計算対象」の部屋が暖房カーブを決めます。'],
  'Temperatursensor': ['Temperature sensor', 'Capteur de température', '温度センサー'],
  'Feuchtesensor': ['Humidity sensor', 'Capteur d’humidité', '湿度センサー'],
  'Raumart': ['Room type', 'Type de pièce', '部屋の種類'],
  'Gruppe': ['Group', 'Groupe', 'グループ'],
  'z. B. Schlafbereich': ['e.g. sleeping area', 'p. ex. espace nuit', '例: 寝室エリア'],
  'Heizfläche': ['Heating surface', 'Surface chauffante', '放熱器'],
  'Regelung': ['Control', 'Régulation', '制御'],
  'Solltemperatur (°C)': ['Target temperature (°C)', 'Température de consigne (°C)', '目標温度(°C)'],
  'Mit Feuchte wird Lüften sicherer erkannt.': ['With humidity, airing is detected more reliably.', 'Avec l’humidité, l’aération est détectée plus sûrement.', '湿度があると換気をより確実に検出できます。'],
  'Nur beheizte Räume mit Temperatursensor zählen. Auch als Schalter in Home Assistant.': ['Only heated rooms with a temperature sensor count. Also available as a switch in Home Assistant.', 'Seules les pièces chauffées avec capteur de température comptent. Aussi disponible comme interrupteur dans Home Assistant.', '温度センサーのある暖房中の部屋のみが対象です。Home Assistantのスイッチとしても使えます。'],
  'Thermostat (climate)': ['Thermostat (climate)', 'Thermostat (climate)', 'サーモスタット (climate)'],
  'Das Soll wird dann vom Thermostat gelesen.': ['The target is then read from the thermostat.', 'La consigne est alors lue sur le thermostat.', '目標温度はサーモスタットから読み取ります。'],
  'Shelly TRV: wird zum Thermostat automatisch gesucht.': ['Shelly TRV: found automatically for the thermostat.', 'Shelly TRV : recherchée automatiquement d’après le thermostat.', 'Shelly TRV: サーモスタットに合わせて自動的に検索します。'],
  'Gefunden: {e}': ['Found: {e}', 'Trouvé : {e}', '検出: {e}'],
  'übernehmen': ['use', 'utiliser', '使用する'],
  'RTL-Ventil': ['RTL valve', 'Vanne RTL', 'RTLバルブ'],
  'Eingestellte Stufe am RTL': ['Level set on the RTL', 'Niveau réglé sur la RTL', 'RTLの設定段階'],
  'Nur von Hand verstellbar. Bitte nach jeder Änderung hier eintragen.': ['Can only be adjusted by hand. Please enter it here after every change.', 'Réglable uniquement à la main. Merci de l’indiquer ici après chaque modification.', '手動でのみ調整できます。変更するたびにここへ入力してください。'],
  'Lüfter': ['Fan', 'Ventilateur', 'ファン'],
  'Lüfter-Entität': ['Fan entity', 'Entité du ventilateur', 'ファンのエンティティ'],
  'Fenster': ['Windows', 'Fenêtres', '窓'],
  'Türkontakte zu Nachbarräumen trägst du unter Türen ein.': ['Enter door contacts to neighbouring rooms under Doors.', 'Les contacts des portes vers les pièces voisines se renseignent sous Portes.', '隣の部屋とのドアセンサーは「ドア」で設定します。'],
  'Nachtabsenkung': ['Night setback', 'Abaissement nocturne', '夜間の温度低減'],
  'Raum wird nachts abgesenkt': ['Room temperature is lowered at night', 'La température est abaissée la nuit', '夜間に温度を下げる'],
  'Bei einer Wärmepumpe wird meist empfohlen, nicht abzusenken: das Wiederaufheizen braucht höhere Vorlauftemperaturen. Abgesenkte Stunden und die Aufheizzeit danach zählen nicht.': ['With a heat pump it is usually recommended not to lower the temperature: reheating needs higher flow temperatures. Setback hours and the reheating time afterwards do not count.', 'Avec une pompe à chaleur, il est généralement conseillé de ne pas abaisser : la remontée exige des températures de départ plus élevées. Les heures d’abaissement et la remontée qui suit ne comptent pas.', 'ヒートポンプでは通常、温度を下げないことが推奨されます。再加熱に高い送水温度が必要になるためです。低減中の時間とその後の再加熱時間は数えません。'],
  'Beginn': ['Start', 'Début', '開始'],
  'Ende': ['End', 'Fin', '終了'],
  'Absenktemperatur (°C)': ['Setback temperature (°C)', 'Température d’abaissement (°C)', '低減時の温度(°C)'],
  'Zusatzheizung im Raum (Schalter, Leistung oder Kontakt)': ['Additional heating in the room (switch, power or contact)', 'Chauffage d’appoint dans la pièce (interrupteur, puissance ou contact)', '部屋の補助暖房(スイッチ、電力、接点)'],
  'Für die Heizlast (optional)': ['For the heat load (optional)', 'Pour la charge de chauffage (facultatif)', '暖房負荷用(任意)'],
  'Sonnenseite (Fenster nach Ost, Süd oder West)': ['Sunny side (windows facing east, south or west)', 'Côté ensoleillé (fenêtres à l’est, au sud ou à l’ouest)', '日当たりのよい側(東・南・西向きの窓)'],
  'Länge der Außenwände (m)': ['Length of the exterior walls (m)', 'Longueur des murs extérieurs (m)', '外壁の長さ(m)'],
  'Raumheizlast laut Energieberater (W)': ['Room heat load according to the energy consultant (W)', 'Charge de la pièce selon le conseiller énergie (W)', '専門家による部屋の暖房負荷(W)'],
  'Lüften-Erkennung: Empfindlichkeit': ['Airing detection: sensitivity', 'Détection de l’aération : sensibilité', '換気検出の感度'],
  '1 = normal. Höher heißt seltener erkannt. Steigt automatisch, wenn du „war kein Lüften“ meldest.': ['1 = normal. Higher means detected less often. Increases automatically when you report “was not airing”.', '1 = normal. Plus élevé signifie détecté moins souvent. Augmente automatiquement quand vous signalez « pas une aération ».', '1 = 標準。大きいほど検出されにくくなります。「換気ではない」と報告すると自動的に上がります。'],
  'Offene Türen verbinden Räume zu einer Zone: die Wärme verteilt sich, die Analyse rechnet die Räume dann gemeinsam. Nebeneinanderliegende Räume werden aus dem Grundriss vorgeschlagen. Treppenhäuser und Durchgänge zwischen Etagen kannst du unten ergänzen.': ['Open doors join rooms into a zone: the heat spreads and the analysis treats the rooms together. Adjacent rooms are suggested from the floor plan. You can add stairwells and passages between floors below.', 'Les portes ouvertes réunissent des pièces en une zone : la chaleur se répartit et l’analyse calcule ces pièces ensemble. Les pièces voisines sont proposées d’après le plan. Vous pouvez ajouter ci-dessous les cages d’escalier et passages entre étages.', '開いたドアは部屋を1つのゾーンにつなぎます。熱が広がるため、分析ではまとめて計算します。隣り合う部屋は間取り図から提案されます。階段室やフロア間の通路は下で追加できます。'],
  'Keine benachbarten Räume gefunden.': ['No adjacent rooms found.', 'Aucune pièce voisine trouvée.', '隣り合う部屋が見つかりません。'],
  'Tür ist': ['Door is', 'La porte est', 'ドアの状態'],
  '– keine Tür / unbekannt –': ['– no door / unknown –', '– pas de porte / inconnu –', '– ドアなし / 不明 –'],
  'Verbindung ergänzen': ['Add connection', 'Ajouter une liaison', 'つながりを追加'],
  'Raum A': ['Room A', 'Pièce A', '部屋A'],
  'Raum B': ['Room B', 'Pièce B', '部屋B'],
  'Hinzufügen': ['Add', 'Ajouter', '追加'],
  'Türkontakt: Die Räume gelten als verbunden, wenn die Tür in den letzten Tagen überwiegend offen war.': ['Door contact: the rooms count as connected if the door has been open most of the time in recent days.', 'Contact de porte : les pièces sont considérées comme reliées si la porte a été ouverte la plupart du temps ces derniers jours.', 'ドアセンサー: ここ数日ドアが主に開いていた場合、部屋はつながっているとみなします。'],
  'Grundriss im Dashboard-Editor': ['Floor plan in the dashboard editor', 'Plan dans l’éditeur du tableau de bord', 'ダッシュボードエディターの間取り図'],
  'Haus, Etagen und Räume bearbeitest du wie gewohnt: Dashboard bearbeiten, diese Karte bearbeiten. Der Grundriss wird danach automatisch in die Integration übernommen.': ['Edit house, floors and rooms as usual: edit the dashboard, edit this card. The floor plan is then adopted by the integration automatically.', 'Modifiez la maison, les étages et les pièces comme d’habitude : modifier le tableau de bord, modifier cette carte. Le plan est ensuite repris automatiquement par l’intégration.', '家、フロア、部屋は通常どおり、ダッシュボードとこのカードの編集で変更します。間取り図はその後自動的に統合へ取り込まれます。'],
  'Haus, Etagen und Räume wie gewohnt bearbeiten. Gespeichert wird in der Integration, nicht in der Kartenkonfiguration.': ['Edit house, floors and rooms as usual. They are saved in the integration, not in the card configuration.', 'Modifiez la maison, les étages et les pièces comme d’habitude. L’enregistrement se fait dans l’intégration, pas dans la configuration de la carte.', '家、フロア、部屋を通常どおり編集してください。カードの設定ではなく統合に保存されます。'],
  'Die Karte sucht passende Entitäten in deinem Home Assistant: nach Bereich, Name und Geräteklasse. Nur leere Felder werden vorgeschlagen. Häkchen setzen und übernehmen, danach speichern.': ['The card searches your Home Assistant for matching entities by area, name and device class. Only empty fields get suggestions. Tick and apply them, then save.', 'La carte recherche les entités adaptées dans votre Home Assistant : par zone, nom et classe d’appareil. Seuls les champs vides reçoivent des propositions. Cochez, appliquez, puis enregistrez.', 'Home Assistant内のエンティティをエリア、名前、デバイスクラスで検索します。提案は空の項目のみです。チェックを入れて適用し、その後保存してください。'],
  'Gefunden': ['Found', 'Trouvé', '検出結果'],
  'Kein HeishaMon gefunden.': ['No HeishaMon found.', 'Aucun HeishaMon trouvé.', 'HeishaMonが見つかりません。'],
  '{t} Temperatur-, {h} Feuchte-, {c} Kontakt- und {k} Thermostat-Entitäten.': ['{t} temperature, {h} humidity, {c} contact and {k} thermostat entities.', 'Entités : {t} température, {h} humidité, {c} contact et {k} thermostat.', 'エンティティ: 温度{t}、湿度{h}、開閉{c}、サーモスタット{k}。'],
  'Keine neuen Vorschläge. Alles Erkennbare ist bereits eingetragen.': ['No new suggestions. Everything detectable is already entered.', 'Pas de nouvelle proposition. Tout ce qui est détectable est déjà renseigné.', '新しい提案はありません。検出できるものはすべて入力済みです。'],
  'Vorschläge': ['Suggestions', 'Propositions', '提案'],
  'Ausgewählte übernehmen': ['Apply selected', 'Appliquer la sélection', '選択したものを適用'],
  'Neu suchen': ['Search again', 'Relancer la recherche', '再検索'],
  'Vorschläge übernommen. Bitte speichern.': ['Suggestions applied. Please save.', 'Propositions appliquées. Veuillez enregistrer.', '提案を適用しました。保存してください。'],
  'Noch keine Auswertung vorhanden.': ['No analysis available yet.', 'Pas encore d’analyse disponible.', '分析結果はまだありません。'],
  'gemeldet': ['reported', 'signalé', '報告済み'],
  'Fehler': ['Error', 'Erreur', 'エラー'],
  '{r} bestimmt die Heizkurve allein. Ohne diesen Engpass könnte der Vorlauf bei {t} °C um etwa {k} K niedriger sein (größere Heizfläche, Lüfter oder hydraulischer Abgleich).': ['{r} alone determines the heating curve. Without this bottleneck the flow temperature at {t} °C could be about {k} K lower (larger heating surface, fan or hydraulic balancing).', '{r} détermine à elle seule la courbe de chauffe. Sans ce goulot, la température de départ à {t} °C pourrait être plus basse d’environ {k} K (surface chauffante plus grande, ventilateur ou équilibrage hydraulique).', '暖房カーブは「{r}」だけで決まっています。この制約がなければ、外気{t} °Cでの送水温度を約{k} K下げられます(放熱器の拡大、ファン、流量調整など)。'],
  'Hydraulischen Abgleich prüfen: Ventile in {a} sind fast immer ganz offen, in {b} stark gedrosselt.': ['Check the hydraulic balancing: valves in {a} are almost always fully open, in {b} heavily throttled.', 'Vérifiez l’équilibrage hydraulique : les vannes de {a} sont presque toujours grandes ouvertes, celles de {b} fortement fermées.', '流量バランスを確認してください: {a}のバルブはほぼ常に全開、{b}のバルブは大きく絞られています。'],
  'Der Außenfühler der Wärmepumpe (TOP14) weicht im Mittel um {k} K vom Gebäudefühler ab. Die Kurve der WP richtet sich nach TOP14.': ['The heat pump’s outdoor sensor (TOP14) deviates from the building sensor by {k} K on average. The heat pump’s curve follows TOP14.', 'La sonde extérieure de la pompe à chaleur (TOP14) s’écarte en moyenne de {k} K de celle du bâtiment. La courbe de la PAC suit TOP14.', 'ヒートポンプの外気温センサー(TOP14)は建物のセンサーと平均{k} Kずれています。カーブはTOP14に従います。'],
  'In {r} wird oft gelüftet. Mehr als die Hälfte der Stunden zählt nicht. Prüfe unter Lüften, ob die Erkennung stimmt.': ['{r} is aired often. More than half of the hours do not count. Check under Airing whether the detection is right.', '{r} : aération fréquente. Plus de la moitié des heures ne comptent pas. Vérifiez sous Aération si la détection est juste.', '「{r}」は換気が多く、半分以上の時間が対象外です。「換気」で検出が正しいか確認してください。'],
  'Die Heizkurve kann gesenkt werden.': ['The heating curve can be lowered.', 'La courbe de chauffe peut être abaissée.', '暖房カーブを下げられます。'],
  'Die Heizkurve kann angehoben werden.': ['The heating curve can be raised.', 'La courbe de chauffe peut être relevée.', '暖房カーブを上げられます。'],
  'Empfohlen ist, in Schritten von höchstens 2 K zu ändern und dann zu beobachten.': ['It is recommended to change it in steps of at most 2 K and then observe.', 'Il est conseillé de la modifier par pas de 2 K au maximum, puis d’observer.', '1回の変更は最大2 Kとし、その後様子を見ることをお勧めします。'],
  'Seit der letzten Kurvenänderung am {t} läuft die Beobachtung. Die Räume brauchen Zeit, sich einzuschwingen.': ['Observation has been running since the last curve change on {t}. The rooms need time to settle.', 'L’observation est en cours depuis la dernière modification de la courbe le {t}. Les pièces ont besoin de temps pour se stabiliser.', '{t}の前回のカーブ変更以降、観察中です。部屋が安定するまで時間がかかります。'],
  'Die aktuelle Kurve passt: alle Räume in Berechnung erreichen ihr Soll, ohne dass der Vorlauf höher als nötig ist.': ['The current curve fits: all rooms in the calculation reach their target without the flow temperature being higher than necessary.', 'La courbe actuelle convient : toutes les pièces du calcul atteignent leur consigne sans que le départ soit plus chaud que nécessaire.', '現在のカーブは適切です。計算対象のすべての部屋が、必要以上の送水温度なしで目標に達しています。'],
  'Bitte in den Einstellungen Haus, Räume und Wärmepumpe einrichten.': ['Please set up house, rooms and heat pump in the settings.', 'Veuillez configurer la maison, les pièces et la pompe à chaleur dans les paramètres.', '設定で家、部屋、ヒートポンプを設定してください。'],
  'Die Analyse sammelt noch Daten.': ['The analysis is still collecting data.', 'L’analyse collecte encore des données.', '分析用のデータを収集中です。'],
  'Aktuelle Kurve': ['Current curve', 'Courbe actuelle', '現在のカーブ'],
  'aktuelle Kurve': ['current curve', 'courbe actuelle', '現在のカーブ'],
  'Vorlauf bei kalt / warm (TOP29/TOP30 inkl. Verschiebung)': ['Flow when cold / warm (TOP29/TOP30 incl. shift)', 'Départ par temps froid / doux (TOP29/TOP30, décalage compris)', '寒冷時 / 温暖時の送水温度(TOP29/TOP30、シフト込み)'],
  'Empfehlung': ['Recommendation', 'Recommandation', '推奨'],
  'bei {t} °C außen': ['at {t} °C outside', 'à {t} °C extérieur', '外気{t} °C時'],
  'Nächster Schritt': ['Next step', 'Prochaine étape', '次のステップ'],
  'nächster Schritt': ['next step', 'prochaine étape', '次のステップ'],
  'höchstens 2 K je Änderung': ['at most 2 K per change', '2 K maximum par modification', '1回の変更は最大2 K'],
  'Kritischer Raum': ['Critical room', 'Pièce critique', '基準となる部屋'],
  'bestimmt den nötigen Vorlauf': ['determines the flow needed', 'détermine le départ requis', '必要な送水温度を決めます'],
  'Komfort': ['Comfort', 'Confort', '快適度'],
  'Stunden im Soll, aktuelle Kurve': ['hours on target, current curve', 'heures à la consigne, courbe actuelle', '目標内の時間、現在のカーブ'],
  'Sicherheit': ['Confidence', 'Fiabilité', '信頼度'],
  'Güte des Raummodells': ['quality of the room model', 'qualité du modèle de pièce', '部屋モデルの品質'],
  'Heizgrenze': ['Heating limit', 'Limite de chauffe', '暖房停止温度'],
  'Vorschlag, aktuell {t} °C (TOP77)': ['suggestion, currently {t} °C (TOP77)', 'proposition, actuellement {t} °C (TOP77)', '提案、現在{t} °C (TOP77)'],
  'Hinweise': ['Notes', 'Remarques', 'ヒント'],
  'Datenbasis: {h} Stunden seit {d}. Dämpfung der Außentemperatur: {t} h. Spreizung: {k} K.': ['Data basis: {h} hours since {d}. Outdoor temperature damping: {t} h. Temperature spread: {k} K.', 'Base de données : {h} heures depuis le {d}. Amortissement de la température extérieure : {t} h. Écart départ/retour : {k} K.', 'データ: {d}以降{h}時間分。外気温の平滑化: {t}時間。送水と戻りの温度差: {k} K。'],
  'Sonne auf dem Außenfühler in {h} Stunden erkannt und ersetzt.': ['Sun on the outdoor sensor detected and replaced in {h} hours.', 'Soleil sur la sonde extérieure détecté et corrigé pendant {h} heures.', '外気温センサーへの直射日光を{h}時間分検出し、補正しました。'],
  '{a} °C bei {b} °C': ['{a} °C at {b} °C', '{a} °C à {b} °C', '外気{b} °Cで{a} °C'],
  '(hochgerechnet)': ['(extrapolated)', '(extrapolé)', '(外挿)'],
  'Bedarf (Raummodell), rot = kritischer Raum': ['Demand (room model), red = critical room', 'Besoin (modèle de pièce), rouge = pièce critique', '必要量(部屋モデル)、赤 = 基準となる部屋'],
  'Tag: Vorlauf {a} °C bei {b} °C, Raum {c} °C': ['Day: flow {a} °C at {b} °C, room {c} °C', 'Jour : départ {a} °C à {b} °C, pièce {c} °C', '日: 送水{a} °C、外気{b} °C、室温{c} °C'],
  'gemessene Tage': ['measured days', 'jours mesurés', '測定した日'],
  'Außentemperatur °C': ['Outdoor temperature °C', 'Température extérieure °C', '外気温 °C'],
  'Vorlauf °C': ['Flow °C', 'Départ °C', '送水温度 °C'],
  'Kurve': ['Curve', 'Courbe', 'カーブ'],
  'Aktuell': ['Current', 'Actuelle', '現在'],
  'aktuell {a} °C, Vorschlag {b} °C': ['currently {a} °C, suggestion {b} °C', 'actuellement {a} °C, proposition {b} °C', '現在{a} °C、提案{b} °C'],
  'Letzte Änderung': ['Last change', 'Dernière modification', '最終変更'],
  'So einstellen (HeishaMon): TOP29 = Vorlauf bei kalt, TOP30 = Vorlauf bei warm, TOP31/TOP32 = Außentemperaturen der Eckpunkte, Verschiebung TOP27 auf 0. Die Empfehlung enthält 0,5 K Reserve. Die Integration schreibt noch nichts in die Wärmepumpe.': ['How to set it (HeishaMon): TOP29 = flow when cold, TOP30 = flow when warm, TOP31/TOP32 = outdoor temperatures of the end points, shift TOP27 to 0. The recommendation includes a 0.5 K reserve. The integration does not write anything to the heat pump yet.', 'Réglage (HeishaMon) : TOP29 = départ par temps froid, TOP30 = départ par temps doux, TOP31/TOP32 = températures extérieures des points extrêmes, décalage TOP27 à 0. La recommandation comprend une réserve de 0,5 K. L’intégration n’écrit encore rien dans la pompe à chaleur.', '設定方法(HeishaMon): TOP29 = 寒冷時の送水温度、TOP30 = 温暖時の送水温度、TOP31/TOP32 = 両端の外気温、シフトTOP27は0。推奨値には0.5 Kの余裕が含まれます。統合はまだヒートポンプに何も書き込みません。'],
  'Ist / Soll': ['Actual / target', 'Réel / consigne', '現在 / 目標'],
  'Modell': ['Model', 'Modèle', 'モデル'],
  'Ventil': ['Valve', 'Vanne', 'バルブ'],
  'Zone mit offenen Türen': ['Zone with open doors', 'Zone avec portes ouvertes', '開いたドアのゾーン'],
  'Gültig {h} h. Nicht gezählt: {x}': ['Valid {h} h. Not counted: {x}', 'Valides {h} h. Non comptées : {x}', '有効 {h} 時間。対象外: {x}'],
  'Noch keine Kurvenzeiträume mit gültigen Stunden.': ['No curve periods with valid hours yet.', 'Pas encore de période de courbe avec des heures valides.', '有効な時間のあるカーブ期間はまだありません。'],
  'Jede Kurve, die aktiv war, mit ihren Kennzahlen. Am besten ist die niedrigste Kurve, bei der mindestens 95 % der Raumstunden im Soll lagen.': ['Every curve that was active, with its key figures. The best is the lowest curve with at least 95% of the room hours on target.', 'Chaque courbe utilisée, avec ses chiffres clés. La meilleure est la plus basse avec au moins 95 % des heures à la consigne.', 'これまでに使用した各カーブとその指標。最良なのは、部屋の時間の95%以上が目標内だった最も低いカーブです。'],
  'Zeitraum': ['Period', 'Période', '期間'],
  'Stunden': ['Hours', 'Heures', '時間'],
  'Unterversorgung': ['Underheating', 'Sous-chauffage', '暖房不足'],
  'Vorlauf bei 0 °C': ['Flow at 0 °C', 'Départ à 0 °C', '0 °Cでの送水温度'],
  'Starts/Tag': ['Starts/day', 'Démarrages/jour', '起動回数/日'],
  'beste bisher': ['best so far', 'meilleure jusqu’ici', 'これまでで最良'],
  'Fairer Vergleich in gleichen Außentemperaturen ({t}): aktuelle Kurve {a} %, beste Kurve {b} % im Soll.': ['Fair comparison at the same outdoor temperatures ({t}): current curve {a}%, best curve {b}% on target.', 'Comparaison équitable à températures extérieures égales ({t}) : courbe actuelle {a} %, meilleure courbe {b} % à la consigne.', '同じ外気温での公平な比較({t}): 目標内は現在のカーブ{a}%、最良のカーブ{b}%。'],
  'Heizlast: sammelt Daten': ['Heat load: collecting data', 'Charge de chauffage : collecte de données', '暖房負荷: データ収集中'],
  'Gültige Tage: {n} von mindestens 10. Ausgeschlossen: {x}. Benötigt wird die Wärmeleistung der WP (TOP15) und Tage mit unterschiedlicher Außentemperatur.': ['Valid days: {n} of at least 10. Excluded: {x}. The heat output of the heat pump (TOP15) and days with different outdoor temperatures are needed.', 'Jours valides : {n} sur au moins 10. Exclus : {x}. Il faut la puissance thermique de la PAC (TOP15) et des jours à températures extérieures différentes.', '有効な日数: {n}日(10日以上必要)。除外: {x}。ヒートポンプの暖房出力(TOP15)と、外気温の異なる日が必要です。'],
  '{t} °C außen: {p} kW': ['{t} °C outside: {p} kW', '{t} °C extérieur : {p} kW', '外気{t} °C: {p} kW'],
  'bei {a} °C außen, {b} °C innen': ['at {a} °C outside, {b} °C inside', 'à {a} °C extérieur, {b} °C intérieur', '外気{a} °C、室内{b} °C時'],
  'mit inneren Gewinnen': ['with internal gains', 'avec apports internes', '内部発熱を含む'],
  'Gewinne {p} W': ['gains {p} W', 'apports {p} W', '発熱 {p} W'],
  'Wärmeverlust': ['Heat loss', 'Déperdition', '熱損失'],
  'Bestimmtheit R² {n}': ['coefficient R² {n}', 'coefficient R² {n}', '決定係数 R² {n}'],
  'Spezifisch': ['Specific', 'Spécifique', '面積あたり'],
  '{n} m² beheizt': ['{n} m² heated', '{n} m² chauffés', '暖房面積 {n} m²'],
  'ab hier heizt das Haus von allein': ['from here the house heats itself', 'au-delà, la maison se chauffe seule', 'これ以上では暖房不要'],
  'der Heizlast, Bivalenzpunkt {t} °C': ['of the heat load, bivalence point {t} °C', 'de la charge, point de bivalence {t} °C', '暖房負荷比、バイバレント点 {t} °C'],
  'Gemessen deutlich niedriger als berechnet': ['Measured clearly lower than calculated', 'Mesure nettement inférieure au calcul', '測定値は計算値より明らかに低い'],
  'Gemessen passt zur Berechnung (±15 %)': ['Measured matches the calculation (±15%)', 'Mesure conforme au calcul (±15 %)', '測定値は計算値と一致(±15%)'],
  'Gemessen deutlich höher als berechnet': ['Measured clearly higher than calculated', 'Mesure nettement supérieure au calcul', '測定値は計算値より明らかに高い'],
  'Vergleich mit dem Energieberater': ['Comparison with the energy consultant', 'Comparaison avec le conseiller énergie', '専門家の計算との比較'],
  '{a} kW gemessen, {b} kW laut Berechnung unter gleichen Bedingungen ({c} %).': ['{a} kW measured, {b} kW calculated under the same conditions ({c}%).', '{a} kW mesurés, {b} kW selon le calcul dans les mêmes conditions ({c} %).', '測定{a} kW、同条件での計算{b} kW({c}%)。'],
  'Energiesignatur': ['Energy signature', 'Signature énergétique', 'エネルギーシグネチャ'],
  'Temperaturdifferenz innen − außen (K)': ['Temperature difference inside − outside (K)', 'Différence intérieur − extérieur (K)', '室内外の温度差(K)'],
  'Heizleistung kW': ['Heat output kW', 'Puissance de chauffe kW', '暖房出力 kW'],
  'Tageswerte': ['Daily values', 'Valeurs journalières', '日別の値'],
  'Gerade P = H·ΔT − Gewinne': ['Line P = H·ΔT − gains', 'Droite P = H·ΔT − apports', '直線 P = H·ΔT − 内部発熱'],
  'Anteil Heizlast': ['Share of heat load', 'Part de la charge', '暖房負荷の割合'],
  'Quelle': ['Source', 'Source', '出典'],
  'grob geschätzt {p} W': ['rough estimate {p} W', 'estimation grossière {p} W', '概算 {p} W'],
  'Energieberater': ['Energy consultant', 'Conseiller énergie', '専門家'],
  'grob nach Außenwand und Fläche': ['rough, by exterior wall and area', 'approximatif, selon murs extérieurs et surface', '外壁と面積による概算'],
  'Noch kein Lüften erkannt. Erkannt wird ein schneller Temperaturabfall, möglichst zusammen mit trockenerer Luft.': ['No airing detected yet. A quick temperature drop is detected, ideally together with drier air.', 'Aucune aération détectée. La détection repose sur une chute rapide de température, si possible avec un air plus sec.', '換気はまだ検出されていません。急な温度低下を、できれば空気の乾燥と合わせて検出します。'],
  'Lüften ohne Fensterkontakt wird an einem schnellen Temperaturabfall erkannt, bestätigt durch fallende absolute Feuchte. Diese Stunden zählen nicht für die Heizkurve. Ist eine Erkennung falsch, melde sie: die Erkennung wird für diesen Raum zurückhaltender.': ['Airing without a window contact is detected by a quick temperature drop, confirmed by falling absolute humidity. These hours do not count for the heating curve. If a detection is wrong, report it: detection becomes more cautious for this room.', 'L’aération sans contact de fenêtre est détectée par une chute rapide de température, confirmée par la baisse de l’humidité absolue. Ces heures ne comptent pas pour la courbe de chauffe. Si une détection est fausse, signalez-la : la détection devient plus prudente pour cette pièce.', '窓センサーがない場合、換気は急な温度低下で検出し、絶対湿度の低下で確認します。この時間は暖房カーブの計算に含めません。誤検出は報告してください。その部屋の検出が控えめになります。'],
  '{n} pro Tag': ['{n} per day', '{n} par jour', '1日{n}回'],
  'meist um {t}': ['mostly at {t}', 'le plus souvent vers {t}', '主に{t}ごろ'],
  'Keine Ereignisse.': ['No events.', 'Aucun événement.', 'イベントはありません。'],
  'Dauer': ['Duration', 'Durée', '継続時間'],
  'Abfall': ['Drop', 'Chute', '低下'],
  'bestätigt': ['confirmed', 'confirmée', '確認済み'],
  'war kein Lüften': ['was not airing', 'pas une aération', '換気ではない'],
  'Haus, Räume, Türen und Wärmepumpe werden in der Integration gespeichert. Bearbeiten: in der Karte das Menü öffnen und {b} wählen.': ['House, rooms, doors and heat pump are stored in the integration. To edit: open the menu in the card and choose {b}.', 'La maison, les pièces, les portes et la pompe à chaleur sont enregistrées dans l’intégration. Pour modifier : ouvrez le menu de la carte et choisissez {b}.', '家、部屋、ドア、ヒートポンプは統合に保存されます。編集するには、カードのメニューを開いて「{b}」を選びます。'],
  'Diese Kartenkonfiguration enthält noch einen eigenen Grundriss.': ['This card configuration still contains its own floor plan.', 'Cette configuration de carte contient encore son propre plan.', 'このカードの設定にはまだ独自の間取り図が含まれています。'],
  'Öffne in der Karte die Einstellungen und speichere: der Grundriss wird in die Integration übernommen. Danach kann er hier entfernt werden.': ['Open the settings in the card and save: the floor plan is adopted by the integration. It can then be removed here.', 'Ouvrez les paramètres dans la carte et enregistrez : le plan est repris par l’intégration. Il peut ensuite être supprimé ici.', 'カードで設定を開いて保存すると、間取り図が統合に取り込まれます。その後、ここから削除できます。'],
  '3D-Haus mit Raumklima, Einstellungen und Heizkurvenanalyse (Integration room_climate)': ['3D house with room climate, settings and heating curve analysis (room_climate integration)', 'Maison 3D avec climat des pièces, paramètres et analyse de la courbe de chauffe (intégration room_climate)', '室内環境、設定、暖房カーブ分析を備えた3Dの家(統合 room_climate)'],
  'Flur': ['Hallway', 'Couloir', '廊下'],
  'Treppenhaus': ['Stairwell', 'Cage d’escalier', '階段室'],
  'Bad': ['Bathroom', 'Salle de bains', '浴室'],
  'Küche': ['Kitchen', 'Cuisine', 'キッチン'],
  'Abstellraum': ['Storage room', 'Débarras', '納戸'],
  'Garage': ['Garage', 'Garage', 'ガレージ'],
  'Carport': ['Carport', 'Abri voiture', 'カーポート'],
  'Anbau': ['Extension', 'Annexe', '増築部'],
  'Feuchte': ['Humidity', 'Humidité', '湿度'],
  'Wärmepumpe': ['Heat pump', 'Pompe à chaleur', 'ヒートポンプ'],
  'Fenster offen': ['Window open', 'Fenêtre ouverte', '窓が開いています'],
  'Etage': ['Floor', 'Étage', '階'],
  'Räume': ['Rooms', 'Pièces', '部屋'],
  'Außentemperatur': ['Outdoor temperature', 'Température extérieure', '外気温'],
  'Temperatur': ['Temperature', 'Température', '温度'],
  'Luftfeuchtigkeit': ['Humidity', 'Humidité', '湿度'],
  'Titel (optional)': ['Title (optional)', 'Titre (facultatif)', 'タイトル(任意)'],
  'Grundriss': ['Floor plan', 'Plan', '間取り図'],
  'entfernen': ['remove', 'supprimer', '削除'],
});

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
  get setup() { return T('Einrichtung fehlt'); },
  get collecting() { return T('Sammelt Daten'); },
  get ready() { return T('Empfehlung bereit'); },
  get test_running() { return T('Test läuft'); },
  get ok() { return T('Kurve passt'); }
};
const RC_MISSING = {
  get rooms() { return T('Es sind noch keine Räume angelegt.'); },
  get room_models() { return T('Für den kritischen Raum gibt es noch kein Raummodell (zu wenige gültige Heiztage).'); },
  get days() { return T('Noch zu wenige gültige Tage (mindestens 7).'); },
  get outdoor_span() { return T('Die Außentemperatur hat noch zu wenig geschwankt (mindestens 5 K).'); },
  get curve() { return T('Die Heizkurve der Wärmepumpe ist nicht lesbar (HeishaMon TOP29 bis TOP32).'); }
};
const RC_REASONS = {
  get not_heating() { return T('nicht geheizt'); }, get dhw_defrost() { return T('Warmwasser/Abtauen'); }, get settling() { return T('Einschwingen'); }, get window() { return T('Fenster offen'); },
  get ventilation() { return T('Lüften erkannt'); }, get ventilation_continuous() { return T('Dauerlüften'); }, get setback() { return T('Absenkung'); },
  get target_change() { return T('Solländerung'); }, get extra_heat() { return T('Zusatzheizung'); }, get sun() { return T('Sonne'); }, get no_data() { return T('keine Daten'); }
};
const RC_STATE_COLOR = { ok: 0x2ecc71, too_cold: 0x2f6bff, too_warm: 0xe8a33d, critical: 0xe8582c, unknown: NO_VALUE };
const RC_STATE_LABEL = { get ok() { return T('passt'); }, get too_cold() { return T('zu kalt'); }, get too_warm() { return T('zu warm'); }, get critical() { return T('kritischer Raum'); }, get unknown() { return T('keine Daten'); } };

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
  return isFinite(n) ? n.toLocaleString(uiLang(), { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
}

function rcDate(ts) {
  if (!ts) return '–';
  const d = new Date(ts * 1000);
  return d.toLocaleDateString(uiLang(), { day: '2-digit', month: '2-digit' }) + ' ' +
    d.toLocaleTimeString(uiLang(), { hour: '2-digit', minute: '2-digit' });
}

function rcDay(ts) {
  if (!ts) return '–';
  return new Date(ts * 1000).toLocaleDateString(uiLang(), { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function rcCurveText(c) {
  if (!c) return '–';
  const text = T('{a} °C bei {b} °C, {c} °C bei {d} °C', {
    a: rcNum(c.flow_cold, 1), b: rcNum(c.outdoor_cold, 0), c: rcNum(c.flow_warm, 1), d: rcNum(c.outdoor_warm, 0)
  });
  return text + (c.shift ? T(', Verschiebung {k} K', { k: (c.shift > 0 ? '+' : '') + rcNum(c.shift, 0) }) : '');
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
    add('plant.outdoor_main', outs[0], T('Außenfühler: {e}', { e: this.name(outs[0] || '') }));
    if (outs[1]) add('plant.outdoor_compare', outs[1], T('Vergleichsfühler außen: {e}', { e: this.name(outs[1]) }));
    const pv = L.power.find((id) => /pv|solar|photovolt/.test(id));
    add('plant.pv_entity', pv, T('PV-Leistung: {e}', { e: this.name(pv || '') }));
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
      const label = (r.name || T('Raum')) + ': ';
      if (!r.temp_entity) {
        const t = this.best(r, L.temp.filter((x) => !x.startsWith('climate.')), usedT) ||
          this.best(r, L.temp.filter((x) => x.startsWith('climate.')), usedT);
        if (t) { usedT.add(t); add(base + '.temp_entity', t, label + T('Temperatur') + ' ' + this.name(t)); }
      }
      if (!r.hum_entity) {
        const h = this.best(r, L.hum, usedH);
        if (h) { usedH.add(h); add(base + '.hum_entity', h, label + T('Luftfeuchtigkeit') + ' ' + this.name(h)); }
      }
      if (!(r.contacts || []).length) {
        const cs = L.contact.filter((id) => !usedC.has(id) && this.matches(r, id) >= 1.5 && this.dclass(id) !== 'door');
        if (cs.length) out.push({ path: base + '.contacts', value: cs, text: label + T('Fensterkontakte') + ' ' + cs.map((c) => this.name(c)).join(', '), on: true });
      }
      const prof = model.rooms[r.id];
      if (prof && !prof.thermostat) {
        const c = this.best(r, L.climate);
        if (c) {
          add('rooms.' + r.id + '.thermostat', c, label + T('Thermostat') + ' ' + this.name(c));
          const v = this.valveFor(c);
          if (v && !prof.valve) add('rooms.' + r.id + '.valve', v, label + T('Ventilstellung') + ' ' + this.name(v));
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
      sec.innerHTML = '<div class="h3d-h">Room Climate &amp; Heating Curve by Lutarym</div><div class="rc-dstatus" id="rc-dstatus"></div>' +
        '<div class="h3d-modes"><button type="button" id="rc-open-analysis">' + T('Analyse') + '</button>' +
        '<button type="button" id="rc-open-settings">' + T('Einstellungen') + '</button></div>';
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
      b.title = T('Analyse der Heizkurve öffnen');
      b.textContent = T('Heizkurve');
      b.addEventListener('click', () => this.openOverlay('analysis'));
      tl.appendChild(b);
      const g = document.createElement('button');
      g.type = 'button';
      g.className = 'h3d-btn';
      g.id = 'rc-gear';
      g.title = T('Einstellungen Raumklima & Heizkurve');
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
      html = T('Die Integration „{name}“ ist nicht eingerichtet. Einstellungen, Geräte &amp; Dienste, Integration hinzufügen.', { name: 'Room Climate &amp; Heating Curve by Lutarym' });
    } else if (s.state === 'error') {
      html = T('Fehler: {e}', { e: esc(s.error || '') });
    } else if (s.state === 'init') {
      html = T('Verbinde …');
    } else {
      const a = s.analysis;
      const st = a ? (RC_STATUS[a.status] || a.status) : T('noch keine Auswertung');
      html = T('Status: {s}', { s: '<b>' + esc(st) + '</b>' });
      if (a && a.critical_room && a.rooms && a.rooms[a.critical_room]) html += '<br>' + T('Kritischer Raum: {r}', { r: esc(a.rooms[a.critical_room].name) });
      const rooms = s.model && Object.keys(s.model.rooms || {}).length;
      if (!rooms && this._legacy) html += '<br>' + T('Grundriss dieser Karte in den Einstellungen übernehmen.');
      else if (!rooms) html += '<br>' + T('Noch kein Haus angelegt: Einstellungen öffnen.');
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
      title = T('Integration nicht eingerichtet');
      text = T('Einstellungen, Geräte &amp; Dienste, Integration hinzufügen: „{name}“. Danach die Seite neu laden.', { name: 'Room Climate &amp; Heating Curve by Lutarym' });
    } else if (s.state === 'error') {
      title = T('Keine Verbindung zur Integration');
      text = esc(s.error || '');
    } else if (s.state === 'ok' && !rooms && !this._legacy) {
      title = T('Noch kein Haus angelegt');
      text = T('Dashboard bearbeiten, diese Karte bearbeiten: Haus, Etagen und Räume wie gewohnt im Editor anlegen. Der Grundriss wird automatisch übernommen.');
    } else if (s.state === 'ok' && a) {
      const miss = a.missing || [];
      if (miss.indexOf('curve') >= 0) {
        title = T('Heizkurve nicht lesbar');
        text = T('Unter Einstellungen, Anlage das HeishaMon-Gerät wählen.');
        btn = 'plant';
      } else if (a.rooms && !Object.keys(a.rooms).some((k) => a.rooms[k].in_calculation)) {
        title = T('Kein Raum in Berechnung');
        text = T('Unter Einstellungen, Räume einen Temperatursensor eintragen und „In Berechnung“ einschalten. Die Erkennung schlägt Sensoren vor.');
        btn = 'rooms';
      } else if (a.status === 'collecting') {
        let days = 0;
        Object.keys(a.rooms || {}).forEach((k) => {
          const r = a.rooms[k];
          if (r.in_calculation && r.model && r.model.days_used > days) days = r.model.days_used;
        });
        const h = (a.data && a.data.hours) || 0;
        title = T('Sammelt Daten');
        text = T('{d} von 7 gültigen Heiztagen, {h} Stunden Daten. Details unter Heizkurve.', { d: Math.min(days, 7), h: h });
      }
    }
    if (!title || !this.isAdmin()) btn = '';
    n.style.display = title ? '' : 'none';
    n.innerHTML = title ? '<b>' + title + '</b>' + text + (btn ? '<br><button type="button" class="h3d-btn" id="rc-note-btn">' + T('&#9881; Einstellungen öffnen') + '</button>' : '') : '';
    const nb = n.querySelector('#rc-note-btn');
    if (nb) nb.addEventListener('click', () => this.openOverlay('settings', btn));
  }

  /* ---------- Darstellung „Analyse“ im 3D-Modell ---------- */

  availableModes() {
    const base = super.availableModes();
    return this._rc && this._rc.analysis && this._rc.analysis.rooms ? base.concat([{ value: 'analysis', label: T('Analyse') }]) : base;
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
    if (r && r.deviation !== null && r.deviation !== undefined) out.push(T('{k} K zum Soll', { k: (r.deviation > 0 ? '+' : '') + rcNum(r.deviation, 1) }));
    if (r && !r.in_calculation) out.push(T('nicht in Berechnung'));
    return out;
  }

  buildLegend() {
    if (this.mode() !== 'analysis' || this.styleNow() === 'thermal') return super.buildLegend();
    const item = (color, text) =>
      '<div class="h3d-li"><span class="h3d-sw" style="background:' + toCss(color) + '"></span>' + esc(text) + '</div>';
    this.querySelector('#legend').innerHTML = Object.keys(RC_STATE_LABEL).map((k) => item(RC_STATE_COLOR[k], RC_STATE_LABEL[k])).join('') +
      item(0x5d6675, T('nicht in Berechnung')) +
      '<div class="h3d-li-note">' + T('Zustand gegenüber der Solltemperatur. Kritisch ist der Raum, der die Heizkurve bestimmt.') + '</div>';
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
      [T('Zustand'), RC_STATE_LABEL[r.state] || '–'],
      [T('Soll'), rcNum(r.target, 1) + ' °C'],
      [T('Komfort 7 Tage'), r.comfort_7d === null || r.comfort_7d === undefined ? '–' : rcNum(r.comfort_7d * 100, 0) + ' %'],
      [T('Vorlauf nötig bei −10 °C'), r.flow_needed && r.flow_needed['-10'] ? rcNum(r.flow_needed['-10'], 1) + ' °C' : '–'],
      [T('Raummodell'), m.quality ? ({ none: T('keins'), low: T('grob'), medium: T('mittel'), high: T('gut') }[m.quality] || m.quality) + ', ' + T('{n} Tage', { n: m.days_used || 0 }) : '–'],
      [T('In Berechnung'), r.in_calculation ? T('ja') : T('nein')]
    ];
    const html = '<div class="h3d-box h3d-rows" id="rc-roombox"><div class="h3d-h">' + T('Heizkurven-Analyse') + '</div>' +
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
      !window.confirm(T('Ungespeicherte Änderungen verwerfen?'))) return;
    this._ov.el.remove();
    this._ov = null;
  }

  _renderOverlay() {
    const ov = this._ov;
    if (!ov) return;
    const tabs = ov.kind === 'settings'
      ? [['plant', T('Anlage')], ['rooms', T('Räume')], ['doors', T('Türen')], ['plan', T('Grundriss')], ['discover', T('Erkennung')]]
      : [['overview', T('Übersicht')], ['curve', T('Heizkurve')], ['rooms', T('Räume')], ['periods', T('Kurvenvergleich')], ['load', T('Heizlast')], ['vent', T('Lüften')]];
    const body = ov.el.querySelector('.rc-body');
    const scroll = body ? body.scrollTop : 0;
    const keepPlan = ov.kind === 'settings' && ov.tab === 'plan' && ov.planEditor && body && body.contains(ov.planEditor);
    if (keepPlan) {
      ov.el.querySelector('.rc-foot').innerHTML = this._footHtml();
      this._bindFoot();
      return;
    }
    ov.el.innerHTML = '<div class="rc-win" role="dialog" aria-modal="true">' +
      '<div class="rc-head"><h2>' + (ov.kind === 'settings' ? T('Einstellungen') + ' Room Climate &amp; Heating Curve by Lutarym' : T('Analyse der Heizkurve')) + '</h2>' +
      '<button type="button" class="rc-b sec" id="rc-close" title="' + T('Schließen') + '">&#10005;</button></div>' +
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
      return '<span class="rc-msg">' + (a && a.updated ? T('Stand {t}.', { t: esc(new Date(a.updated).toLocaleString(uiLang())) }) + ' ' : '') +
        T('Die Empfehlung wird nicht automatisch in die Wärmepumpe geschrieben.') + '</span>' +
        (this.isAdmin() ? '<button type="button" class="rc-b sec" id="rc-refresh">' + T('Neu berechnen') + '</button>' : '');
    }
    return '<span class="rc-msg">' + esc(ov.msg || (ov.dirty ? T('Ungespeicherte Änderungen') : T('Alles gespeichert'))) + '</span>' +
      '<button type="button" class="rc-b sec" id="rc-cancel">' + T('Schließen') + '</button>' +
      '<button type="button" class="rc-b" id="rc-save"' + (ov.dirty ? '' : ' disabled') + '>' + T('Speichern') + '</button>';
  }

  _bindFoot() {
    const ov = this._ov;
    const q = (id) => ov.el.querySelector('#' + id);
    if (q('rc-refresh')) q('rc-refresh').addEventListener('click', async (e) => {
      e.target.disabled = true;
      e.target.textContent = T('Rechnet …');
      try { await this._hass.callWS({ type: RC_DOMAIN + '/refresh' }); } catch (err) { /* Fehler zeigt der Status */ }
      await this._loadAnalysis();
    });
    if (q('rc-cancel')) q('rc-cancel').addEventListener('click', () => this.closeOverlay());
    if (q('rc-save')) q('rc-save').addEventListener('click', () => this._save());
  }

  async _save() {
    const ov = this._ov;
    ov.msg = T('Speichert …');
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
      ov.msg = T('Gespeichert. Die Analyse wird neu berechnet.');
      this._applyCardConfig();
      if (ov.planEditor) ov.planEditor.setConfig(Object.assign(rcClone(ov.draft.card), { type: 'custom:' + CARD_TAG }));
    } catch (e) {
      ov.msg = T('Speichern fehlgeschlagen: {e}', { e: (e && e.message) || e });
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
        opts.options.map((o) => '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(T(o[1])) + '</option>').join('') + '</select>';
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
      input = '<select' + attrs + '><option value="">' + T('– keine –') + '</option>' +
        (top.length ? '<optgroup label="' + T('Passend zum Raum') + '">' + top.map(opt).join('') + '</optgroup><optgroup label="' + T('Alle') + '">' : '') +
        rest.map(opt).join('') + (top.length ? '</optgroup>' : '') + '</select>';
      if (!ids.length) opts.hint = (opts.hint ? opts.hint + ' ' : '') + '<span class="rc-warn">' + T('Keine passende Entität gefunden.') + '</span>';
      else if (v && this._hass.states[v] === undefined) opts.hint = (opts.hint ? opts.hint + ' ' : '') + '<span class="rc-warn">' + T('Entität nicht gefunden.') + '</span>';
    } else {
      const list = opts.list ? ' list="' + this._dl(opts.list) + '"' : '';
      input = '<input type="text"' + attrs + list + ' value="' + esc(v || '') + '" placeholder="' + esc(opts.placeholder || '') + '">';
      if (kind === 'ent' && v && this._hass.states[v] === undefined) opts.hint = (opts.hint ? opts.hint + ' ' : '') + '<span class="rc-warn">' + T('Entität nicht gefunden.') + '</span>';
      else if (kind === 'ent' && v) opts.hint = (opts.hint ? opts.hint + ' ' : '') + esc(this._ov.disc.name(v)) + (this._hass.states[v] ? ': ' + esc(this._hass.states[v].state) + ' ' + esc(this._ov.disc.attr(v, 'unit_of_measurement') || '') : '');
    }
    return '<label class="rc-f"><span>' + esc(label) + '</span>' + input + (opts.hint ? '<div class="rc-hint">' + opts.hint + '</div>' : '') + '</label>';
  }

  _chips(label, path, kind) {
    const v = rcGet(this._ov.draft, path) || [];
    return '<div class="rc-f"><span>' + esc(label) + '</span><div class="rc-chips">' +
      v.map((e, i) => '<span class="rc-chip">' + esc(this._ov.disc.name(e)) + ' <button type="button" data-chipdel="' + esc(path) + '" data-i="' + i + '" title="' + T('Entfernen') + '">&#10005;</button></span>').join('') +
      '</div><input type="text" list="' + this._dl(kind) + '" data-chipadd="' + esc(path) + '" placeholder="' + T('Entität hinzufügen') + '"></div>';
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
    return r ? (r.room.name || T('Raum {n}', { n: r.ri + 1 })) : id;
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
    if (p.heishamon && !opts.some((o) => o[0] === p.heishamon)) opts.push([p.heishamon, T('{x} (nicht gefunden)', { x: p.heishamon })]);
    let curve = '';
    if (p.heishamon) {
      const v = (s) => {
        const st = this._hass.states['sensor.' + p.heishamon + '_' + s];
        return st ? st.state : '–';
      };
      curve = '<div class="rc-hint">' + T('Aktuelle Heizkurve Zone 1: {a} °C bei {b} °C außen, {c} °C bei {d} °C außen, Verschiebung {e} K, Heizgrenze {f} °C, Betriebsart {g}.', {
        a: esc(v('top29')), b: esc(v('top31')), c: esc(v('top30')), d: esc(v('top32')), e: esc(v('top27')), f: esc(v('top77')), g: esc(v('top4'))
      }) + '</div>';
    }
    const n = !Object.keys(d.rooms || {}).length ? '<div class="rc-banner">' + T('Noch keine Räume angelegt. Zeichne zuerst unter {b} das Haus oder übernimm den Grundriss deiner bisherigen Karte.', { b: '<b>' + T('Grundriss') + '</b>' }) + '</div>' : '';
    return n +
      '<div class="rc-card"><h3>' + T('Wärmepumpe (HeishaMon)') + '</h3><div class="rc-grid">' +
      this._field(T('HeishaMon-Gerät'), 'plant.heishamon', 'select', { options: opts, empty: hm.length ? T('– wählen –') : T('kein HeishaMon gefunden'), rerender: true }) +
      this._field(T('Nennleistung Wärmepumpe (kW)'), 'plant.heat_pump_kw', 'num', { step: 0.1, placeholder: T('z. B. 9') }) +
      '</div>' + curve +
      '<div class="rc-hint">' + T('Gelesen wird nur Heizkreis 1 (Zone 1). Die Integration schreibt nichts in die Wärmepumpe.') + '</div>' +
      '<details style="margin-top:8px"><summary class="rc-hint">' + T('Eigene Entitäten statt HeishaMon-Standard') + '</summary><div class="rc-grid" style="margin-top:8px">' +
      [['flow', T('Vorlauf (TOP6)')], ['return', T('Rücklauf (TOP5)')], ['outdoor_wp', T('Außentemp. WP (TOP14)')], ['heat_power', T('Wärmeleistung (TOP15)')],
        ['elec_power', T('Stromaufnahme (TOP16)')]].map((x) => this._field(x[1], 'plant.entities.' + x[0], 'ent', { list: x[0].indexOf('power') > 0 ? 'power' : 'temp', placeholder: T('Standard') })).join('') +
      '</div></details></div>' +

      '<div class="rc-card"><h3>' + T('Außentemperatur') + '</h3><div class="rc-grid">' +
      this._field(T('Außenfühler am Gebäude (Haupt)'), 'plant.outdoor_main', 'ent', { list: 'temp', hint: T('Möglichst schattig, Nordseite. Ohne Angabe wird TOP14 der WP verwendet.') }) +
      this._field(T('Zweiter Außenfühler (Vergleich)'), 'plant.outdoor_compare', 'ent', { list: 'temp', hint: T('Optional. Hilft, Sonne auf dem Hauptfühler zu erkennen.') }) +
      this._field(T('PV-Leistung'), 'plant.pv_entity', 'ent', { list: 'power', hint: T('Optional. Zeigt Sonnenstunden an.') }) +
      this._field(T('PV-Spitzenleistung (W)'), 'plant.pv_peak_w', 'num', { step: 100, placeholder: T('z. B. 9800') }) +
      '</div></div>' +

      '<div class="rc-card"><h3>' + T('Pufferspeicher') + '</h3>' +
      this._field(T('Pufferspeicher vorhanden'), 'plant.buffer.present', 'bool') +
      (p.buffer.present ? '<div class="rc-grid" style="margin-top:8px">' +
        this._field(T('Puffer steht innerhalb der beheizten Hülle'), 'plant.buffer.inside', 'bool', { hint: T('Verluste wärmen dann das Haus mit.') }) +
        this._field(T('Mischer nach dem Puffer'), 'plant.buffer.mixer', 'bool') +
        this._field(T('Vorlauffühler nach dem Puffer (Heizkreis)'), 'plant.buffer.flow_entity', 'ent', { list: 'temp', hint: T('Wenn vorhanden, rechnet die Analyse mit diesem Vorlauf.') }) +
        '</div><div class="rc-hint">' + T('Mit Puffer wartet die Analyse nach einer Kurvenänderung 12 Stunden länger.') + '</div>' : '') +
      '</div>' +

      '<div class="rc-card"><h3>' + T('Zusätzliche Wärmequellen') + '</h3>' +
      this._field(T('Es gibt zusätzliche Wärmequellen (Kamin, Infrarot, Klimagerät, Heizlüfter)'), 'plant.extra_heat', 'bool',
        { hint: T('Wenn ja, fragt jeder Raum unter Räume nach der Quelle. Stunden mit Zusatzheizung zählen nicht.') }) +
      '</div>' +

      '<div class="rc-card"><h3>' + T('Heizlast') + '</h3><div class="rc-grid">' +
      this._field(T('Norm-Außentemperatur (°C)'), 'plant.design_outdoor', 'num', { step: 1 }) +
      this._field(T('Innentemperatur für die Heizlast (°C)'), 'plant.design_indoor', 'num', { step: 0.5 }) +
      this._field(T('Heizlast vom Energieberater (kW)'), 'plant.consultant.kw', 'num', { step: 0.1, placeholder: T('falls bekannt') }) +
      this._field(T('… gerechnet bei Außentemperatur (°C)'), 'plant.consultant.outdoor', 'num', { step: 1, placeholder: T('wie Norm') }) +
      this._field(T('… und Innentemperatur (°C)'), 'plant.consultant.indoor', 'num', { step: 0.5, placeholder: '20' }) +
      '</div><div class="rc-hint">' + T('Die Analyse vergleicht die gemessene mit der berechneten Heizlast. Bis 15 % Abweichung gilt als passend.') + '</div></div>' +

      '<div class="rc-card"><h3>' + T('Bewertung') + '</h3><div class="rc-grid">' +
      this._field(T('Komfort-Toleranz (K)'), 'plant.comfort_tolerance', 'num', { step: 0.1, hint: T('Raum gilt als warm genug bis so weit unter Soll.') }) +
      this._field(T('Größter Schritt je Änderung (K)'), 'plant.max_step', 'num', { step: 0.5 }) +
      '</div></div>';
  }

  /* ---------- Räume ---------- */

  _roomsHtml() {
    const d = this._ov.draft;
    const rooms = this._rooms();
    if (!rooms.length) return '<div class="rc-banner">' + T('Noch keine Räume. Lege sie unter {b} an.', { b: '<b>' + T('Grundriss') + '</b>' }) + '</div>';
    const unsaved = rooms.filter((x) => !x.room.id || !d.rooms[x.room.id]);
    let html = unsaved.length ? '<div class="rc-banner">' + T('{n} neue Räume bekommen ihren Steckbrief nach dem Speichern.', { n: unsaved.length }) + '</div>' : '';
    html += '<div class="rc-hint" style="margin-bottom:10px">' + T('Pro Raum: wie er beheizt und geregelt wird. Räume mit „In Berechnung“ bestimmen die Heizkurve.') + '</div>';
    let lastFloor = -1;
    rooms.forEach((x) => {
      if (x.fi !== lastFloor) {
        html += '<h4>' + esc(x.floor.name || T('Etage')) + '</h4>';
        lastFloor = x.fi;
      }
      const id = x.room.id;
      const p = id && d.rooms[id];
      const base = 'card.floors.' + x.fi + '.rooms.' + x.ri;
      const open = this._ov.openRoom === (id || base);
      const sum = '<summary>' + esc(x.room.name || T('Raum')) + ' <span class="rc-pill' + (p && p.in_calculation ? ' on' : '') + '">' +
        (p ? (p.in_calculation ? T('in Berechnung') : T('nicht in Berechnung')) : T('neu')) + '</span>' +
        (p ? '<span class="rc-pill">' + esc(T((RC_SURFACES.find((s) => s[0] === p.surface) || ['', ''])[1])) + '</span>' : '') + '</summary>';
      if (!p) {
        html += '<details class="rc-card">' + sum + '<div class="rc-grid" style="margin-top:8px">' +
          this._field(T('Temperatursensor'), base + '.temp_entity', 'ent', { room: x.room, list: 'temp' }) +
          this._field(T('Feuchtesensor'), base + '.hum_entity', 'ent', { room: x.room, list: 'hum' }) + '</div></details>';
        return;
      }
      const r = 'rooms.' + id;
      let inner = '<div class="rc-grid" style="margin-top:8px">' +
        this._field(T('Raumart'), r + '.use', 'select', { options: RC_USES }) +
        this._field(T('Gruppe'), r + '.group', 'text', { placeholder: T('z. B. Schlafbereich') }) +
        this._field(T('Heizfläche'), r + '.surface', 'select', { options: RC_SURFACES }) +
        this._field(T('Regelung'), r + '.control', 'select', { options: RC_CONTROLS }) +
        this._field(T('Solltemperatur (°C)'), r + '.target', 'num', { step: 0.5 }) +
        this._field(T('Temperatursensor'), r + '.temp_entity', 'ent', { room: x.room, list: 'temp' }) +
        this._field(T('Feuchtesensor'), r + '.hum_entity', 'ent', { room: x.room, list: 'hum', hint: T('Mit Feuchte wird Lüften sicherer erkannt.') }) +
        '</div><div style="margin-top:8px">' + this._field(T('In Berechnung'), r + '.in_calculation', 'bool',
          { hint: T('Nur beheizte Räume mit Temperatursensor zählen. Auch als Schalter in Home Assistant.') }) + '</div>';
      if (p.control === 'thermostat') {
        inner += '<h4>' + T('Thermostat') + '</h4><div class="rc-grid">' +
          this._field(T('Thermostat (climate)'), r + '.thermostat', 'ent', { room: x.room, list: 'climate', hint: T('Das Soll wird dann vom Thermostat gelesen.') }) +
          this._field(T('Ventilstellung'), r + '.valve', 'ent', { room: x.room, list: 'valve', hint: T('Shelly TRV: wird zum Thermostat automatisch gesucht.') }) + '</div>';
        if (p.thermostat && !p.valve) {
          const v = this._ov.disc.valveFor(p.thermostat);
          if (v) inner += '<div class="rc-hint">' + T('Gefunden: {e}', { e: esc(this._ov.disc.name(v)) }) + ' <button type="button" class="rc-b small" data-setv="' + esc(r + '.valve') + '" data-v="' + esc(v) + '">' + T('übernehmen') + '</button></div>';
        }
      }
      if (p.surface === 'floor_rtl') {
        inner += '<h4>' + T('RTL-Ventil') + '</h4><div class="rc-grid">' + this._field(T('Eingestellte Stufe am RTL'), r + '.rtl_setting', 'text', { placeholder: T('z. B. 3'), hint: T('Nur von Hand verstellbar. Bitte nach jeder Änderung hier eintragen.') }) + '</div>';
      }
      if (p.surface === 'radiator_fan') {
        inner += '<h4>' + T('Lüfter') + '</h4><div class="rc-grid">' + this._field(T('Lüfter-Entität'), r + '.fan', 'ent', { room: x.room, list: 'fan' }) + '</div>';
      }
      inner += '<h4>' + T('Fenster') + '</h4>' + this._chips(T('Fensterkontakte'), r + '.contacts', 'contact') +
        '<div class="rc-hint">' + T('Türkontakte zu Nachbarräumen trägst du unter Türen ein.') + '</div>';
      inner += '<h4>' + T('Nachtabsenkung') + '</h4>' + this._field(T('Raum wird nachts abgesenkt'), r + '.setback.enabled', 'bool',
        { hint: T('Bei einer Wärmepumpe wird meist empfohlen, nicht abzusenken: das Wiederaufheizen braucht höhere Vorlauftemperaturen. Abgesenkte Stunden und die Aufheizzeit danach zählen nicht.') });
      if (p.setback.enabled) {
        inner += '<div class="rc-grid" style="margin-top:6px">' + this._field(T('Beginn'), r + '.setback.start', 'time') + this._field(T('Ende'), r + '.setback.end', 'time') +
          this._field(T('Absenktemperatur (°C)'), r + '.setback.target', 'num', { step: 0.5 }) + '</div>';
      }
      if (d.plant.extra_heat) {
        inner += '<h4>' + T('Zusatzheizung') + '</h4><div class="rc-grid">' + this._field(T('Zusatzheizung im Raum (Schalter, Leistung oder Kontakt)'), r + '.extra_heat', 'ent', { room: x.room, list: 'active' }) + '</div>';
      }
      inner += '<h4>' + T('Für die Heizlast (optional)') + '</h4><div class="rc-grid">' +
        this._field(T('Sonnenseite (Fenster nach Ost, Süd oder West)'), r + '.sun_exposed', 'bool') +
        this._field(T('Länge der Außenwände (m)'), r + '.exterior_wall_m', 'num', { step: 0.1 }) +
        this._field(T('Raumheizlast laut Energieberater (W)'), r + '.consultant_w', 'num', { step: 10 }) +
        this._field(T('Lüften-Erkennung: Empfindlichkeit'), r + '.vent_sensitivity', 'num', { step: 0.1, hint: T('1 = normal. Höher heißt seltener erkannt. Steigt automatisch, wenn du „war kein Lüften“ meldest.') }) +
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
    let html = '<div class="rc-hint" style="margin-bottom:10px">' + T('Offene Türen verbinden Räume zu einer Zone: die Wärme verteilt sich, die Analyse rechnet die Räume dann gemeinsam. Nebeneinanderliegende Räume werden aus dem Grundriss vorgeschlagen. Treppenhäuser und Durchgänge zwischen Etagen kannst du unten ergänzen.') + '</div>';
    if (!all.length) html += '<div class="rc-banner">' + T('Keine benachbarten Räume gefunden.') + '</div>';
    html += '<table class="rc-t"><tr><th>' + T('Räume') + '</th><th>' + T('Tür ist') + '</th><th>' + T('Türkontakt') + '</th><th></th></tr>';
    all.forEach((door, i) => {
      const key = door.rooms.join('|');
      html += '<tr><td>' + esc(this._roomName(door.rooms[0])) + ' ↔ ' + esc(this._roomName(door.rooms[1])) + '</td>' +
        '<td><select data-door="' + esc(key) + '" data-f="mode"><option value="">' + T('– keine Tür / unbekannt –') + '</option>' +
        RC_DOOR_MODES.map((m) => '<option value="' + m[0] + '"' + (door.mode === m[0] ? ' selected' : '') + '>' + T(m[1]) + '</option>').join('') + '</select></td>' +
        '<td>' + (door.mode === 'contact' ? '<input type="text" list="' + this._dl('contact') + '" data-door="' + esc(key) + '" data-f="contact" value="' + esc(door.contact || '') + '">' : '') + '</td>' +
        '<td>' + (door.auto ? '' : '<button type="button" class="rc-b small sec" data-doordel="' + esc(key) + '">' + T('entfernen') + '</button>') + '</td></tr>';
    });
    html += '</table><h4>' + T('Verbindung ergänzen') + '</h4><div class="rc-grid">' +
      '<label class="rc-f"><span>' + T('Raum A') + '</span><select id="rc-da">' + ids.map((x) => '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>').join('') + '</select></label>' +
      '<label class="rc-f"><span>' + T('Raum B') + '</span><select id="rc-db">' + ids.map((x) => '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>').join('') + '</select></label>' +
      '<div class="rc-f"><span>&nbsp;</span><button type="button" class="rc-b sec" id="rc-dadd">' + T('Hinzufügen') + '</button></div></div>' +
      '<div class="rc-hint" style="margin-top:8px">' + T('Türkontakt: Die Räume gelten als verbunden, wenn die Tür in den letzten Tagen überwiegend offen war.') + '</div>';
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
      body.innerHTML = '<div class="rc-banner"><b>' + T('Grundriss im Dashboard-Editor') + '</b><div style="margin-top:6px">' + T('Haus, Etagen und Räume bearbeitest du wie gewohnt: Dashboard bearbeiten, diese Karte bearbeiten. Der Grundriss wird danach automatisch in die Integration übernommen.') + '</div></div>';
      return;
    }
    body.innerHTML = '<div class="rc-hint" style="margin-bottom:10px">' + T('Haus, Etagen und Räume wie gewohnt bearbeiten. Gespeichert wird in der Integration, nicht in der Kartenkonfiguration.') + '</div>';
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
    let html = '<div class="rc-hint" style="margin-bottom:10px">' + T('Die Karte sucht passende Entitäten in deinem Home Assistant: nach Bereich, Name und Geräteklasse. Nur leere Felder werden vorgeschlagen. Häkchen setzen und übernehmen, danach speichern.') + '</div>' +
      '<div class="rc-card"><h3>' + T('Gefunden') + '</h3><div class="rc-hint">' + (hm.length ? 'HeishaMon: ' + hm.map((h) => esc(h.prefix)).join(', ') : T('Kein HeishaMon gefunden.')) +
      '<br>' + T('{t} Temperatur-, {h} Feuchte-, {c} Kontakt- und {k} Thermostat-Entitäten.', {
        t: ov.disc.lists().temp.length, h: ov.disc.lists().hum.length, c: ov.disc.lists().contact.length, k: ov.disc.lists().climate.length
      }) + '</div></div>';
    if (!ov.sugs.length) html += '<div class="rc-banner">' + T('Keine neuen Vorschläge. Alles Erkennbare ist bereits eingetragen.') + '</div>';
    else {
      html += '<div class="rc-card"><h3>' + T('Vorschläge') + '</h3>' + ov.sugs.map((s, i) =>
        '<label class="rc-sug"><input type="checkbox" data-sug="' + i + '"' + (s.on ? ' checked' : '') + '><span>' + esc(s.text) + '</span></label>').join('') +
        '<div style="margin-top:10px;display:flex;gap:8px"><button type="button" class="rc-b" id="rc-apply">' + T('Ausgewählte übernehmen') + '</button>' +
        '<button type="button" class="rc-b sec" id="rc-again">' + T('Neu suchen') + '</button></div></div>';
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
      ov.msg = T('Vorschläge übernommen. Bitte speichern.');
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
      body.innerHTML = '<div class="rc-banner">' + T('Noch keine Auswertung vorhanden.') + '</div>';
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
      b.textContent = T('gemeldet');
      try {
        await this._hass.callWS({ type: RC_DOMAIN + '/ventilation/reject', room_id: b.dataset.vrej, start: Number(b.dataset.start) });
      } catch (e) { b.textContent = T('Fehler'); }
    }));
  }

  _kpi(title, value, sub) {
    return '<div class="rc-kpi"><div class="t">' + esc(title) + '</div><div class="v">' + value + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';
  }

  _hintText(h, a) {
    const name = (id) => (a.rooms && a.rooms[id] ? a.rooms[id].name : id);
    if (h.kind === 'bottleneck') return T('{r} bestimmt die Heizkurve allein. Ohne diesen Engpass könnte der Vorlauf bei {t} °C um etwa {k} K niedriger sein (größere Heizfläche, Lüfter oder hydraulischer Abgleich).', { t: rcNum(h.outdoor, 0), k: rcNum(h.saving_k, 1), r: esc(name(h.room)) });
    if (h.kind === 'hydraulic_balance') return T('Hydraulischen Abgleich prüfen: Ventile in {a} sind fast immer ganz offen, in {b} stark gedrosselt.', { a: h.open_rooms.map(name).map(esc).join(', '), b: h.throttled_rooms.map(name).map(esc).join(', ') });
    if (h.kind === 'wp_sensor_offset') return T('Der Außenfühler der Wärmepumpe (TOP14) weicht im Mittel um {k} K vom Gebäudefühler ab. Die Kurve der WP richtet sich nach TOP14.', { k: rcNum(h.offset_k, 1) });
    if (h.kind === 'frequent_airing') return T('In {r} wird oft gelüftet. Mehr als die Hälfte der Stunden zählt nicht. Prüfe unter Lüften, ob die Erkennung stimmt.', { r: esc(name(h.room)) });
    return esc(JSON.stringify(h));
  }

  _aOverview(a) {
    const c = a.curve || {};
    const st = RC_STATUS[a.status] || a.status;
    let text = '';
    if (a.status === 'ready') text = T(a.direction === 'lower' ? T('Die Heizkurve kann gesenkt werden.') : T('Die Heizkurve kann angehoben werden.')) + ' ' + T('Empfohlen ist, in Schritten von höchstens 2 K zu ändern und dann zu beobachten.');
    else if (a.status === 'test_running') text = T('Seit der letzten Kurvenänderung am {t} läuft die Beobachtung. Die Räume brauchen Zeit, sich einzuschwingen.', { t: esc(rcDate(c.last_change)) });
    else if (a.status === 'ok') text = T('Die aktuelle Kurve passt: alle Räume in Berechnung erreichen ihr Soll, ohne dass der Vorlauf höher als nötig ist.');
    else if (a.status === 'setup') text = T('Bitte in den Einstellungen Haus, Räume und Wärmepumpe einrichten.');
    else text = T('Die Analyse sammelt noch Daten.');
    const miss = (a.missing || []).map((m) => '<li>' + esc(RC_MISSING[m] || m) + '</li>').join('');
    const crit = a.critical_room && a.rooms && a.rooms[a.critical_room] ? a.rooms[a.critical_room].name : '–';
    const cur = a.current_period || {};
    const hl = a.heat_load || {};
    let html = '<div class="rc-banner"><b>' + esc(st) + '</b><div style="margin-top:6px">' + text + '</div>' + (miss ? '<ul>' + miss + '</ul>' : '') + '</div>';
    html += '<div class="rc-kpis">' +
      this._kpi(T('Aktuelle Kurve'), c.current ? rcNum(c.current.flow_cold + (c.current.shift || 0), 1) + ' / ' + rcNum(c.current.flow_warm + (c.current.shift || 0), 1) + ' °C' : '–', T('Vorlauf bei kalt / warm (TOP29/TOP30 inkl. Verschiebung)')) +
      this._kpi(T('Empfehlung'), c.recommended ? rcNum(c.recommended.flow_cold, 1) + ' / ' + rcNum(c.recommended.flow_warm, 1) + ' °C' : '–', c.recommended ? T('bei {t} °C außen', { t: rcNum(c.recommended.outdoor_cold, 0) + ' / ' + rcNum(c.recommended.outdoor_warm, 0) }) : '') +
      this._kpi(T('Nächster Schritt'), c.next_step ? rcNum(c.next_step.flow_cold, 1) + ' / ' + rcNum(c.next_step.flow_warm, 1) + ' °C' : '–', T('höchstens 2 K je Änderung')) +
      this._kpi(T('Kritischer Raum'), esc(crit), T('bestimmt den nötigen Vorlauf')) +
      this._kpi(T('Komfort'), cur.comfort === null || cur.comfort === undefined ? '–' : rcNum(cur.comfort * 100, 0) + ' %', T('Stunden im Soll, aktuelle Kurve')) +
      this._kpi(T('Sicherheit'), esc({ none: T('keine'), low: T('gering'), medium: T('mittel'), high: T('hoch') }[c.confidence] || '–'), T('Güte des Raummodells')) +
      this._kpi(T('Heizlast'), hl.heat_load_kw ? rcNum(hl.heat_load_kw, 1) + ' kW' : '–', T('bei {t} °C außen', { t: rcNum(hl.design_outdoor, 0) })) +
      this._kpi(T('Heizgrenze'), c.heating_limit_suggestion ? rcNum(c.heating_limit_suggestion, 1) + ' °C' : '–', T('Vorschlag, aktuell {t} °C (TOP77)', { t: rcNum(c.heating_limit, 0) })) +
      '</div>';
    if ((a.hints || []).length) html += '<div class="rc-card" style="margin-top:12px"><h3>' + T('Hinweise') + '</h3><ul>' + a.hints.map((h) => '<li>' + this._hintText(h, a) + '</li>').join('') + '</ul></div>';
    const data = a.data || {};
    html += '<div class="rc-hint" style="margin-top:12px">' +
      T('Datenbasis: {h} Stunden seit {d}. Dämpfung der Außentemperatur: {t} h. Spreizung: {k} K.', {
        h: esc(data.hours || 0), d: esc(rcDay(data.first)), t: rcNum(a.tau_hours, 0), k: rcNum(a.spread_k, 1)
      }) + (a.outdoor && a.outdoor.sun_hours ? ' ' + T('Sonne auf dem Außenfühler in {h} Stunden erkannt und ersetzt.', { h: a.outdoor.sun_hours }) : '') + '</div>';
    return html;
  }

  _aCurve(a) {
    const c = a.curve || {};
    const xs = [];
    for (let t = -15; t <= 20; t += 1) xs.push(t);
    const lines = [], legend = [];
    if (c.current) { lines.push({ points: xs.map((t) => [t, rcCurveAt(c.current, t)]), color: '#90a4ae', width: 2.5 }); legend.push([T('aktuelle Kurve'), '#90a4ae']); }
    if (c.recommended) { lines.push({ points: xs.map((t) => [t, rcCurveAt(c.recommended, t)]), color: '#2ecc71', width: 2.5, dash: '6 4' }); legend.push([T('Empfehlung'), '#2ecc71']); }
    const same = c.next_step && c.recommended && c.next_step.flow_cold === c.recommended.flow_cold && c.next_step.flow_warm === c.recommended.flow_warm;
    if (c.next_step && !same) { lines.push({ points: xs.map((t) => [t, rcCurveAt(c.next_step, t)]), color: '#f1c40f', width: 2 }); legend.push([T('nächster Schritt'), '#f1c40f']); }
    const crit = a.critical_room;
    const pts = (c.requirement || []).map((q) => [q.outdoor, q.flow, q.room === crit ? '#e8582c' : '#4fc3f7', q.extrapolated ? 2 : 3.5,
      (a.rooms[q.room] ? a.rooms[q.room].name : q.room) + ': ' + T('{a} °C bei {b} °C', { a: rcNum(q.flow, 1), b: q.outdoor }) + (q.extrapolated ? ' ' + T('(hochgerechnet)') : '')]);
    legend.push([T('Bedarf (Raummodell), rot = kritischer Raum'), '#e8582c']);
    const days = (a.measured_days || []).filter((d) => d.room === crit).map((d) => [d.outdoor, d.flow, '#b39ddb', 2.5, T('Tag: Vorlauf {a} °C bei {b} °C, Raum {c} °C', { a: rcNum(d.flow, 1), b: rcNum(d.outdoor, 1), c: rcNum(d.temp, 1) })]);
    if (days.length) legend.push([T('gemessene Tage'), '#b39ddb']);
    const ys = [].concat(...lines.map((l) => l.points.map((p) => p[1]))).concat(pts.map((p) => p[1])).concat(days.map((p) => p[1])).filter((v) => v !== null && isFinite(v));
    const y0 = Math.floor(Math.min(20, ...ys) / 5) * 5, y1 = Math.ceil(Math.max(45, ...ys) / 5) * 5;
    let html = '<div class="rc-card"><h3>' + T('Heizkurve') + '</h3>' + rcChart({ x: [-15, 20], y: [y0, y1], xLabel: T('Außentemperatur °C'), yLabel: T('Vorlauf °C'), lines: lines, points: days.concat(pts), legend: legend, xTicks: 7, title: T('Heizkurve') }) + '</div>';
    html += '<table class="rc-t"><tr><th></th><th>' + T('Kurve') + '</th></tr>' +
      '<tr><td>' + T('Aktuell') + '</td><td>' + rcCurveText(c.current) + '</td></tr>' +
      '<tr><td>' + T('Empfehlung') + '</td><td>' + rcCurveText(c.recommended) + '</td></tr>' +
      '<tr><td>' + T('Nächster Schritt') + '</td><td>' + rcCurveText(c.next_step) + '</td></tr>' +
      '<tr><td>' + T('Heizgrenze') + '</td><td>' + T('aktuell {a} °C, Vorschlag {b} °C', { a: rcNum(c.heating_limit, 0), b: rcNum(c.heating_limit_suggestion, 1) }) + '</td></tr>' +
      '<tr><td>' + T('Letzte Änderung') + '</td><td>' + esc(rcDate(c.last_change)) + '</td></tr></table>' +
      '<div class="rc-hint" style="margin-top:8px">' + T('So einstellen (HeishaMon): TOP29 = Vorlauf bei kalt, TOP30 = Vorlauf bei warm, TOP31/TOP32 = Außentemperaturen der Eckpunkte, Verschiebung TOP27 auf 0. Die Empfehlung enthält 0,5 K Reserve. Die Integration schreibt noch nichts in die Wärmepumpe.') + '</div>';
    return html;
  }

  _aRooms(a) {
    const rows = Object.keys(a.rooms || {}).map((id) => [id, a.rooms[id]]);
    const qual = { none: T('keins'), low: T('grob'), medium: T('mittel'), high: T('gut') };
    let html = '<table class="rc-t"><tr><th>' + T('Raum') + '</th><th>' + T('Ist / Soll') + '</th><th>' + T('Zustand') + '</th><th>' + T('Komfort 7 T.') + '</th><th>' + T('Vorlauf nötig bei −10 / 0 °C') + '</th><th>' + T('Modell') + '</th><th>' + T('Ventil') + '</th></tr>';
    rows.forEach(([id, r]) => {
      const m = r.model || {};
      html += '<tr><td>' + esc(r.name) + (r.in_calculation ? '' : '<div class="rc-hint">' + T('nicht in Berechnung') + '</div>') + (m.zone ? '<div class="rc-hint">' + T('Zone mit offenen Türen') + '</div>' : '') + '</td>' +
        '<td>' + rcNum(r.temperature, 1) + ' / ' + rcNum(r.target, 1) + ' °C</td>' +
        '<td><span style="color:' + toCss(RC_STATE_COLOR[r.state] || NO_VALUE) + '">●</span> ' + esc(RC_STATE_LABEL[r.state] || '–') + '</td>' +
        '<td>' + (r.comfort_7d === null || r.comfort_7d === undefined ? '–' : rcNum(r.comfort_7d * 100, 0) + ' %') + '</td>' +
        '<td>' + rcNum(r.flow_needed && r.flow_needed['-10'], 1) + ' / ' + rcNum(r.flow_needed && r.flow_needed['0'], 1) + ' °C</td>' +
        '<td>' + esc(qual[m.quality] || '–') + (m.days_used ? '<div class="rc-hint">' + T('{n} Tage', { n: m.days_used }) + ', ' + T('von {a} bis {b} °C', { a: rcNum(m.outdoor_min, 0), b: rcNum(m.outdoor_max, 0) }) + '</div>' : '') + '</td>' +
        '<td>' + (r.valve_mean === null || r.valve_mean === undefined ? '–' : rcNum(r.valve_mean, 0) + ' %') + '</td></tr>';
      const ex = r.excluded_hours || {};
      const exs = Object.keys(ex).filter((k) => ex[k] > 0).sort((x, y) => ex[y] - ex[x]).map((k) => esc(RC_REASONS[k] || k) + ' ' + ex[k] + ' h').join(', ');
      if (exs) html += '<tr><td></td><td colspan="6" class="rc-hint">' + T('Gültig {h} h. Nicht gezählt: {x}', { h: r.valid_hours || 0, x: exs }) + '</td></tr>';
    });
    return html + '</table>';
  }

  _aPeriods(a) {
    const ps = (a.periods || []).slice().reverse();
    if (!ps.length) return '<div class="rc-banner">' + T('Noch keine Kurvenzeiträume mit gültigen Stunden.') + '</div>';
    const best = a.best_period;
    let html = '<div class="rc-hint" style="margin-bottom:8px">' + T('Jede Kurve, die aktiv war, mit ihren Kennzahlen. Am besten ist die niedrigste Kurve, bei der mindestens 95 % der Raumstunden im Soll lagen.') + '</div>';
    html += '<table class="rc-t"><tr><th>' + T('Kurve') + '</th><th>' + T('Zeitraum') + '</th><th>' + T('Stunden') + '</th><th>' + T('Komfort') + '</th><th>' + T('Unterversorgung') + '</th><th>' + T('Vorlauf bei 0 °C') + '</th><th>' + T('Starts/Tag') + '</th><th>COP</th></tr>';
    ps.forEach((p) => {
      const isBest = best && best.start === p.start;
      const cop = Object.keys(p.cop_by_outdoor || {}).map((k) => k + '°: ' + rcNum(p.cop_by_outdoor[k], 1)).join(', ');
      html += '<tr' + (isBest ? ' style="background:rgba(46,204,113,.12)"' : '') + '><td>' + rcCurveText(p.curve) + (isBest ? '<div class="rc-hint">' + T('beste bisher') + '</div>' : '') + '</td>' +
        '<td>' + esc(rcDay(p.start)) + ' – ' + esc(rcDay(p.end)) + '</td><td>' + p.hours + '</td>' +
        '<td>' + (p.comfort === null ? '–' : rcNum(p.comfort * 100, 0) + ' %') + '</td><td>' + rcNum(p.underheat_kh, 0) + ' Kh</td>' +
        '<td>' + rcNum(p.flow_at_0, 1) + ' °C</td><td>' + rcNum(p.starts_per_day, 1) + '</td><td class="rc-hint">' + esc(cop || '–') + '</td></tr>';
    });
    html += '</table>';
    if (a.fair_compare) {
      const f = a.fair_compare;
      html += '<div class="rc-hint" style="margin-top:8px">' +
        T('Fairer Vergleich in gleichen Außentemperaturen ({t}): aktuelle Kurve {a} %, beste Kurve {b} % im Soll.', {
          t: f.classes.map((x) => x + ' °C').join(', '), a: rcNum((f.a || 0) * 100, 0), b: rcNum((f.b || 0) * 100, 0)
        }) + '</div>';
    }
    return html;
  }

  _aLoad(a) {
    const hl = a.heat_load || {};
    if (hl.status !== 'ok') {
      const ex = hl.excluded_days || {};
      return '<div class="rc-banner"><b>' + T('Heizlast: sammelt Daten') + '</b><div>' + T('Gültige Tage: {n} von mindestens 10. Ausgeschlossen: {x}. Benötigt wird die Wärmeleistung der WP (TOP15) und Tage mit unterschiedlicher Außentemperatur.', {
          n: hl.days || 0, x: esc(Object.keys(ex).map((k) => k + ' ' + ex[k]).join(', ') || T('keine'))
        }) + '</div></div>';
    }
    const pts = (hl.points || []).map((p) => [p.delta_t, p.power_w / 1000, '#4fc3f7', 3, T('{t} °C außen: {p} kW', { t: rcNum(p.outdoor, 1), p: rcNum(p.power_w / 1000, 2) })]);
    const maxDt = Math.max(hl.design_indoor - hl.design_outdoor, ...pts.map((p) => p[0])) + 2;
    const line = { points: [[0, -hl.gains_w / 1000], [maxDt, (hl.h_w_per_k * maxDt - hl.gains_w) / 1000]], color: '#2ecc71', width: 2 };
    const ymax = Math.ceil(Math.max(hl.heat_load_kw || 1, ...pts.map((p) => p[1])) + 1);
    let html = '<div class="rc-kpis">' +
      this._kpi(T('Heizlast'), rcNum(hl.heat_load_kw, 2) + ' kW', T('bei {a} °C außen, {b} °C innen', { a: rcNum(hl.design_outdoor, 0), b: rcNum(hl.design_indoor, 0) })) +
      this._kpi(T('mit inneren Gewinnen'), rcNum(hl.heat_load_with_gains_kw, 2) + ' kW', T('Gewinne {p} W', { p: rcNum(hl.gains_w, 0) })) +
      this._kpi(T('Wärmeverlust'), rcNum(hl.h_w_per_k, 0) + ' W/K', T('Bestimmtheit R² {n}', { n: rcNum(hl.r_squared, 2) })) +
      this._kpi(T('Spezifisch'), rcNum(hl.specific_w_m2, 0) + ' W/m²', T('{n} m² beheizt', { n: rcNum(hl.heated_area_m2, 0) })) +
      this._kpi(T('Heizgrenze'), rcNum(hl.heating_limit, 1) + ' °C', T('ab hier heizt das Haus von allein')) +
      this._kpi(T('Sicherheit'), esc({ low: T('gering'), medium: T('mittel'), high: T('hoch') }[hl.confidence] || '–'), T('{n} Tage', { n: hl.days }) + ', ' + T('Spanne {n} K', { n: rcNum(hl.outdoor_span, 0) })) +
      (hl.heat_pump_ratio ? this._kpi(T('Wärmepumpe'), rcNum(hl.heat_pump_ratio * 100, 0) + ' %', T('der Heizlast, Bivalenzpunkt {t} °C', { t: rcNum(hl.bivalent_point, 1) })) : '') +
      '</div>';
    if (hl.consultant) {
      const c = hl.consultant;
      const verdict = { lower: T('Gemessen deutlich niedriger als berechnet'), match: T('Gemessen passt zur Berechnung (±15 %)'), higher: T('Gemessen deutlich höher als berechnet') }[c.verdict];
      html += '<div class="rc-banner" style="margin-top:12px"><b>' + T('Vergleich mit dem Energieberater') + '</b><div>' + esc(verdict) + ': ' + T('{a} kW gemessen, {b} kW laut Berechnung unter gleichen Bedingungen ({c} %).', {
        a: rcNum(hl.heat_load_kw, 2), b: rcNum(c.same_conditions_kw, 2), c: (c.deviation > 0 ? '+' : '') + rcNum(c.deviation * 100, 0)
      }) + '</div></div>';
    }
    html += '<div class="rc-card" style="margin-top:12px"><h3>' + T('Energiesignatur') + '</h3>' + rcChart({ x: [0, Math.ceil(maxDt / 5) * 5], y: [0, ymax], xLabel: T('Temperaturdifferenz innen − außen (K)'), yLabel: T('Heizleistung kW'), lines: [line], points: pts, legend: [[T('Tageswerte'), '#4fc3f7'], [T('Gerade P = H·ΔT − Gewinne'), '#2ecc71']], xTicks: 6, title: T('Energiesignatur') }) + '</div>';
    const rooms = hl.rooms || {};
    const ids = Object.keys(rooms);
    if (ids.length) {
      html += '<table class="rc-t"><tr><th>' + T('Raum') + '</th><th>' + T('Anteil Heizlast') + '</th><th>' + T('Quelle') + '</th></tr>' + ids.map((id) => {
        const r = rooms[id];
        return '<tr><td>' + esc((a.rooms[id] || {}).name || id) + '</td><td>' + rcNum(r.source === 'consultant' ? r.consultant_w : r.estimate_w, 0) + ' W' + (r.source === 'consultant' && r.estimate_w ? '<div class="rc-hint">' + T('grob geschätzt {p} W', { p: rcNum(r.estimate_w, 0) }) + '</div>' : '') + '</td><td class="rc-hint">' + (r.source === 'consultant' ? T('Energieberater') : T('grob nach Außenwand und Fläche')) + '</td></tr>';
      }).join('') + '</table>';
    }
    return html;
  }

  _aVent(a) {
    const v = a.ventilation || {};
    const ids = Object.keys(v);
    if (!ids.length) return '<div class="rc-banner">' + T('Noch kein Lüften erkannt. Erkannt wird ein schneller Temperaturabfall, möglichst zusammen mit trockenerer Luft.') + '</div>';
    let html = '<div class="rc-hint" style="margin-bottom:8px">' + T('Lüften ohne Fensterkontakt wird an einem schnellen Temperaturabfall erkannt, bestätigt durch fallende absolute Feuchte. Diese Stunden zählen nicht für die Heizkurve. Ist eine Erkennung falsch, melde sie: die Erkennung wird für diesen Raum zurückhaltender.') + '</div>';
    ids.forEach((id) => {
      const r = v[id];
      const name = (a.rooms[id] || {}).name || id;
      const evs = (r.events || []).slice(-12).reverse();
      html += '<div class="rc-card"><h3>' + esc(name) + ' <span class="rc-pill">' + T('{n} pro Tag', { n: rcNum(r.events_per_day, 1) }) + '</span>' +
        (r.typical_hours && r.typical_hours.length ? '<span class="rc-pill">' + T('meist um {t}', { t: r.typical_hours.map((h) => T('{t} Uhr', { t: h + (uiLang() === 'de' ? '' : ':00') })).join(', ') }) + '</span>' : '') + '</h3>';
      if (!evs.length) html += '<div class="rc-hint">' + T('Keine Ereignisse.') + '</div>';
      else html += '<table class="rc-t"><tr><th>' + T('Beginn') + '</th><th>' + T('Dauer') + '</th><th>' + T('Abfall') + '</th><th>' + T('Feuchte') + '</th><th></th></tr>' + evs.map((e) =>
        '<tr><td>' + esc(rcDate(e.start)) + '</td><td>' + rcNum((e.end - e.start) / 60, 0) + ' min</td><td>' + rcNum(e.drop_k, 1) + ' K</td><td>' + (e.humidity ? T('bestätigt') : '–') + '</td>' +
        '<td>' + (this.isAdmin() ? '<button type="button" class="rc-b small sec" data-vrej="' + esc(id) + '" data-start="' + e.start + '">' + T('war kein Lüften') + '</button>' : '') + '</td></tr>').join('') + '</table>';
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
      '<label style="display:flex;flex-direction:column;gap:4px"><span>' + T('Titel (optional)') + '</span>' +
      '<input type="text" id="t" style="padding:8px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)"></label>' +
      '<div style="font-size:13px;line-height:1.5;opacity:.85">' + T('Haus, Räume, Türen und Wärmepumpe werden in der Integration gespeichert. Bearbeiten: in der Karte das Menü öffnen und {b} wählen.', { b: '<b>' + T('Einstellungen') + '</b>' }) +
      (legacy ? '<br><b>' + T('Diese Kartenkonfiguration enthält noch einen eigenen Grundriss.') + '</b> ' + T('Öffne in der Karte die Einstellungen und speichere: der Grundriss wird in die Integration übernommen. Danach kann er hier entfernt werden.') : '') +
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
      get description() { return T('3D-Haus mit Raumklima, Einstellungen und Heizkurvenanalyse (Integration room_climate)'); },
      preview: false
    });
  }
  console.info('%c ROOM-CLIMATE %c ' + RC_VERSION + ' ', 'background:#2e7d32;color:#fff;border-radius:3px 0 0 3px',
    'background:#1c2029;color:#fff;border-radius:0 3px 3px 0');
})();
