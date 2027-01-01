/*
 * 3D Energy House by Lutarym
 * Lovelace-Karte für Home Assistant: drehbares 3D-Haus mit Etagen und Dachform,
 * Temperatur, Luftfeuchtigkeit, Außentemperatur, Schwankung, Rückblick,
 * offenen Fenstern, Sonnenstand, Energiefluss, fünf Darstellungen und Garten.
 */

const VERSION = '4.7.0';
const CARD_TAG = 'house-3d-card';
const EDITOR_TAG = 'house-3d-card-editor';

// Three.js wird zur Laufzeit geladen, zuerst die Datei neben dieser Karte, damit
// die Ansicht auch ohne Internet funktioniert. Fehlt sie, folgen zwei Server.
const THREE_URLS = [
  new URL('three.module.min.js', import.meta.url).href,
  'https://unpkg.com/three@0.160.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'
];

// ---------- Sprachen ----------
// Die deutschen Texte stehen im Code und sind zugleich die Schlüssel in TEXTS.
// Reihenfolge der Übersetzungen: Englisch, Französisch, Japanisch.
// Maßgeblich ist die Sprache in Home Assistant, für alle übrigen gilt Englisch.
const TEXT_LANGS = ['en', 'fr', 'ja'];
const TEXTS = {
  'Flachdach': ['Flat roof', 'Toit plat', '陸屋根'],
  'Satteldach': ['Gable roof', 'Toit à deux pans', '切妻屋根'],
  'Walmdach': ['Hip roof', 'Toit à quatre pans', '寄棟屋根'],
  'Pultdach': ['Shed roof', 'Toit à un pan', '片流れ屋根'],
  'Wohnraum': ['Living space', 'Pièce de vie', '居室'],
  'Flur': ['Hallway', 'Couloir', '廊下'],
  'Treppenhaus': ['Stairwell', 'Cage d’escalier', '階段室'],
  'Bad': ['Bathroom', 'Salle de bains', '浴室'],
  'Küche': ['Kitchen', 'Cuisine', 'キッチン'],
  'Wirtschaftsraum': ['Utility room', 'Buanderie', '家事室'],
  'Abstellraum': ['Storage room', 'Débarras', '納戸'],
  'Garage': ['Garage', 'Garage', 'ガレージ'],
  'Carport': ['Carport', 'Abri voiture', 'カーポート'],
  'Anbau': ['Extension', 'Annexe', '増築部'],
  'bis 15 °C': ['up to 15 °C', 'jusqu’à 15 °C', '15 °C以下'],
  '15 bis 18 °C': ['15 to 18 °C', '15 à 18 °C', '15～18 °C'],
  '18 bis 22 °C': ['18 to 22 °C', '18 à 22 °C', '18～22 °C'],
  '22 bis 25 °C': ['22 to 25 °C', '22 à 25 °C', '22～25 °C'],
  'über 25 °C': ['above 25 °C', 'plus de 25 °C', '25 °C超'],
  'bis 30 %, trocken': ['up to 30%, dry', 'jusqu’à 30 %, sec', '30%以下、乾燥'],
  '30 bis 40 %': ['30 to 40%', '30 à 40 %', '30～40%'],
  '40 bis 60 %, gut': ['40 to 60%, good', '40 à 60 %, bon', '40～60%、良好'],
  '60 bis 70 %': ['60 to 70%', '60 à 70 %', '60～70%'],
  'über 70 %, feucht': ['above 70%, humid', 'plus de 70 %, humide', '70%超、多湿'],
  'bis 1 K, stabil': ['up to 1 K, stable', 'jusqu’à 1 K, stable', '1 K以下、安定'],
  '1 bis 2 K': ['1 to 2 K', '1 à 2 K', '1～2 K'],
  '2 bis 3 K': ['2 to 3 K', '2 à 3 K', '2～3 K'],
  '3 bis 4 K': ['3 to 4 K', '3 à 4 K', '3～4 K'],
  'über 4 K, unruhig': ['above 4 K, unsteady', 'plus de 4 K, instable', '4 K超、不安定'],
  'Temp': ['Temp', 'Temp', '温度'],
  'Feuchte': ['Humidity', 'Humidité', '湿度'],
  'Beides': ['Both', 'Les deux', '両方'],
  'Schwankung': ['Variation', 'Variation', '変動'],
  'Oben': ['Top', 'Haut', '上'],
  'Rechts': ['Right', 'Droite', '右'],
  'Unten': ['Bottom', 'Bas', '下'],
  'Links': ['Left', 'Gauche', '左'],
  'PV': ['PV', 'PV', '太陽光'],
  'WP': ['HP', 'PAC', 'HP'],
  'Wärmepumpe': ['Heat pump', 'Pompe à chaleur', 'ヒートポンプ'],
  'Wallbox': ['Wallbox', 'Borne', '充電器'],
  'Nord': ['North', 'Nord', '北'],
  'Nordost': ['Northeast', 'Nord-est', '北東'],
  'Ost': ['East', 'Est', '東'],
  'Südost': ['Southeast', 'Sud-est', '南東'],
  'Süd': ['South', 'Sud', '南'],
  'Südwest': ['Southwest', 'Sud-ouest', '南西'],
  'West': ['West', 'Ouest', '西'],
  'Nordwest': ['Northwest', 'Nord-ouest', '北西'],
  'Puppenhaus': ['Dollhouse', 'Maison de poupée', 'ドールハウス'],
  'Wärmebild': ['Thermal image', 'Image thermique', 'サーモグラフィー'],
  'Hologramm': ['Hologram', 'Hologramme', 'ホログラム'],
  'Säulen': ['Columns', 'Colonnes', '柱状'],
  'Klassisch': ['Classic', 'Classique', 'クラシック'],
  'Raum {n}': ['Room {n}', 'Pièce {n}', '部屋 {n}'],
  'Erdgeschoss': ['Ground floor', 'Rez-de-chaussée', '1階'],
  '{n} offen': ['{n} open', '{n} ouverts', '{n}か所開'],
  'Fenster offen': ['Window open', 'Fenêtre ouverte', '窓が開いています'],
  'Tür offen': ['Door open', 'Porte ouverte', 'ドアが開いています'],
  'Tor offen': ['Garage door open', 'Portail ouvert', 'ガレージ扉が開いています'],
  'offen': ['open', 'ouvert', '開'],
  'Etage': ['Floor', 'Étage', '階'],
  'Etage {n}': ['Floor {n}', 'Étage {n}', 'フロア {n}'],
  'unbekannter Fehler': ['unknown error', 'erreur inconnue', '不明なエラー'],
  '3D wird geladen': ['Loading 3D', 'Chargement de la 3D', '3Dを読み込み中'],
  'Menü öffnen': ['Open menu', 'Ouvrir le menu', 'メニューを開く'],
  '&#9776; Menü': ['&#9776; Menu', '&#9776; Menu', '&#9776; メニュー'],
  'Nach links drehen': ['Rotate left', 'Tourner à gauche', '左に回転'],
  'Nach rechts drehen': ['Rotate right', 'Tourner à droite', '右に回転'],
  'Ziehen verschiebt das Haus statt es zu drehen. Alternativ: rechte Maustaste, Umschalt und Ziehen oder zwei Finger': ['Dragging moves the house instead of rotating it. Alternatively: right mouse button, Shift and drag, or two fingers', 'Glisser déplace la maison au lieu de la tourner. Autres possibilités : bouton droit de la souris, Maj et glisser, ou deux doigts', 'ドラッグすると家を回転させずに移動します。右ボタン、Shift+ドラッグ、2本指でも移動できます'],
  '&#10021; Verschieben': ['&#10021; Move', '&#10021; Déplacer', '&#10021; 移動'],
  'Etagen auseinander- oder zusammenfahren': ['Spread the floors apart or bring them together', 'Écarter ou rapprocher les étages', 'フロアを離す・戻す'],
  '&#8661; Etagen': ['&#8661; Floors', '&#8661; Étages', '&#8661; フロア'],
  'Dauerdrehung': ['Continuous rotation', 'Rotation continue', '連続回転'],
  'Auto': ['Auto', 'Auto', '自動'],
  'Haus mittig ausrichten': ['Centre the house', 'Centrer la maison', '家を中央に配置'],
  'Zentrieren': ['Centre', 'Centrer', '中央へ'],
  'Menü': ['Menu', 'Menu', 'メニュー'],
  'Menü schließen': ['Close menu', 'Fermer le menu', 'メニューを閉じる'],
  'Darstellung': ['Style', 'Style', '表示スタイル'],
  'Ansicht': ['View', 'Vue', 'ビュー'],
  'Anzeige': ['Values', 'Affichage', '表示項目'],
  'Räume': ['Rooms', 'Pièces', '部屋'],
  'Abspielen': ['Play', 'Lecture', '再生'],
  'Zeitpunkt': ['Point in time', 'Moment', '時点'],
  'jetzt': ['now', 'maintenant', '現在'],
  'Jetzt': ['Now', 'Maintenant', '現在'],
  'Transparenz': ['Transparency', 'Transparence', '透明度'],
  'Dach': ['Roof', 'Toit', '屋根'],
  'Beschriftung': ['Labels', 'Étiquettes', 'ラベル'],
  'Außentemperatur': ['Outdoor temperature', 'Température extérieure', '外気温'],
  'Energiefluss': ['Energy flow', 'Flux d’énergie', 'エネルギーの流れ'],
  'Garten': ['Garden', 'Jardin', '庭'],
  'Sonne, Mond und Nordpfeil': ['Sun, moon and north arrow', 'Soleil, lune et flèche du nord', '太陽、月、方位矢印'],
  'Etagen auseinander': ['Spread floors', 'Écarter les étages', 'フロアの間隔'],
  'Wie eine Wärmebildkamera: dunkel bedeutet niedrig, hell bedeutet hoch. Schraffiert: kein Wert.': ['Like a thermal camera: dark means low, bright means high. Hatched: no value.', 'Comme une caméra thermique : sombre signifie bas, clair signifie élevé. Hachuré : pas de valeur.', 'サーモカメラと同様に、暗いほど低く、明るいほど高い値です。斜線は値なし。'],
  'kein Wert': ['no value', 'pas de valeur', '値なし'],
  'Farbe nach Temperatur, Beschriftung mit beiden Werten': ['Colour by temperature, labels with both values', 'Couleur selon la température, étiquettes avec les deux valeurs', '色は温度、ラベルは両方の値'],
  'Spanne zwischen niedrigster und höchster Temperatur der letzten {n} Stunden': ['Range between lowest and highest temperature in the last {n} hours', 'Écart entre la température la plus basse et la plus haute des {n} dernières heures', '過去{n}時間の最低温度と最高温度の差'],
  'Spanne {n} K': ['Range {n} K', 'Écart {n} K', '差 {n} K'],
  'Energie': ['Energy', 'Énergie', 'エネルギー'],
  'Rückblick {t} Uhr, Stundenmittel': ['History {t}, hourly average', 'Historique {t}, moyenne horaire', '履歴 {t}、1時間平均'],
  '{t} Uhr': ['{t}', '{t}', '{t}'],
  'Raum im Modell antippen': ['Tap a room in the model', 'Touchez une pièce dans le modèle', 'モデル内の部屋をタップするか'],
  'oder im Menü wählen': ['or choose one in the menu', 'ou choisissez-la dans le menu', 'メニューで選択してください'],
  'Offen': ['Open', 'Ouvert', '開いています'],
  'von {a} bis {b} °C': ['from {a} to {b} °C', 'de {a} à {b} °C', '{a}～{b} °C'],
  'keine Statistik vorhanden': ['no statistics available', 'aucune statistique disponible', '統計データなし'],
  'Schwankung {n} h': ['Variation {n} h', 'Variation {n} h', '変動 {n}時間'],
  'Temperatur': ['Temperature', 'Température', '温度'],
  'Luftfeuchtigkeit': ['Humidity', 'Humidité', '湿度'],
  'Fläche': ['Area', 'Surface', '面積'],
  'Breite': ['Width', 'Largeur', '幅'],
  'Tiefe': ['Depth', 'Profondeur', '奥行'],
  'Höhe': ['Height', 'Hauteur', '高さ'],
  'kein Temperatur-Sensor': ['no temperature sensor', 'pas de capteur de température', '温度センサーなし'],
  'kein Feuchte-Sensor': ['no humidity sensor', 'pas de capteur d’humidité', '湿度センサーなし'],
  'Rückblick wird geladen': ['Loading history', 'Chargement de l’historique', '履歴を読み込み中'],
  'Rückblick: kein Raum hat einen Sensor hinterlegt.': ['History: no room has a sensor assigned.', 'Historique : aucune pièce n’a de capteur attribué.', '履歴: センサーが設定された部屋がありません。'],
  'Rückblick: Abruf fehlgeschlagen ({e}).': ['History: request failed ({e}).', 'Historique : échec de la requête ({e}).', '履歴: 取得に失敗しました({e})。'],
  'Rückblick: keine Langzeitstatistik vorhanden. Der Sensor braucht state_class measurement und darf im Recorder nicht ausgeschlossen sein.': ['History: no long-term statistics available. The sensor needs state_class measurement and must not be excluded from the recorder.', 'Historique : aucune statistique à long terme disponible. Le capteur doit avoir state_class measurement et ne doit pas être exclu de l’enregistreur (recorder).', '履歴: 長期統計がありません。センサーには state_class measurement が必要で、レコーダーから除外されていてはいけません。'],
  'Rückblick: zu wenig Daten für den gewählten Zeitraum.': ['History: not enough data for the selected period.', 'Historique : pas assez de données pour la période choisie.', '履歴: 選択した期間のデータが不足しています。'],
  '3D-Aufbau fehlgeschlagen: {e}': ['Building the 3D view failed: {e}', 'Échec de la construction 3D : {e}', '3D表示の構築に失敗しました: {e}'],
  'Three.js konnte nicht geladen werden: {e}': ['Three.js could not be loaded: {e}', 'Impossible de charger Three.js : {e}', 'Three.jsを読み込めませんでした: {e}'],
  'Außen': ['Outside', 'Extérieur', '屋外'],
  'Zum Zoomen erst ins Bild klicken oder Strg und Mausrad verwenden': ['To zoom, click the image first or use Ctrl and the mouse wheel', 'Pour zoomer, cliquez d’abord dans l’image ou utilisez Ctrl et la molette', 'ズームするには、まず画像をクリックするか、Ctrl+マウスホイールを使用してください'],
  'Titel (optional)': ['Title (optional)', 'Titre (facultatif)', 'タイトル(任意)'],
  'Hausbreite in m': ['House width in m', 'Largeur de la maison en m', '家の幅(m)'],
  'Haustiefe in m': ['House depth in m', 'Profondeur de la maison en m', '家の奥行(m)'],
  'Spitzenleistung der PV-Anlage in kWp': ['Peak power of the PV system in kWp', 'Puissance crête de l’installation PV en kWc', '太陽光発電の最大出力(kWp)'],
  'Schwankung: Zeitraum in Stunden, 0 schaltet aus': ['Variation: period in hours, 0 turns it off', 'Variation : période en heures, 0 désactive', '変動: 期間(時間)、0で無効'],
  'Rückblick: Zeitraum in Stunden, 0 schaltet aus': ['History: period in hours, 0 turns it off', 'Historique : période en heures, 0 désactive', '履歴: 期間(時間)、0で無効'],
  'Dachhöhe in m': ['Roof height in m', 'Hauteur du toit en m', '屋根の高さ(m)'],
  'Überstand in m': ['Overhang in m', 'Débord en m', '軒の出(m)'],
  'Nordpfeil in Grad, im Uhrzeigersinn ab oben': ['North arrow in degrees, clockwise from top', 'Flèche du nord en degrés, sens horaire depuis le haut', '方位矢印の角度(上から時計回り)'],
  'nicht festgelegt': ['not set', 'non défini', '未設定'],
  'Bezeichnung': ['Name', 'Nom', '名称'],
  'Höhe in m': ['Height in m', 'Hauteur en m', '高さ(m)'],
  'Grundriss-Bild, z.B. /local/grundriss_eg.png': ['Floor plan image, e.g. /local/floorplan.png', 'Image du plan, p. ex. /local/plan_rdc.png', '間取り図の画像、例: /local/floorplan.png'],
  'Steht hier eine ältere Nummer, lädt der Browser noch die alte Datei.': ['If an older number is shown here, the browser is still loading the old file.', 'Si un numéro plus ancien s’affiche ici, le navigateur charge encore l’ancien fichier.', 'ここに古い番号が表示される場合、ブラウザはまだ古いファイルを読み込んでいます。'],
  'Darstellung beim Öffnen': ['Style when opened', 'Style à l’ouverture', '起動時の表示スタイル'],
  'Anzeige beim Öffnen': ['Values when opened', 'Affichage à l’ouverture', '起動時の表示項目'],
  'Sensor oder Wetter-Entität. Erscheint rechts im Infofeld und als Tafel vor dem Haus.': ['Sensor or weather entity. Shown in the info panel on the right and as a sign in front of the house.', 'Capteur ou entité météo. S’affiche dans le panneau d’information à droite et sur un panneau devant la maison.', 'センサーまたは天気エンティティ。右の情報欄と家の前のパネルに表示されます。'],
  'Bestimmt, wie hell die Module leuchten.': ['Determines how brightly the modules glow.', 'Détermine la luminosité des modules.', 'モジュールの光る明るさを決めます。'],
  'Dachflächen mit PV-Modulen': ['Roof faces with PV modules', 'Pans de toit avec modules PV', '太陽光モジュールのある屋根面'],
  'Wärmepumpe steht im Grundriss': ['Heat pump position in the floor plan', 'Position de la pompe à chaleur sur le plan', '間取り図でのヒートポンプの位置'],
  'Wallbox steht im Grundriss': ['Wallbox position in the floor plan', 'Position de la borne sur le plan', '間取り図での充電器の位置'],
  'Leistungssensoren in W oder kW. Oben, rechts, unten und links beziehen sich auf den Grundriss unten.\n            Auto stellt die Wallbox in den Carport oder die Garage, ohne beides rechts neben das Haus.': ['Power sensors in W or kW. Top, right, bottom and left refer to the floor plan below.\n            Auto places the wallbox in the carport or garage, or to the right of the house if there is neither.', 'Capteurs de puissance en W ou kW. Haut, droite, bas et gauche se rapportent au plan ci-dessous.\n            Auto place la borne dans l’abri voiture ou le garage, sinon à droite de la maison.', '電力センサーの単位はWまたはkW。上・右・下・左は下の間取り図を基準とします。\n            自動では充電器をカーポートまたはガレージに、どちらもない場合は家の右側に配置します。'],
  'Schwankung und Rückblick': ['Variation and history', 'Variation et historique', '変動と履歴'],
  'Zeigt je Raum die Spanne zwischen niedrigster und höchster Temperatur im Zeitraum.': ['Shows, for each room, the range between lowest and highest temperature in the period.', 'Affiche, pour chaque pièce, l’écart entre la température la plus basse et la plus haute de la période.', '期間内の最低温度と最高温度の差を部屋ごとに表示します。'],
  'Blendet in der Karte einen Schieberegler mit Abspielen-Knopf ein.\n            Grundlage für beides sind die Stundenwerte der Langzeitstatistik.\n            24 entspricht einem Tag, 168 einer Woche, 8760 einem Jahr.': ['Shows a slider with a play button in the card.\n            Both are based on the hourly values of the long-term statistics.\n            24 is one day, 168 one week, 8760 one year.', 'Affiche dans la carte un curseur avec un bouton de lecture.\n            Les deux reposent sur les valeurs horaires des statistiques à long terme.\n            24 correspond à un jour, 168 à une semaine, 8760 à un an.', 'カードに再生ボタン付きのスライダーを表示します。\n            どちらも長期統計の1時間ごとの値を使用します。\n            24は1日、168は1週間、8760は1年に相当します。'],
  'Dachform': ['Roof shape', 'Forme du toit', '屋根の形'],
  'Firstrichtung': ['Ridge direction', 'Direction du faîte', '棟の方向'],
  'längs (X)': ['lengthwise (X)', 'en longueur (X)', '横方向 (X)'],
  'quer (Z)': ['crosswise (Z)', 'en largeur (Z)', '縦方向 (Z)'],
  'Grundriss, Räume und Norden': ['Floor plan, rooms and north', 'Plan, pièces et nord', '間取り図、部屋、方位'],
  '+ Etage': ['+ Floor', '+ Étage', '+ フロア'],
  'Vollbild': ['Full screen', 'Plein écran', '全画面'],
  'Vollbild beenden': ['Exit full screen', 'Quitter le plein écran', '全画面を終了'],
  '+ Raum': ['+ Room', '+ Pièce', '+ 部屋'],
  '+ Anbau': ['+ Extension', '+ Annexe', '+ 増築部'],
  'Rückgängig, Strg+Z': ['Undo, Ctrl+Z', 'Annuler, Ctrl+Z', '元に戻す、Ctrl+Z'],
  '&#8630; Rückgängig': ['&#8630; Undo', '&#8630; Annuler', '&#8630; 元に戻す'],
  'Wiederholen, Strg+Y': ['Redo, Ctrl+Y', 'Rétablir, Ctrl+Y', 'やり直す、Ctrl+Y'],
  '&#8631; Wiederholen': ['&#8631; Redo', '&#8631; Rétablir', '&#8631; やり直す'],
  'Kanten rasten an Nachbarräumen und am Hausrand ein': ['Edges snap to neighbouring rooms and the house outline', 'Les bords s’aimantent aux pièces voisines et au contour de la maison', '辺が隣の部屋や家の外周に吸着します'],
  'Magnet': ['Snap', 'Aimant', '吸着'],
  'Grundriss': ['Floor plan', 'Plan', '間取り図'],
  'Raum ziehen verschiebt ihn, die Anfasser an Kanten und Ecken ändern die Größe, in freier Fläche aufziehen legt einen neuen Raum an.\n                  Pfeiltasten verschieben um 10 cm, mit Umschalt um 1 m. Entf löscht, Strg+Z macht rückgängig, Strg+Y wiederholt.': ['Drag a room to move it, use the handles on edges and corners to resize it, drag in an empty area to create a new room.\n                  Arrow keys move by 10 cm, with Shift by 1 m. Del deletes, Ctrl+Z undoes, Ctrl+Y redoes.', 'Glissez une pièce pour la déplacer, utilisez les poignées des bords et des coins pour la redimensionner, tracez dans une zone libre pour créer une pièce.\n                  Les flèches déplacent de 10 cm, avec Maj de 1 m. Suppr supprime, Ctrl+Z annule, Ctrl+Y rétablit.', '部屋をドラッグすると移動、辺や角のハンドルでサイズ変更、空いている場所でドラッグすると新しい部屋を作成します。\n                  矢印キーで10 cm、Shift併用で1 m移動。Delで削除、Ctrl+Zで元に戻し、Ctrl+Yでやり直します。'],
  'Norden': ['North', 'Nord', '北'],
  'Den Pfeil oben rechts im Plan in Richtung Norden ziehen. Ohne Angabe gibt es keinen Nordpfeil und keinen Mond, das Licht fällt dann von schräg vorn.': ['Drag the arrow at the top right of the plan towards north. If not set, there is no north arrow and no moon, and the light comes from the front at an angle.', 'Tirez la flèche en haut à droite du plan vers le nord. Sans indication, il n’y a ni flèche du nord ni lune, et la lumière vient de l’avant en biais.', '間取り図の右上の矢印を北の方向へドラッグします。未設定の場合、方位矢印と月は表示されず、光は斜め前から当たります。'],
  'Bild nach /config/www/ legen und hier als /local/dateiname.png eintragen.': ['Put the image in /config/www/ and enter it here as /local/filename.png.', 'Placez l’image dans /config/www/ et indiquez-la ici sous la forme /local/nomdufichier.png.', '画像を /config/www/ に置き、ここに /local/ファイル名.png と入力します。'],
  'Räume übernehmen von': ['Copy rooms from', 'Reprendre les pièces de', '部屋のコピー元'],
  'Übernehmen': ['Copy', 'Reprendre', 'コピー'],
  'Diese Etage hat schon Räume.': ['This floor already has rooms.', 'Cet étage a déjà des pièces.', 'このフロアにはすでに部屋があります。'],
  'Ersetzen': ['Replace', 'Remplacer', '置き換え'],
  'Ergänzen': ['Add', 'Ajouter', '追加'],
  'Abbrechen': ['Cancel', 'Annuler', 'キャンセル'],
  'Übernimmt Lage, Größe und Typ der Räume, ohne Namen, Farbe und Sensoren.': ['Copies position, size and type of the rooms, without name, colour and sensors.', 'Reprend la position, la taille et le type des pièces, sans nom, couleur ni capteurs.', '部屋の位置、サイズ、種類をコピーします。名前、色、センサーは含みません。'],
  'Etage entfernen': ['Remove floor', 'Supprimer l’étage', 'フロアを削除'],
  'Räume dieser Etage': ['Rooms on this floor', 'Pièces de cet étage', 'このフロアの部屋'],
  'Außentemperatur-Sensor (optional)': ['Outdoor temperature sensor (optional)', 'Capteur de température extérieure (facultatif)', '外気温センサー(任意)'],
  'PV-Leistung (optional)': ['PV power (optional)', 'Puissance PV (facultatif)', '太陽光発電電力(任意)'],
  'Leistung der Wärmepumpe (optional)': ['Heat pump power (optional)', 'Puissance de la pompe à chaleur (facultatif)', 'ヒートポンプの電力(任意)'],
  'Leistung der Wallbox (optional)': ['Wallbox power (optional)', 'Puissance de la borne (facultatif)', '充電器の電力(任意)'],
  'Beim Flachdach werden die Module leicht zur gewählten Seite geneigt, bei mehreren Seiten nebeneinander. Ohne Auswahl liegen sie flach.': ['On a flat roof the modules are tilted slightly towards the selected side, with several sides next to each other. Without a selection they lie flat.', 'Sur un toit plat, les modules sont légèrement inclinés vers le côté choisi, côte à côte s’il y en a plusieurs. Sans sélection, ils sont posés à plat.', '陸屋根ではモジュールが選択した側へ少し傾き、複数選択時は並べて配置されます。選択しない場合は平置きです。'],
  'Das Pultdach hat nur eine Fläche.': ['A shed roof has only one face.', 'Le toit à un pan n’a qu’une seule surface.', '片流れ屋根の面は1つだけです。'],
  'Mehrere Flächen sind möglich, etwa Ost und West. Ohne Auswahl die Fläche, die am meisten nach Süden zeigt, ohne festgelegten Norden die untere. Die Himmelsrichtungen folgen aus dem Nordpfeil im Grundriss.': ['Several faces are possible, such as east and west. Without a selection, the face pointing most to the south is used, or the bottom one if north is not set. The directions follow from the north arrow in the floor plan.', 'Plusieurs pans sont possibles, par exemple est et ouest. Sans sélection, c’est le pan le plus orienté au sud, ou celui du bas si le nord n’est pas défini. Les orientations découlent de la flèche du nord sur le plan.', '東と西など複数の面を選べます。選択しない場合は最も南向きの面、北が未設定の場合は下側の面になります。方角は間取り図の方位矢印で決まります。'],
  'Fenster- und Türkontakte (optional)': ['Window and door contacts (optional)', 'Contacts de fenêtre et de porte (facultatif)', '窓・ドアの開閉センサー(任意)'],
  'entfernen': ['remove', 'supprimer', '削除'],
  '+ Kontakt': ['+ Contact', '+ Contact', '+ 開閉センサー'],
  'Noch keine Räume. Im Plan aufziehen oder mit „+ Raum“ anlegen.': ['No rooms yet. Draw one in the plan or add one with “+ Room”.', 'Aucune pièce pour l’instant. Tracez-en une sur le plan ou ajoutez-la avec « + Pièce ».', 'まだ部屋がありません。間取り図でドラッグするか「+ 部屋」で追加してください。'],
  'ohne Namen': ['no name', 'sans nom', '名前なし'],
  'Raum löschen': ['Delete room', 'Supprimer la pièce', '部屋を削除'],
  'löschen': ['delete', 'supprimer', '削除'],
  'Gestrichelt: Hauptbaukörper, außerhalb Anbauten': ['Dashed: main building, extensions outside', 'Pointillés : bâtiment principal, annexes à l’extérieur', '破線: 母屋、外側は増築部'],
  'Nordpfeil rechts: ziehen zum Ändern': ['North arrow on the right: drag to change', 'Flèche du nord à droite : glisser pour modifier', '右の方位矢印: ドラッグで変更'],
  'Norden festlegen: Pfeil rechts nach Norden ziehen': ['Set north: drag the arrow on the right to north', 'Définir le nord : tirer la flèche de droite vers le nord', '北を設定: 右の矢印を北へドラッグ'],
  'Ausgewählter Raum': ['Selected room', 'Pièce sélectionnée', '選択した部屋'],
  'Kein Raum ausgewählt. Im Plan auf einen Raum klicken oder einen neuen aufziehen.': ['No room selected. Click a room in the plan or draw a new one.', 'Aucune pièce sélectionnée. Cliquez sur une pièce du plan ou tracez-en une nouvelle.', '部屋が選択されていません。間取り図の部屋をクリックするか、新しい部屋を描いてください。'],
  'Raumname (optional)': ['Room name (optional)', 'Nom de la pièce (facultatif)', '部屋の名前(任意)'],
  'Raumtyp (frei wählbar)': ['Room type (any text)', 'Type de pièce (texte libre)', '部屋の種類(自由入力可)'],
  'z.B. Hobbyraum': ['e.g. hobby room', 'p. ex. salle de loisirs', '例: 趣味の部屋'],
  'Farbe ohne Sensor': ['Colour without sensor', 'Couleur sans capteur', 'センサーなしの色'],
  'Farbe des Typs': ['Type colour', 'Couleur du type', '種類の色'],
  'Temperatur-Sensor (optional)': ['Temperature sensor (optional)', 'Capteur de température (facultatif)', '温度センサー(任意)'],
  'Feuchte-Sensor (optional)': ['Humidity sensor (optional)', 'Capteur d’humidité (facultatif)', '湿度センサー(任意)'],
  'Position X in m': ['Position X in m', 'Position X en m', '位置 X(m)'],
  'Position Z in m': ['Position Z in m', 'Position Z en m', '位置 Z(m)'],
  'Breite in m': ['Width in m', 'Largeur en m', '幅(m)'],
  'Tiefe in m': ['Depth in m', 'Profondeur en m', '奥行(m)'],
  'Raum duplizieren': ['Duplicate room', 'Dupliquer la pièce', '部屋を複製'],
  'Drehbares 3D-Haus mit Etagen, Temperatur, Luftfeuchtigkeit, Außentemperatur und Schwankung': ['Rotatable 3D house with floors, temperature, humidity, outdoor temperature and variation', 'Maison 3D orientable avec étages, température, humidité, température extérieure et variation', '回転できる3Dの家。フロア、温度、湿度、外気温、変動を表示'],
};
let uiHass = null;
function uiLang() {
  const hass = uiHass || document.querySelector('home-assistant')?.hass;
  const raw = hass?.locale?.language || hass?.language || navigator.language || 'en';
  const short = String(raw).slice(0, 2).toLowerCase();
  return short === 'de' || TEXT_LANGS.includes(short) ? short : 'en';
}
function T(text, vars) {
  const i = TEXT_LANGS.indexOf(uiLang());
  let out = (i >= 0 && TEXTS[text]?.[i]) || text;
  for (const key in vars) out = out.split(`{${key}}`).join(vars[key]);
  return out;
}

const DEFAULT_THETA = Math.PI * 0.25;
const DEFAULT_PHI = Math.PI * 0.34;
const NO_VALUE = 0x8892a0;
const HOUR = 3600 * 1000;
const EXPLODE_GAP = 3.5;      // größter zusätzlicher Abstand zwischen zwei Etagen in m

const ROOF_TYPES = [
  { value: 'flat',  get label() { return T('Flachdach'); } },
  { value: 'gable', get label() { return T('Satteldach'); } },
  { value: 'hip',   get label() { return T('Walmdach'); } },
  { value: 'mono',  get label() { return T('Pultdach'); } }
];

// alias: frühere Schreibweisen, damit ältere Konfigurationen ihre Farbe behalten
const ROOM_TYPES = [
  { value: 'room',    label: 'Wohnraum',        color: 0x8892a0 },
  { value: 'hall',    label: 'Flur',            color: 0x6f7e8a },
  { value: 'stairs',  label: 'Treppenhaus',     color: 0xb0763f },
  { value: 'bath',    label: 'Bad',             color: 0x5f8fa6 },
  { value: 'kitchen', label: 'Küche',           color: 0x8a7f6a, alias: ['Kueche'] },
  { value: 'utility', label: 'Wirtschaftsraum', color: 0x68806c },
  { value: 'storage', label: 'Abstellraum',     color: 0x6b6b78 },
  { value: 'garage',  label: 'Garage',          color: 0x565660 },
  { value: 'carport', label: 'Carport',         color: 0x4f6470, open: true },
  { value: 'annex',   label: 'Anbau',           color: 0x7d6a8f }
];

const TEMP_SCALE = [
  { max: 15,       color: 0x2f6bff, get label() { return T('bis 15 °C'); } },
  { max: 18,       color: 0x28c0e8, get label() { return T('15 bis 18 °C'); } },
  { max: 22,       color: 0x2ecc71, get label() { return T('18 bis 22 °C'); } },
  { max: 25,       color: 0xf1c40f, get label() { return T('22 bis 25 °C'); } },
  { max: Infinity, color: 0xe8582c, get label() { return T('über 25 °C'); } }
];

const HUM_SCALE = [
  { max: 30,       color: 0xe8a33d, get label() { return T('bis 30 %, trocken'); } },
  { max: 40,       color: 0x9ccc65, get label() { return T('30 bis 40 %'); } },
  { max: 60,       color: 0x2ecc71, get label() { return T('40 bis 60 %, gut'); } },
  { max: 70,       color: 0xf1c40f, get label() { return T('60 bis 70 %'); } },
  { max: Infinity, color: 0x3a7bd5, get label() { return T('über 70 %, feucht'); } }
];

const FLUCT_SCALE = [
  { max: 1,        color: 0x2ecc71, get label() { return T('bis 1 K, stabil'); } },
  { max: 2,        color: 0x9ccc65, get label() { return T('1 bis 2 K'); } },
  { max: 3,        color: 0xf1c40f, get label() { return T('2 bis 3 K'); } },
  { max: 4,        color: 0xe8a33d, get label() { return T('3 bis 4 K'); } },
  { max: Infinity, color: 0xe8582c, get label() { return T('über 4 K, unruhig'); } }
];

const MODES = [
  { value: 'temp',  get label() { return T('Temp'); } },
  { value: 'hum',   get label() { return T('Feuchte'); } },
  { value: 'both',  get label() { return T('Beides'); } },
  { value: 'fluct', get label() { return T('Schwankung'); } }
];

const SENSOR_DOMAINS = {
  temp:    ['sensor', 'climate', 'number', 'input_number'],
  hum:     ['sensor', 'climate', 'number', 'input_number'],
  out:     ['sensor', 'weather', 'climate', 'number', 'input_number'],
  power:   ['sensor', 'number', 'input_number'],
  contact: ['binary_sensor']
};

const OPEN_COLOR = 0xff3b30;
const CONTACT_CLASSES = ['window', 'door', 'garage_door', 'opening'];

// Einheiten der Geräteklasse power in Home Assistant, umgerechnet in Watt
const POWER_FACTORS = { mW: 0.001, W: 1, kW: 1000, MW: 1e6, GW: 1e9, TW: 1e12 };
const FLOW_MIN_W = 5;          // darunter gilt ein Fluss als ruhend
const SIDES = [
  { value: 'top',    get label() { return T('Oben'); } },
  { value: 'right',  get label() { return T('Rechts'); } },
  { value: 'bottom', get label() { return T('Unten'); } },
  { value: 'left',   get label() { return T('Links'); } }
];
// label im Infofeld, tag auf dem kleinen Schild im Bild
const ENERGY_ITEMS = [
  { key: 'pv', field: 'pv_entity',       get label() { return T('PV'); },         get tag() { return T('PV'); },      color: 0xffc400 },
  { key: 'hp', field: 'heatpump_entity', get label() { return T('Wärmepumpe'); }, get tag() { return T('WP'); },      color: 0x4fc3f7 },
  { key: 'wb', field: 'wallbox_entity',  get label() { return T('Wallbox'); },    get tag() { return T('Wallbox'); }, color: 0x7ed957 }
];
const TAG_PX = 22;             // Höhe der Energieschilder in Bildpunkten
// Himmelsrichtung, in die eine Seite des Grundrisses zeigt, wenn oben Norden ist
const SIDE_AZ = { top: 0, right: 90, bottom: 180, left: 270 };

// Menüeinstellungen je Benutzer in Home Assistant, über frontend/set_user_data.
// Der Schlüssel enthält den Titel der Karte, Karten mit gleichem Titel teilen
// sich die Einstellungen. Der Zwischenspeicher gilt für alle Karten der Seite.
const PREFS_KEY = 'house_3d_card';
const PREFS_CACHE = new Map();
const COMPASS8 = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];

// Darstellungen der Karte, im Menü umschaltbar
const STYLES = [
  { value: 'dollhouse', get label() { return T('Puppenhaus'); } },
  { value: 'thermal',   get label() { return T('Wärmebild'); } },
  { value: 'hologram',  get label() { return T('Hologramm'); } },
  { value: 'columns',   get label() { return T('Säulen'); } },
  { value: 'classic',   get label() { return T('Klassisch'); } }
];
const TAG_STYLES = ['hologram', 'columns'];        // Werte stehen auf Schildern über dem Raum
const SHADOW_STYLES = ['dollhouse', 'columns'];    // mit Schatten nach Sonnenstand
// Farbverlauf einer Wärmebildkamera, von kalt nach warm
const IR_STOPS = [[0, 0x05010f], [0.15, 0x26105e], [0.32, 0x62198e], [0.48, 0xae2671],
  [0.62, 0xe8503a], [0.78, 0xf8962b], [0.9, 0xfde35a], [1, 0xfffbe6]];
const HOLO_CYAN = 0x38e1ff;

// Himmel und Boden nach Sonnenhöhe in Grad: top oben am Himmel, hor am Horizont,
// ground der Boden. Dazwischen wird gleitend gemischt.
// cloud ist die Farbe der Wolken, ca ihre Menge
const SKY_KEYS = [
  { el: -12, top: 0x050814, hor: 0x111a2e, ground: 0x14181c, cloud: 0x1c2236, ca: 0.3 },
  { el: -4,  top: 0x0c1530, hor: 0x2a2f4d, ground: 0x1b1f24, cloud: 0x7a4f6e, ca: 0.5 },
  { el: 0,   top: 0x1d2c55, hor: 0xd98a5f, ground: 0x2c302f, cloud: 0xff8fa0, ca: 0.85 },
  { el: 6,   top: 0x325d99, hor: 0xe9c49a, ground: 0x3e463f, cloud: 0xffe6c8, ca: 0.85 },
  { el: 20,  top: 0x2f6db5, hor: 0xbcd7ef, ground: 0x4b574d, cloud: 0xffffff, ca: 0.8 }
];
// Ohne Standort und ohne sun.sun bleibt es beim neutralen dunklen Grund ohne Wolken
const SKY_NONE = { top: 0x12141a, hor: 0x1d222b, ground: 0x1c2026, cloud: 0x2a2f3a, ca: 0 };

const SKY_VS = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FS = `
uniform vec3 top;
uniform vec3 hor;
uniform vec3 low;
uniform sampler2D clouds;
uniform vec3 cloudCol;
uniform float cloudAmt;
uniform float cloudShift;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 c = h > 0.0 ? mix(hor, top, pow(min(1.0, h * 1.6), 0.7)) : mix(hor, low, min(1.0, -h * 4.0));
  float v = (h + 0.22) / 0.5;
  if (cloudAmt > 0.0 && v > 0.0 && v < 1.0) {
    float u = atan(d.x, -d.z) / 6.2831853 + 0.5 + cloudShift;
    vec4 w = texture2D(clouds, vec2(u, v));
    float a = w.a * cloudAmt * smoothstep(0.0, 0.14, v) * (1.0 - smoothstep(0.6, 1.0, v));
    c = mix(c, cloudCol * w.rgb, a);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// Gespeicherte Blickwinkel je Karte, damit ein Neuaufbau die Ansicht behält
const VIEW_STORE = new Map();

/* ========================== Hilfsfunktionen ========================== */

function stableStringify(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort()
    .map((k) => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
}

function clampNum(v, min, max, fallback) {
  const n = parseFloat(v);
  if (isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function hasValue(v) {
  return !(v === undefined || v === null || v === '' || isNaN(parseFloat(v)));
}

function toCss(n) {
  return '#' + (n >>> 0).toString(16).padStart(6, '0');
}

// Vom Benutzer eingegebene Texte landen in HTML und werden deshalb maskiert
function esc(v) {
  return String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function scaleColor(scale, v) {
  if (!hasValue(v)) return null;
  const n = parseFloat(v);
  for (const s of scale) if (n <= s.max) return s.color;
  return scale[scale.length - 1].color;
}

function tempColorHex(v) {
  const c = scaleColor(TEMP_SCALE, v);
  return c === null ? NO_VALUE : c;
}

function humColorHex(v) {
  return scaleColor(HUM_SCALE, v);
}

function fluctColorHex(v) {
  return scaleColor(FLUCT_SCALE, v);
}

// Erkennt die Bezeichnung in jeder Sprache, egal in welcher sie eingetragen wurde
function findRoomType(type) {
  const t = String(type || '').trim().toLowerCase();
  if (!t) return null;
  return ROOM_TYPES.find((r) => r.value === t || [r.label, ...(TEXTS[r.label] || [])].some((x) => x.toLowerCase() === t) ||
    (r.alias || []).some((a) => a.toLowerCase() === t)) || null;
}

function roomTypeColor(type) {
  const t = findRoomType(type);
  return t ? t.color : NO_VALUE;
}

function roomTypeLabel(type) {
  const t = findRoomType(type);
  if (t) return T(t.label);
  const own = String(type || '').trim();
  return own !== '' ? own : T('Wohnraum');
}

// Offene Bauteile wie der Carport haben keine geschlossenen Wände
function roomTypeIsOpen(type) {
  const t = findRoomType(type);
  return !!(t && t.open);
}

// Eigene Farbe hat Vorrang, sonst die des bekannten Typs
function roomColor(room) {
  if (room && typeof room.color === 'string' && /^#[0-9a-f]{6}$/i.test(room.color)) {
    return parseInt(room.color.slice(1), 16);
  }
  return roomTypeColor(room && room.type);
}

function displayName(room, index) {
  const nm = String((room && room.name) || '').trim();
  return nm !== '' ? nm : T('Raum {n}', { n: index + 1 });
}

function domainOf(id) {
  return String(id || '').split('.')[0];
}

// Temperatur einer Entität: climate liefert sie als Attribut, weather ebenso,
// sonst steht sie im Zustand
function readTemp(id, st) {
  if (!st) return undefined;
  const a = st.attributes || {};
  if (a.current_temperature !== undefined && a.current_temperature !== null) return a.current_temperature;
  if (domainOf(id) === 'weather') return a.temperature;
  return st.state;
}

function readHum(id, st) {
  if (!st) return undefined;
  const a = st.attributes || {};
  if (a.current_humidity !== undefined && a.current_humidity !== null) return a.current_humidity;
  if (domainOf(id) === 'weather') return a.humidity;
  return st.state;
}

// Passt eine Entität zur gesuchten Messgröße? Grundlage für die Vorschlagslisten.
function matchesKind(kind, id, st) {
  const dom = domainOf(id);
  if (SENSOR_DOMAINS[kind].indexOf(dom) < 0) return false;
  const a = (st && st.attributes) || {};
  if (kind === 'contact') return CONTACT_CLASSES.indexOf(String(a.device_class || '')) >= 0;
  if (dom === 'weather') return kind === 'out';
  if (dom === 'climate') return kind === 'hum' ? a.current_humidity !== undefined : a.current_temperature !== undefined;
  const unit = String(a.unit_of_measurement || '');
  const dc = String(a.device_class || '');
  if (kind === 'hum') {
    return dc === 'humidity' || (unit === '%' && /feucht|humid/i.test(id + ' ' + (a.friendly_name || '')));
  }
  if (kind === 'power') return dc === 'power' || POWER_FACTORS[unit] !== undefined;
  return dc === 'temperature' || unit === '°C' || unit === '°F' || unit === 'K';
}

/* ========================== Sonnenstand ========================== */

// Vereinfachtes Verfahren des U.S. Naval Observatory. Abweichung unter einem
// Grad, für die Darstellung mehr als ausreichend. Azimut im Uhrzeigersinn ab Norden.
function sunPosition(ms, lat, lon) {
  const rad = Math.PI / 180;
  const d = ms / 86400000 - 10957.5;                 // Tage seit 1.1.2000, 12 Uhr Weltzeit
  const g = (357.529 + 0.98560028 * d) * rad;        // mittlere Anomalie
  const q = 280.459 + 0.98564736 * d;                // mittlere Länge
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;         // Schiefe der Ekliptik
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24;
  const H = (gmst * 15 + lon) * rad - ra;            // Stundenwinkel
  const phi = lat * rad;
  const el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
  return { azimuth: ((az / rad) % 360 + 360) % 360, elevation: el / rad };
}

// Richtung im Modell zu einer Himmelsrichtung. north ist die Himmelsrichtung der
// oberen Grundrisskante: 0 Nord, 90 Ost, 180 Süd, 270 West.
function compassToScene(azimuthDeg, elevationDeg, north) {
  const rad = Math.PI / 180;
  const a = (azimuthDeg - north) * rad;
  const el = (elevationDeg || 0) * rad;
  return { x: Math.cos(el) * Math.sin(a), y: Math.sin(el), z: -Math.cos(el) * Math.cos(a) };
}

function makeCompassTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const c = 128;
    ctx.clearRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.arc(c, c, 104, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13,15,20,0.85)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#5d6675';
    ctx.stroke();
    // Nadel: Norden rot, Süden grau
    ctx.beginPath();
    ctx.moveTo(c, c - 78); ctx.lineTo(c + 16, c); ctx.lineTo(c - 16, c); ctx.closePath();
    ctx.fillStyle = '#ff5a4f';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(c, c + 78); ctx.lineTo(c + 16, c); ctx.lineTo(c - 16, c); ctx.closePath();
    ctx.fillStyle = '#9aa3b2';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 34px sans-serif';
    ctx.fillStyle = '#ff5a4f';
    ctx.fillText('N', c, 22);
    ctx.fillStyle = '#c8cfdb';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('S', c, 234);
    ctx.fillText('O', 234, c);
    ctx.fillText('W', 22, c);
  }
  return canvasTexture(THREE, cv);
}

/* ========================== Zahlenformat ========================== */

// Zahlen im Format der Sprach- und Zahleneinstellung des Benutzers
function resolveLocale(hass) {
  const loc = hass && hass.locale;
  const lang = (loc && loc.language) || (hass && hass.language) || uiLang();
  switch (loc && loc.number_format) {
    case 'comma_decimal': return 'en-US';
    case 'decimal_comma': return 'de';
    case 'space_comma': return 'fr';
    case 'system': return undefined;
    default: return lang;
  }
}

class Fmt {
  constructor(locale) {
    this.locale = locale;
    this.cache = {};
  }

  nf(min, max) {
    const k = min + ':' + max;
    if (!this.cache[k]) {
      const opt = { minimumFractionDigits: min, maximumFractionDigits: max };
      try {
        this.cache[k] = new Intl.NumberFormat(this.locale, opt);
      } catch (e) {
        this.cache[k] = new Intl.NumberFormat('de', opt);
      }
    }
    return this.cache[k];
  }

  num(v, min, max) {
    if (!hasValue(v)) return '--';
    return this.nf(min, max === undefined ? min : max).format(parseFloat(v));
  }

  temp(v)   { return this.num(v, 1); }
  hum(v)    { return this.num(v, 0); }
  kelvin(v) { return this.num(v, 1); }
  dim(v)    { return this.num(v, 0, 2); }

  // 850 W, ab 1000 W in kW mit einer Nachkommastelle
  power(w) {
    if (!hasValue(w)) return '--';
    const v = parseFloat(w);
    const a = Math.abs(v);
    if (Math.round(a) >= 1e6) return this.num(v / 1e6, 2) + ' MW';
    if (Math.round(a) >= 1000) return this.num(v / 1000, 1) + ' kW';
    return this.num(v, 0) + ' W';
  }

  time(ms) {
    const opt = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };
    try {
      return new Date(ms).toLocaleString(this.locale, opt);
    } catch (e) {
      return new Date(ms).toLocaleString('de-DE', opt);
    }
  }
}

const FMT_CACHE = new Map();

function fmtFor(hass) {
  const loc = resolveLocale(hass);
  const key = String(loc);
  if (!FMT_CACHE.has(key)) FMT_CACHE.set(key, new Fmt(loc));
  return FMT_CACHE.get(key);
}

/* ========================== Konfiguration ========================== */

const DEFAULT_CONFIG = () => ({
  type: 'custom:house-3d-card',
  title: '',
  opacity: 40,
  display: 'temp',
  style: 'dollhouse',
  house: { width: 12, depth: 10 },
  roof: { type: 'gable', height: 3, overhang: 0.4, axis: 'x' },
  outdoor: { temp_entity: '' },
  orientation: {},
  energy: { pv_entity: '', pv_peak: 10, pv_faces: [], heatpump_entity: '', heatpump_side: 'right', wallbox_entity: '', wallbox_side: 'auto' },
  fluctuation: { hours: 24 },
  history: { hours: 0 },
  floors: [
    { name: T('Erdgeschoss'), height: 2.6, floorplan: '', rooms: [] }
  ]
});

function cleanEntity(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function cleanList(v) {
  const arr = Array.isArray(v) ? v : (typeof v === 'string' ? v.split(',') : []);
  return arr.filter((x) => typeof x === 'string').map((x) => x.trim()).filter((x, i, a) => x && a.indexOf(x) === i);
}

// binary_sensor: on bedeutet offen. Abdeckungen wie Garagentore melden open.
function contactIsOpen(st) {
  return !!st && (st.state === 'on' || st.state === 'open' || st.state === 'opening');
}

function contactText(open, states) {
  if (!open.length) return '';
  if (open.length > 1) return T('{n} offen', { n: open.length });
  const st = states && states[open[0]];
  const dc = String((st && st.attributes && st.attributes.device_class) || '');
  if (dc === 'window') return T('Fenster offen');
  if (dc === 'door') return T('Tür offen');
  if (dc === 'garage_door') return T('Tor offen');
  return T('offen');
}

// Leistung in Watt. Ohne Einheit wird Watt angenommen.
function toWatts(v, unit) {
  if (!hasValue(v)) return undefined;
  const f = POWER_FACTORS[String(unit === undefined || unit === null ? 'W' : unit).trim()];
  return parseFloat(v) * (f === undefined ? 1 : f);
}

function readPower(st) {
  if (!st) return undefined;
  return toWatts(st.state, st.attributes && st.attributes.unit_of_measurement);
}

function skyAt(el) {
  if (typeof el !== 'number' || isNaN(el)) return SKY_NONE;
  const k = SKY_KEYS;
  if (el <= k[0].el) return k[0];
  for (let i = 1; i < k.length; i++) {
    if (el <= k[i].el) {
      const t = (el - k[i - 1].el) / (k[i].el - k[i - 1].el);
      return {
        top: mixColor(k[i - 1].top, k[i].top, t),
        hor: mixColor(k[i - 1].hor, k[i].hor, t),
        ground: mixColor(k[i - 1].ground, k[i].ground, t),
        cloud: mixColor(k[i - 1].cloud, k[i].cloud, t),
        ca: k[i - 1].ca + (k[i].ca - k[i - 1].ca) * t
      };
    }
  }
  return k[k.length - 1];
}

function compassName(az) {
  return T(COMPASS8[Math.round((((az % 360) + 360) % 360) / 45) % 8]);
}

// Seiten im Grundriss, zu denen die Dachflächen einer Dachform abfallen.
// Das Flachdach bekommt aufgeständerte Module, dort ist jede Seite möglich.
function pvSidesFor(roof) {
  if (roof.type === 'gable') return roof.axis === 'z' ? ['left', 'right'] : ['top', 'bottom'];
  if (roof.type === 'mono') return roof.axis === 'z' ? ['left'] : ['top'];
  return ['top', 'right', 'bottom', 'left'];
}

// Mischfarbe zwischen a und b, t von 0 bis 1
function mixColor(a, b, t) {
  const k = clamp(t, 0, 1);
  const ch = (c, sh) => (c >> sh) & 255;
  const m = (sh) => Math.round(ch(a, sh) + (ch(b, sh) - ch(a, sh)) * k);
  return (m(16) << 16) | (m(8) << 8) | m(0);
}

// Farbe auf einem Verlauf aus Paaren von Anteil und Farbe, v von 0 bis 1
function rampHex(stops, v) {
  const x = clamp(v, 0, 1);
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) return mixColor(stops[i - 1][1], stops[i][1], (x - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
}

// Wandstücke aus den Raumrechtecken. Gemeinsame Kanten zählen einmal, n gleich 1
// bedeutet Außenwand. Kanten, die nur offene Räume wie den Carport begrenzen,
// bleiben ohne Wand.
function wallSegments(rooms) {
  const m = new Map();
  rooms.forEach((o) => {
    [[o.x0, o.z0, o.x1, o.z0], [o.x1, o.z0, o.x1, o.z1], [o.x0, o.z1, o.x1, o.z1], [o.x0, o.z0, o.x0, o.z1]].forEach((s) => {
      const k = s.map((v) => v.toFixed(2)).join(',');
      const cur = m.get(k);
      if (cur) {
        cur.n++;
        cur.open = cur.open && o.open;
      } else {
        m.set(k, { s: s, n: 1, open: o.open });
      }
    });
  });
  return [...m.values()];
}

// Bodenart nach Raumtyp: Fliesen in Bad, Küche und Wirtschaftsraum, Beton in
// Garage und Carport, sonst Holz
function floorKind(type) {
  const t = findRoomType(type);
  const v = t ? t.value : '';
  if (v === 'bath' || v === 'kitchen' || v === 'utility') return 'tile';
  if (v === 'garage' || v === 'carport') return 'concrete';
  return 'wood';
}

// Zeichenflächen werden einmal je Seite erzeugt und von allen Karten geteilt
const CANVAS_CACHE = {};
function cachedCanvas(key, w, h, draw) {
  if (!CANVAS_CACHE[key]) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    if (ctx) draw(ctx);
    CANVAS_CACHE[key] = cv;
  }
  return CANVAS_CACHE[key];
}

function gradientFill(ctx, g, stops, fallback) {
  if (g && typeof g.addColorStop === 'function') {
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = fallback;
  }
}

function floorCanvas(kind) {
  return cachedCanvas('floor-' + kind, 256, 256, (x) => {
    if (kind === 'wood') {
      x.fillStyle = '#c69c6d';
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) {
        const l = 0.92 + ((i * 37) % 10) / 50;
        x.fillStyle = 'rgba(' + Math.round(150 * l) + ',' + Math.round(105 * l) + ',' + Math.round(62 * l) + ',0.35)';
        x.fillRect(0, i * 32, 256, 32);
        x.fillStyle = 'rgba(70,45,25,0.55)';
        x.fillRect(0, i * 32, 256, 2);
        x.fillRect((i * 97) % 256, i * 32, 2, 32);
        x.strokeStyle = 'rgba(90,60,30,0.18)';
        for (let k = 0; k < 4; k++) {
          const yy = i * 32 + 6 + k * 7;
          x.beginPath();
          x.moveTo(0, yy);
          x.bezierCurveTo(80, yy + 3, 170, yy - 3, 256, yy + 1);
          x.stroke();
        }
      }
      return;
    }
    x.fillStyle = kind === 'tile' ? '#e3e7ec' : '#a9adb2';
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = kind === 'tile' ? '#b8c0ca' : '#94989e';
    x.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke();
      x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke();
    }
  });
}

// Runder Schein, innen kräftig, zum Rand durchsichtig
function radialCanvas() {
  return cachedCanvas('radial', 256, 256, (x) => {
    const g = typeof x.createRadialGradient === 'function' ? x.createRadialGradient(128, 128, 0, 128, 128, 128) : null;
    gradientFill(x, g, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.7)'], [1, 'rgba(255,255,255,0)']], 'rgba(255,255,255,0.6)');
    x.fillRect(0, 0, 256, 256);
  });
}

// Unten deckend, nach oben auslaufend
function riseCanvas() {
  return cachedCanvas('rise', 4, 256, (x) => {
    const g = typeof x.createLinearGradient === 'function' ? x.createLinearGradient(0, 0, 0, 256) : null;
    gradientFill(x, g, [[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,1)']], 'rgba(255,255,255,0.5)');
    x.fillRect(0, 0, 4, 256);
  });
}

// Ein Meter Raster mit feiner Mittellinie
function holoGridCanvas() {
  return cachedCanvas('holo', 128, 128, (x) => {
    x.clearRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(255,255,255,0.9)';
    x.lineWidth = 2;
    x.strokeRect(1, 1, 126, 126);
    x.strokeStyle = 'rgba(255,255,255,0.35)';
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(64, 0); x.lineTo(64, 128);
    x.moveTo(0, 64); x.lineTo(128, 64);
    x.stroke();
  });
}

// Wärmebild eines Grundrisses als Bildpunkte. Im Raum überwiegt sein eigener
// Wert, zu den Nachbarn hin geht es weich über. Räume ohne Wert sind schraffiert.
function heatPixels(rooms, x0, z0, ppm, W, H) {
  const buf = new Uint8ClampedArray(W * H * 4);
  const known = rooms.filter((o) => o.v !== null);
  for (let j = 0; j < H; j++) {
    const pz = z0 + (j + 0.5) / ppm;
    for (let i = 0; i < W; i++) {
      const px = x0 + (i + 0.5) / ppm;
      let own = null;
      for (const o of rooms) {
        if (px >= o.x0 && px <= o.x1 && pz >= o.z0 && pz <= o.z1) { own = o; break; }
      }
      if (!own) continue;
      const k = (j * W + i) * 4;
      let r, g, b;
      if (own.v === null || !known.length) {
        const hatch = ((i + j) % 14) < 2;
        r = hatch ? 70 : 28; g = hatch ? 74 : 30; b = hatch ? 86 : 38;
      } else {
        let sw = 0, sv = 0;
        for (const o of known) {
          const dx = Math.max(o.x0 - px, 0, px - o.x1);
          const dz = Math.max(o.z0 - pz, 0, pz - o.z1);
          const dc = (px - o.cx) * (px - o.cx) + (pz - o.cz) * (pz - o.cz);
          const w = (o === own ? 3 : 1) / (dx * dx + dz * dz + 0.15 * dc + 0.25);
          sw += w;
          sv += w * o.v;
        }
        // Leichtes Rauschen wie bei einer echten Wärmebildkamera
        const n = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
        const hex = rampHex(IR_STOPS, sv / sw + (n - Math.floor(n) - 0.5) * 0.02);
        r = (hex >> 16) & 255; g = (hex >> 8) & 255; b = hex & 255;
      }
      buf[k] = r; buf[k + 1] = g; buf[k + 2] = b; buf[k + 3] = 255;
    }
  }
  return buf;
}

// Reproduzierbare Zufallszahlen, damit Sterne, Wolken und Bäume immer gleich liegen
function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Mondstand mit Azimut ab Norden. Vereinfachte Formeln von Astronomy Answers
// (aa.quae.nl), wie sie auch die Bibliothek SunCalc verwendet.
function moonPosition(ms, lat, lon) {
  const rad = Math.PI / 180;
  const d = ms / 86400000 - 10957.5;
  const e = rad * 23.4397;
  const L = rad * (218.316 + 13.176396 * d);
  const M = rad * (134.963 + 13.064993 * d);
  const F = rad * (93.272 + 13.229350 * d);
  const l = L + rad * 6.289 * Math.sin(M);
  const b = rad * 5.128 * Math.sin(F);
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const H = rad * (280.16 + 360.9856235 * d) + rad * lon - ra;
  const phi = rad * lat;
  let h = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const hr = Math.max(h, 0);
  h += 0.0002967 / Math.tan(hr + 0.00312536 / (hr + 0.08901179));   // Lichtbrechung am Horizont
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) + Math.PI;
  return { azimuth: ((az / rad) % 360 + 360) % 360, elevation: h / rad };
}

// Beleuchteter Anteil des Mondes und ob er zunimmt
function moonIllumination(ms) {
  const rad = Math.PI / 180;
  const d = ms / 86400000 - 10957.5;
  const e = rad * 23.4397;
  const ra = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const de = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const Ms = rad * (357.5291 + 0.98560028 * d);
  const Ls = Ms + rad * (1.9148 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms) + 0.0003 * Math.sin(3 * Ms)) + rad * 102.9372 + Math.PI;
  const sRa = ra(Ls, 0), sDec = de(Ls, 0);
  const M = rad * (134.963 + 13.064993 * d);
  const l = rad * (218.316 + 13.176396 * d) + rad * 6.289 * Math.sin(M);
  const b = rad * 5.128 * Math.sin(rad * (93.272 + 13.229350 * d));
  const mRa = ra(l, b), mDec = de(l, b);
  const mDist = 385001 - 20905 * Math.cos(M);
  const sDist = 149598000;
  const phi = Math.acos(Math.sin(sDec) * Math.sin(mDec) + Math.cos(sDec) * Math.cos(mDec) * Math.cos(sRa - mRa));
  const inc = Math.atan2(sDist * Math.sin(phi), mDist - sDist * Math.cos(phi));
  const angle = Math.atan2(Math.cos(sDec) * Math.sin(sRa - mRa),
    Math.sin(sDec) * Math.cos(mDec) - Math.cos(sDec) * Math.sin(mDec) * Math.cos(sRa - mRa));
  return { fraction: (1 + Math.cos(inc)) / 2, waxing: angle < 0 };
}

// Mondscheibe mit Phase. Auf der Nordhalbkugel ist der zunehmende Mond rechts hell.
function drawMoon(ctx, size, fraction, waxing, south) {
  const c = size / 2, r = size / 2 - 4;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(170,180,200,0.22)';
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  if (waxing === south) {
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.arc(c, c, r, -Math.PI / 2, Math.PI / 2, false);
  if (typeof ctx.ellipse === 'function') ctx.ellipse(c, c, r * Math.abs(1 - 2 * fraction), r, 0, Math.PI / 2, -Math.PI / 2, fraction < 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function grayHex(v) {
  const g = Math.round(clamp(v, 0, 1) * 255);
  return (g << 16) | (g << 8) | g;
}

// Wolkenband rund um den Horizont, nahtlos in der Breite
function cloudCanvas() {
  return cachedCanvas('clouds', 1024, 128, (x) => {
    x.clearRect(0, 0, 1024, 128);
    const rnd = seeded(11);
    // Jede Wolke aus mehreren Ballen, unten ein grauer Schatten, oben hell
    const puff = (bx, by, br, inner, outer) => {
      [-1024, 0, 1024].forEach((dx) => {
        const g = typeof x.createRadialGradient === 'function' ? x.createRadialGradient(bx + dx, by, 0, bx + dx, by, br) : null;
        gradientFill(x, g, [[0, inner], [1, outer]], inner);
        x.beginPath();
        x.arc(bx + dx, by, br, 0, Math.PI * 2);
        x.fill();
      });
    };
    for (let c = 0; c < 20; c++) {
      const cx = rnd() * 1024, cy = 34 + rnd() * 72, sz = 9 + rnd() * 13;
      const n = 5 + Math.floor(rnd() * 6);
      const balls = [];
      for (let k = 0; k < n; k++) {
        balls.push([cx + (rnd() - 0.5) * sz * 5, cy + (rnd() - 0.5) * sz * 0.8, sz * (0.6 + rnd() * 0.8)]);
      }
      balls.forEach((b) => puff(b[0], b[1] + b[2] * 0.35, b[2], 'rgba(160,172,192,0.45)', 'rgba(160,172,192,0)'));
      balls.forEach((b) => puff(b[0], b[1], b[2], 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)'));
    }
  });
}

function lawnCanvas() {
  return cachedCanvas('lawn', 256, 256, (x) => {
    x.fillStyle = '#5b7a44';
    x.fillRect(0, 0, 256, 256);
    const rnd = seeded(7);
    for (let i = 0; i < 2600; i++) {
      const g = 90 + Math.floor(rnd() * 70);
      x.fillStyle = 'rgba(' + Math.floor(g * 0.55) + ',' + g + ',' + Math.floor(g * 0.4) + ',0.5)';
      x.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 256), 2, 3);
    }
  });
}

// Graustufen für die Deckkraft des Bodens: innen weiß, zum Rand schwarz
function fadeCanvas() {
  return cachedCanvas('fade', 256, 256, (x) => {
    const g = typeof x.createRadialGradient === 'function' ? x.createRadialGradient(128, 128, 0, 128, 128, 128) : null;
    gradientFill(x, g, [[0, '#ffffff'], [0.55, '#ffffff'], [1, '#000000']], '#ffffff');
    x.fillRect(0, 0, 256, 256);
  });
}

// Pflaster: Weg hell, Einfahrt grau, Steine im Verband
function pavingCanvas(kind) {
  return cachedCanvas('pave-' + kind, 128, 128, (x) => {
    x.fillStyle = kind === 'drive' ? '#6f747a' : '#9a9184';
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = kind === 'drive' ? '#8e9399' : '#bdb5a8';
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 16;
      for (let col = -1; col < 4; col++) x.fillRect(col * 32 + off + 2, row * 32 + 2, 28, 28);
    }
  });
}

function hedgeCanvas() {
  return cachedCanvas('hedge', 128, 128, (x) => {
    x.fillStyle = '#2f5a2a';
    x.fillRect(0, 0, 128, 128);
    const rnd = seeded(5);
    for (let i = 0; i < 900; i++) {
      const g = 70 + Math.floor(rnd() * 80);
      x.fillStyle = 'rgba(' + Math.floor(g * 0.45) + ',' + g + ',' + Math.floor(g * 0.35) + ',0.6)';
      x.beginPath();
      x.arc(rnd() * 128, rnd() * 128, 1.5 + rnd() * 2.5, 0, Math.PI * 2);
      x.fill();
    }
  });
}

// Bereinigte Fassung für die Karte. Ungültige Werte werden ersetzt statt abzustürzen.
function normalizeCardConfig(config) {
  const c = (config && typeof config === 'object') ? config : {};
  const house = c.house || {};
  const roof = c.roof || {};
  const flHours = Math.round(clampNum(c.fluctuation && c.fluctuation.hours, 0, 8760, 24));
  const en = (c.energy && typeof c.energy === 'object') ? c.energy : {};
  const isSide = (v) => SIDES.some((x) => x.value === v);
  let display = MODES.some((m) => m.value === c.display) ? c.display : 'temp';
  if (display === 'fluct' && !flHours) display = 'temp';

  const floors = (Array.isArray(c.floors) && c.floors.length ? c.floors : DEFAULT_CONFIG().floors)
    .map((f) => f || {})
    .map((f) => ({
      name: typeof f.name === 'string' && f.name.trim() !== '' ? f.name : T('Etage'),
      height: clampNum(f.height, 1.5, 6, 2.6),
      floorplan: typeof f.floorplan === 'string' ? f.floorplan.trim() : '',
      rooms: (Array.isArray(f.rooms) ? f.rooms : []).filter((r) => r && typeof r === 'object').map((r) => ({
        name: typeof r.name === 'string' ? r.name : '',
        type: typeof r.type === 'string' && r.type.trim() !== '' ? r.type.trim() : 'room',
        color: (typeof r.color === 'string' && /^#[0-9a-f]{6}$/i.test(r.color)) ? r.color : undefined,
        x: clampNum(r.x, -60, 60, 0),
        z: clampNum(r.z, -60, 60, 0),
        w: clampNum(r.w, 0.5, 60, 3),
        d: clampNum(r.d, 0.5, 60, 3),
        temp_entity: cleanEntity(r.temp_entity),
        hum_entity: cleanEntity(r.hum_entity),
        contacts: cleanList(r.contacts)
      }))
    }));

  return {
    title: typeof c.title === 'string' ? c.title : '',
    opacity: clampNum(c.opacity, 5, 100, 40),
    display: display,
    style: STYLES.some((x) => x.value === c.style) ? c.style : 'dollhouse',
    // Nur wenn der Benutzer in der Abschnittsansicht eine Zeilenzahl festlegt,
    // gibt Home Assistant eine feste Höhe vor. Dann füllt die Karte diese aus.
    fill: !!(c.grid_options && typeof c.grid_options.rows === 'number'),
    house: {
      width: clampNum(house.width, 3, 40, 12),
      depth: clampNum(house.depth, 3, 40, 10)
    },
    roof: {
      type: ROOF_TYPES.some((r) => r.value === roof.type) ? roof.type : 'gable',
      height: clampNum(roof.height, 0.2, 10, 3),
      overhang: clampNum(roof.overhang, 0, 2, 0.4),
      axis: roof.axis === 'z' ? 'z' : 'x'
    },
    outdoor: { temp_entity: cleanEntity(c.outdoor && c.outdoor.temp_entity) },
    orientation: normalizeOrientation(c.orientation),
    energy: {
      pv_entity: cleanEntity(en.pv_entity),
      pv_peak: clampNum(en.pv_peak, 0.1, 10000, 10),
      pv_faces: cleanList(en.pv_faces).filter(isSide),
      heatpump_entity: cleanEntity(en.heatpump_entity),
      heatpump_side: isSide(en.heatpump_side) ? en.heatpump_side : 'right',
      wallbox_entity: cleanEntity(en.wallbox_entity),
      wallbox_side: (en.wallbox_side === 'auto' || isSide(en.wallbox_side)) ? en.wallbox_side : 'auto'
    },
    fluctuation: { hours: flHours },
    history: { hours: Math.round(clampNum(c.history && c.history.hours, 0, 26280, 0)) },
    floors: floors
  };
}

// Norden: Winkel des Nordpfeils im Grundriss, im Uhrzeigersinn ab oben.
// Ältere Fassungen speicherten die Himmelsrichtung der oberen Kante als north.
// Deren Standardwert 0 setzte der Editor ungefragt, er gilt deshalb nicht.
// north im Ergebnis ist weiterhin die Himmelsrichtung der oberen Kante.
function normalizeOrientation(o) {
  const src = (o && typeof o === 'object') ? o : {};
  const mod = (v) => ((v % 360) + 360) % 360;
  let arrow = null;
  if (hasValue(src.north_arrow)) arrow = mod(parseFloat(src.north_arrow));
  else if (hasValue(src.north) && mod(parseFloat(src.north)) !== 0) arrow = mod(360 - parseFloat(src.north));
  return { set: arrow !== null, arrow: arrow, north: arrow === null ? 0 : mod(360 - arrow) };
}

/* ========================== Dach-Geometrie ========================== */

function buildRoofGeometry(THREE, type, W, D, H) {
  if (type === 'flat') {
    return new THREE.BoxGeometry(W, 0.3, D);
  }

  const hw = W / 2, hd = D / 2;
  const positions = [];

  const tri = (a, b, c) => { positions.push(...a, ...b, ...c); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };

  if (type === 'gable') {
    const A = [-hw, 0, -hd], B = [hw, 0, -hd], C = [hw, 0, hd], Dp = [-hw, 0, hd];
    const R1 = [-hw, H, 0], R2 = [hw, H, 0];
    quad(A, B, R2, R1);
    quad(C, Dp, R1, R2);
    tri(A, R1, Dp);
    tri(B, C, R2);
    quad(A, Dp, C, B);
  } else if (type === 'hip') {
    const inset = Math.min(hw * 0.6, hd);
    const A = [-hw, 0, -hd], B = [hw, 0, -hd], C = [hw, 0, hd], Dp = [-hw, 0, hd];
    const R1 = [-hw + inset, H, 0], R2 = [hw - inset, H, 0];
    quad(A, B, R2, R1);
    quad(C, Dp, R1, R2);
    tri(A, R1, Dp);
    tri(B, C, R2);
    quad(A, Dp, C, B);
  } else if (type === 'mono') {
    const A  = [-hw, 0, -hd], B  = [hw, 0, -hd];
    const C0 = [ hw, 0,  hd], D0 = [-hw, 0, hd];
    const C1 = [ hw, H,  hd], D1 = [-hw, H, hd];
    quad(A, B, C1, D1);
    quad(D0, C0, C1, D1);
    tri(A, D0, D1);
    tri(B, C1, C0);
    quad(A, D0, C0, B);
  } else {
    return new THREE.BoxGeometry(W, 0.3, D);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/* ========================== Texturen ========================== */

function canvasTexture(THREE, cv) {
  const tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function textWidth(ctx, text) {
  if (typeof ctx.measureText !== 'function') return 0;
  const m = ctx.measureText(text);
  return (m && typeof m.width === 'number') ? m.width : 0;
}

// Schrift verkleinern, bis der Text in die Breite passt
function fitFont(ctx, text, size, weight, maxW) {
  let s = size;
  ctx.font = weight + ' ' + s + 'px sans-serif';
  while (textWidth(ctx, text) > maxW && s > 20) {
    s -= 2;
    ctx.font = weight + ' ' + s + 'px sans-serif';
  }
  return s;
}

// Raumbeschriftung: Name plus bis zu zwei Wertezeilen, weiß mit dunkler Kontur
function makeLabelTexture(THREE, name, lines) {
  const rows = (lines || []).filter((l) => l);
  const cv = document.createElement('canvas');
  const W = 512;
  const H = 96 + rows.length * 76;
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const draw = (text, y, size, color) => {
      const s = fitFont(ctx, text, size, '700', W - 24);
      ctx.lineWidth = Math.max(2, Math.round(s / 5));
      ctx.strokeStyle = 'rgba(10,12,16,0.85)';
      ctx.lineJoin = 'round';
      ctx.strokeText(text, W / 2, y);
      ctx.fillStyle = color;
      ctx.fillText(text, W / 2, y);
    };
    draw(name, 50, 60, '#ffffff');
    rows.forEach((t, i) => {
      const alert = t.charAt(0) === '!';
      draw(alert ? t.slice(1) : t, 110 + i * 76, 62, alert ? '#ff5a4f' : '#ffffff');
    });
  }

  return { texture: canvasTexture(THREE, cv), aspect: W / H };
}

// Tafel für die Außentemperatur: dunkler Grund, Rahmen und Wert in der Temperaturfarbe
function makeBadgeTexture(THREE, title, value, colorHex) {
  const cv = document.createElement('canvas');
  const W = 512, H = 240;
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  if (ctx) {
    const col = toCss(colorHex);
    const r = 36, p = 8;
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(p + r, p);
    ctx.lineTo(W - p - r, p);
    ctx.arcTo(W - p, p, W - p, p + r, r);
    ctx.lineTo(W - p, H - p - r);
    ctx.arcTo(W - p, H - p, W - p - r, H - p, r);
    ctx.lineTo(p + r, H - p);
    ctx.arcTo(p, H - p, p, H - p - r, r);
    ctx.lineTo(p, p + r);
    ctx.arcTo(p, p, p + r, p, r);
    ctx.closePath();
    ctx.fillStyle = 'rgba(13,15,20,0.9)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = col;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c8cfdb';
    fitFont(ctx, title, 52, '600', W - 60);
    ctx.fillText(title, W / 2, 72);
    ctx.fillStyle = col;
    fitFont(ctx, value, 96, '700', W - 60);
    ctx.fillText(value, W / 2, 160);
  }

  return { texture: canvasTexture(THREE, cv), aspect: W / H };
}

// Schild in einer Zeile: Bezeichnung grau, Wert in Farbe, schmaler Rahmen
function makeTagTexture(THREE, title, value, colorHex) {
  const cv = document.createElement('canvas');
  const H = 96, pad = 28, gap = 16;
  const fTitle = '600 44px sans-serif', fValue = '700 50px sans-serif';
  let tw = 0, vw = 0;
  const probe = cv.getContext('2d');
  if (probe) {
    probe.font = fTitle;
    tw = textWidth(probe, title);
    probe.font = fValue;
    vw = textWidth(probe, value);
  }
  const g = (title && value) ? gap : 0;
  const W = Math.max(H * 2, Math.ceil(pad * 2 + tw + g + vw));
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const col = toCss(colorHex);
    const p = 3, r = H / 2 - p;
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(p + r, p);
    ctx.lineTo(W - p - r, p);
    ctx.arc(W - p - r, H / 2, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(p + r, H - p);
    ctx.arc(p + r, H / 2, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(13,15,20,0.8)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const x0 = (W - (tw + g + vw)) / 2;
    if (title) {
      ctx.font = fTitle;
      ctx.fillStyle = '#c8cfdb';
      ctx.fillText(title, x0, H / 2 + 2);
    }
    if (value) {
      ctx.font = fValue;
      ctx.fillStyle = col;
      ctx.fillText(value, x0 + tw + g, H / 2 + 2);
    }
  }
  return { texture: canvasTexture(THREE, cv), aspect: W / H };
}

// Ein Modul aus 4 mal 8 Zellen, wird über die Fläche wiederholt
function makePanelTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1d3a6e';
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = '#5d7fb8';
    ctx.lineWidth = 2;
    for (let x = 32; x < 128; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
    for (let y = 32; y < 256; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
    ctx.strokeStyle = '#c8d2e6';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, 128, 256);
  }
  return canvasTexture(THREE, cv);
}

/* ========================== Three.js laden ========================== */

// Einmal je Seite laden, auch wenn mehrere Karten gleichzeitig starten
function loadThreeModule() {
  if (window.__house3dThree) return Promise.resolve(window.__house3dThree);
  if (!window.__house3dThreeLoading) {
    window.__house3dThreeLoading = (async () => {
      let lastErr = null;
      for (const url of THREE_URLS) {
        try {
          const mod = await import(url);
          window.__house3dThree = mod;
          return mod;
        } catch (e) {
          lastErr = e;
        }
      }
      window.__house3dThreeLoading = null;
      throw lastErr || new Error(T('unbekannter Fehler'));
    })();
  }
  return window.__house3dThreeLoading;
}

/* ========================== Darstellung ========================== */

// Alle Regeln beginnen mit dem Tag der Karte und wirken nur innerhalb der Karte
const CARD_CSS = `
house-3d-card { display: block; }
house-3d-card.h3d-fill { height: 100%; }
house-3d-card ha-card { overflow: hidden; display: flex; flex-direction: column; }
house-3d-card.h3d-fill ha-card { height: 100%; }
house-3d-card.h3d-tall ha-card {
  height: calc(100vh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px) - 32px);
  height: calc(100dvh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px) - 32px);
  min-height: 420px;
}
house-3d-card .h3d-title { padding: 14px 16px 10px; font-size: 16px; font-weight: 600; }
house-3d-card .h3d-root { position: relative; display: flex; height: 620px; background: #12141a; color: #e9edf3; font-size: 13px; }
house-3d-card.h3d-fill .h3d-root, house-3d-card.h3d-tall .h3d-root { height: auto; flex: 1 1 auto; min-height: 300px; }
house-3d-card .h3d-stage { position: relative; flex: 1 1 auto; min-width: 0; min-height: 0; overflow: hidden; }
house-3d-card .h3d-canvas { position: absolute; inset: 0; }
house-3d-card .h3d-canvas canvas { display: block; touch-action: none; cursor: grab; outline: none; -webkit-tap-highlight-color: transparent; }
house-3d-card .h3d-info { flex: 0 0 230px; width: 230px; box-sizing: border-box; background: #0d0f14; border-left: 1px solid #262a33; padding: 12px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
house-3d-card .h3d-root.h3d-narrow { flex-direction: column; height: auto; }
house-3d-card .h3d-root.h3d-narrow .h3d-stage { flex: 0 0 auto; height: 420px; }
house-3d-card.h3d-fill .h3d-root.h3d-narrow .h3d-stage, house-3d-card.h3d-tall .h3d-root.h3d-narrow .h3d-stage { flex: 1 1 auto; height: auto; min-height: 240px; }
house-3d-card .h3d-root.h3d-narrow .h3d-info { flex: 0 0 auto; width: auto; border-left: 0; border-top: 1px solid #262a33; max-height: 320px; }
house-3d-card .h3d-btn { height: 32px; min-width: 32px; padding: 0 10px; box-sizing: border-box; background: #1c2029; color: #fff; border: 1px solid #333a46; border-radius: 6px; cursor: pointer; font: inherit; font-size: 12px; line-height: 1; white-space: nowrap; }
house-3d-card .h3d-btn:hover { background: #252b37; }
house-3d-card .h3d-btn.active { background: #2f6bff; border-color: #2f6bff; }
house-3d-card .h3d-tl { position: absolute; top: 10px; left: 10px; z-index: 6; display: flex; gap: 6px; }
house-3d-card .h3d-tr { position: absolute; top: 10px; right: 10px; z-index: 5; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; max-width: calc(100% - 110px); }
house-3d-card .h3d-bottom { position: absolute; left: 10px; right: 10px; bottom: 10px; z-index: 5; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
house-3d-card .h3d-bottom > * { pointer-events: auto; }
house-3d-card .h3d-hist { display: none; align-items: center; gap: 8px; background: rgba(13,15,20,.88); border: 1px solid #262a33; border-radius: 8px; padding: 6px 10px; }
house-3d-card .h3d-hist input { flex: 1; min-width: 60px; cursor: pointer; }
house-3d-card .h3d-hist-msg { display: none; font-size: 11px; color: #f1c40f; line-height: 1.4; }
house-3d-card .h3d-time { font-size: 11px; color: #c8cfdb; white-space: nowrap; min-width: 100px; text-align: right; font-variant-numeric: tabular-nums; }
house-3d-card .h3d-op { display: flex; align-items: center; gap: 10px; font-size: 11px; color: #9aa3b2; background: rgba(13,15,20,.6); border-radius: 8px; padding: 4px 10px; align-self: flex-start; min-width: 220px; }
house-3d-card .h3d-op input { flex: 1; cursor: pointer; }
house-3d-card .h3d-status { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #7c8595; font-size: 13px; padding: 16px; text-align: center; pointer-events: none; }
house-3d-card .h3d-status.err { color: #e8582c; }
house-3d-card .h3d-hint { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); background: rgba(13,15,20,.92); border: 1px solid #333a46; border-radius: 8px; padding: 8px 12px; font-size: 12px; color: #c8cfdb; pointer-events: none; opacity: 0; transition: opacity .2s; z-index: 9; text-align: center; max-width: 80%; }
house-3d-card .h3d-hint.show { opacity: 1; }
house-3d-card .h3d-drawer { position: absolute; top: 0; left: 0; bottom: 0; width: 250px; max-width: 86%; box-sizing: border-box; background: rgba(13,15,20,.97); border-right: 1px solid #262a33; z-index: 8; overflow-y: auto; transform: translateX(-105%); visibility: hidden; transition: transform .2s ease, visibility .2s; }
house-3d-card .h3d-drawer.open { transform: none; visibility: visible; }
house-3d-card .h3d-dhead { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-bottom: 1px solid #262a33; font-weight: 600; }
house-3d-card .h3d-sec { padding: 12px; border-bottom: 1px solid #262a33; }
house-3d-card .h3d-sec:last-child { border-bottom: 0; }
house-3d-card .h3d-h { font-size: 10px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #7c8595; margin-bottom: 8px; }
house-3d-card .h3d-col { display: flex; flex-direction: column; gap: 4px; }
house-3d-card .h3d-toggle { display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer; padding: 5px 6px; border-radius: 4px; background: #161a21; }
house-3d-card .h3d-toggle input { margin: 0; cursor: pointer; }
house-3d-card .h3d-range { display: flex; flex-direction: column; gap: 4px; font-size: 12px; padding: 6px; border-radius: 4px; background: #161a21; }
house-3d-card .h3d-range input { width: 100%; cursor: pointer; margin: 0; }
house-3d-card .h3d-modes { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-bottom: 10px; }
house-3d-card .h3d-modes button { padding: 7px 4px; font: inherit; font-size: 11px; border-radius: 5px; cursor: pointer; background: #161a21; color: #fff; border: 1px solid #262a33; }
house-3d-card .h3d-modes button.active { background: #2f6bff; border-color: #2f6bff; font-weight: 600; }
house-3d-card .h3d-legend { display: flex; flex-direction: column; gap: 4px; font-size: 11px; }
house-3d-card .h3d-li { display: flex; align-items: center; gap: 8px; }
house-3d-card .h3d-li-note { color: #7c8595; margin-top: 4px; line-height: 1.4; }
house-3d-card .h3d-sw { width: 12px; height: 12px; border-radius: 2px; flex-shrink: 0; display: inline-block; }
house-3d-card .h3d-grad { height: 12px; border-radius: 6px; }
house-3d-card .h3d-gradl { display: flex; justify-content: space-between; font-size: 11px; color: #9aa3b2; }
house-3d-card .h3d-fhead { font-size: 10px; color: #5d6675; text-transform: uppercase; letter-spacing: .06em; margin: 6px 0 2px; }
house-3d-card .h3d-room { padding: 8px; background: #161a21; border: 1px solid #262a33; border-radius: 5px; color: #fff; cursor: pointer; text-align: left; font: inherit; font-size: 12px; width: 100%; }
house-3d-card .h3d-room.sel { background: #1e2531; }
house-3d-card .h3d-room .line { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
house-3d-card .h3d-room .n { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
house-3d-card .h3d-room .vals { display: flex; gap: 6px; flex-shrink: 0; font-weight: 700; white-space: nowrap; }
house-3d-card .h3d-box { background: #161a21; border: 1px solid #262a33; border-radius: 6px; padding: 12px; }
house-3d-card .h3d-big { text-align: center; }
house-3d-card .h3d-big .t { font-size: 11px; color: #7c8595; margin-bottom: 6px; }
house-3d-card .h3d-big .v { font-size: 28px; font-weight: 700; line-height: 1; }
house-3d-card .h3d-big .v small { font-size: 15px; font-weight: 600; }
house-3d-card .h3d-big .s { font-size: 11px; color: #9aa3b2; margin-top: 6px; }
house-3d-card .h3d-out { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
house-3d-card .h3d-out .t { font-size: 11px; color: #7c8595; }
house-3d-card .h3d-out .v { font-size: 22px; font-weight: 700; white-space: nowrap; }
house-3d-card .h3d-rows { display: flex; flex-direction: column; gap: 6px; font-size: 12px; }
house-3d-card .h3d-row { display: flex; justify-content: space-between; }
house-3d-card .h3d-row span:first-child { color: #7c8595; }
house-3d-card .h3d-name { font-weight: 600; font-size: 14px; }
house-3d-card .h3d-sub { font-size: 11px; color: #7c8595; margin-top: -6px; }
house-3d-card .h3d-note { font-size: 11px; color: #f1c40f; }
house-3d-card .h3d-open { border-color: #ff3b30; color: #ffb3ae; font-size: 12px; display: flex; flex-direction: column; gap: 2px; }
house-3d-card .h3d-open .t { color: #ff5a4f; font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; }
house-3d-card .h3d-muted { color: #7c8595; font-size: 13px; text-align: center; padding: 18px 0; line-height: 1.5; }
house-3d-card .h3d-ents { margin-top: auto; padding-top: 10px; border-top: 1px solid #262a33; font-size: 10px; color: #5d6675; word-break: break-all; display: flex; flex-direction: column; gap: 2px; }
`;

/* ========================== Karte ========================== */

class House3DCard extends HTMLElement {

  static get VERSION() {
    return VERSION;
  }

  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return DEFAULT_CONFIG();
  }

  constructor() {
    super();
    this.config = normalizeCardConfig({});
    this._entityIds = [];
    this._statIds = [];
    this.temps = {};
    this.hums = {};
    this.flucts = {};
    this.openContacts = {};
    this.outdoorTemp = undefined;
    this.roomMeshes = [];
    this.labels = [];
    this.floorGroups = [];
    this.slabMeshes = [];
    this.roofGroup = null;
    this.roofMesh = null;
    this.outdoorMesh = null;
    this.hiddenFloors = new Set();
    this.roofHidden = false;
    this.labelsVisible = true;
    this.outdoorVisible = true;
    this.selected = null;
    this.displayMode = 'temp';
    this.styleName = 'dollhouse';
    this.opacity = 0.4;
    this.stat = null;
    this.histBuckets = [];
    this.histOffset = 0;
    this.histIndex = null;      // null bedeutet Live-Anzeige
    this.histPlaying = false;
    this.menuOpen = false;
    this._pointers = new Map();
    this._statToken = 0;
    this._autoFit = true;
    this._panMode = false;
    this._auto = false;
    this.explode = 0;           // 0 bis 1, Anteil von EXPLODE_GAP
    this.sunVisible = true;
    this.gardenVisible = true;
    this.energy = {};           // Leistung in W je Eintrag aus ENERGY_ITEMS
    this.energyVisible = true;
    this.energyGroup = null;
    this.pvPanels = [];
    this.flows = [];
    this._energyObjs = {};
  }

  /* ---------- Home Assistant Schnittstelle ---------- */

  setConfig(config) {
    const cfg = normalizeCardConfig(config);
    const sig = stableStringify(cfg);
    if (sig === this._configSig) return;          // nichts geändert
    const prev = this._configSig ? this.config : null;
    this._configSig = sig;
    this.config = cfg;
    this.opacity = cfg.opacity / 100;
    this.displayMode = cfg.display;
    this.styleName = cfg.style;
    this._entityIds = this.collectEntities();
    this._statIds = this.collectStatEntities();
    this.applySizing();
    this.loadPrefs();
    if (!this._built) return;

    this.stopPlay();
    this.histIndex = null;
    this.selected = null;
    this.temps = {};
    this.hums = {};
    this.flucts = {};
    this.outdoorTemp = undefined;
    this.energy = {};
    this._valueSig = null;
    if (prev && prev.floors.length !== cfg.floors.length) this.hiddenFloors = new Set();

    const statSig = this.statSignature();
    if (statSig !== this._statSig) {
      this._statSig = statSig;
      this.stat = null;
      this.histBuckets = [];
      this.scheduleStats(600);    // beim Tippen im Editor nicht bei jedem Zeichen abrufen
    }

    this.renderStatic();
    if (this._ready3D) this.rebuildScene();
    this.setLive();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    uiHass = hass;
    // Andere Sprache in Home Assistant gewählt: Oberfläche neu aufbauen
    if (this._built && this._builtLang !== uiLang()) {
      this._built = false;
      if (this.isConnected) {
        this.unobserve();
        this.teardown3D();
        this.connectedCallback();
      }
    }
    if (first) this.loadPrefs();
    if (!this._built) return;
    if (this._ready3D && this.pvPanels.length && this.southern() !== this._pvSouth) {
      this.rebuildScene();
      this._valueSig = null;
    }
    if (this.isLive()) this.updateSun(Date.now(), first);
    this.updateValues(false);
    if (first || this._statsPending) {
      this._statsPending = false;
      this.scheduleStats(0);
    }
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    if (this._preview) return 13;
    return Math.max(9, Math.round(((window.innerHeight || 800) - 90) / 50));
  }

  // Abschnittsansicht: ganze Breite des Abschnitts, Zeilen frei wählbar
  getGridOptions() {
    return { columns: 'full', min_columns: 6, min_rows: 6 };
  }

  // Home Assistant meldet, wo die Karte steht: panel, grid oder nichts für Masonry.
  // In der Panel-Ansicht füllt sie die ganze Fläche, sonst die sichtbare Höhe.
  set layout(v) {
    this._layout = v;
    this.applySizing();
  }

  get layout() {
    return this._layout;
  }

  set isPanel(v) {
    this._isPanel = !!v;
    this.applySizing();
  }

  get isPanel() {
    return !!this._isPanel;
  }

  // Vorschau im Karteneditor und Bearbeitungsmodus: feste, handliche Höhe
  set preview(v) {
    this._preview = !!v;
    this.applySizing();
  }

  get preview() {
    return !!this._preview;
  }

  applySizing() {
    const panel = this._layout === 'panel' || !!this._isPanel;
    const fill = panel || !!(this.config && this.config.fill);
    this.classList.toggle('h3d-fill', fill);
    this.classList.toggle('h3d-tall', !fill && !this._preview);
  }

  connectedCallback() {
    if (this._teardownTimer) {
      clearTimeout(this._teardownTimer);
      this._teardownTimer = null;
    }
    this._stopped = false;

    if (!this._built) {
      this._built = true;
      this.buildDom();
      this._statSig = this.statSignature();
      this.renderStatic();
      this.setLive();
      this.scheduleStats(0);
    }

    this.observe();
    this.startStatTimer();
    // Wurde ein geplanter Abruf beim Entfernen abgebrochen, jetzt nachholen
    if (!this.stat && (this.config.history.hours || this.config.fluctuation.hours)) this.scheduleStats(0);
    if (this._ready3D) {
      this.onResize();
      this.requestRender();
    } else {
      this.loadThree();
    }
  }

  disconnectedCallback() {
    this._stopped = true;
    this.stopPlay();
    this.unobserve();
    this.stopStatTimer();
    this._pointers.clear();
    this._drag = null;
    if (this._raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this._raf);
    this._raf = 0;
    this.stopFlowTimer();
    if (this._explodeRaf) {
      this.stopExplodeAnim();
      this.setExplode(this._explodeTarget);
    }
    // Beim Verschieben im Dashboard kommt die Karte sofort zurück. Erst wenn sie
    // länger fort ist, wird die 3D-Grafik freigegeben, damit der Browser nicht an
    // seine Grenze für gleichzeitige 3D-Ansichten stößt.
    if (this._teardownTimer) clearTimeout(this._teardownTimer);
    this._teardownTimer = setTimeout(() => {
      this._teardownTimer = null;
      if (!this.isConnected) this.teardown3D();
    }, 15000);
  }

  /* ---------- Aufbau der Oberfläche ---------- */

  buildDom() {
    this._builtLang = uiLang();
    this.innerHTML = `
      <style>${CARD_CSS}</style>
      <ha-card>
        <div class="h3d-title" id="card-title"></div>
        <div class="h3d-root">
          <div class="h3d-stage" id="stage">
            <div class="h3d-canvas" id="canvas-container"></div>
            <div class="h3d-status" id="status">${T('3D wird geladen')}</div>
            <div class="h3d-hint" id="hint"></div>
            <div class="h3d-tl">
              <button type="button" class="h3d-btn" id="menu-toggle" title="${T('Menü öffnen')}" aria-expanded="false">${T('&#9776; Menü')}</button>
            </div>
            <div class="h3d-tr">
              <button type="button" class="h3d-btn" id="rot-left" title="${T('Nach links drehen')}">&#8630;</button>
              <button type="button" class="h3d-btn" id="rot-right" title="${T('Nach rechts drehen')}">&#8631;</button>
              <button type="button" class="h3d-btn" id="pan-mode" aria-pressed="false"
                title="${T('Ziehen verschiebt das Haus statt es zu drehen. Alternativ: rechte Maustaste, Umschalt und Ziehen oder zwei Finger')}">${T('&#10021; Verschieben')}</button>
              <button type="button" class="h3d-btn" id="explode-btn" aria-pressed="false" title="${T('Etagen auseinander- oder zusammenfahren')}">${T('&#8661; Etagen')}</button>
              <button type="button" class="h3d-btn" id="auto-rot" aria-pressed="false" title="${T('Dauerdrehung')}">${T('Auto')}</button>
              <button type="button" class="h3d-btn" id="reset-cam" title="${T('Haus mittig ausrichten')}">${T('Zentrieren')}</button>
            </div>
            <aside class="h3d-drawer" id="drawer" aria-label="${T('Menü')}">
              <div class="h3d-dhead"><span>${T('Menü')}</span>
                <button type="button" class="h3d-btn" id="menu-close" title="${T('Menü schließen')}">&#10005;</button>
              </div>
              <div class="h3d-sec"><div class="h3d-h">${T('Darstellung')}</div><div class="h3d-modes" id="style-buttons"></div></div>
              <div class="h3d-sec"><div class="h3d-h">${T('Ansicht')}</div><div class="h3d-col" id="floor-toggles"></div></div>
              <div class="h3d-sec"><div class="h3d-h">${T('Anzeige')}</div>
                <div class="h3d-modes" id="mode-buttons"></div>
                <div class="h3d-legend" id="legend"></div>
              </div>
              <div class="h3d-sec"><div class="h3d-h">${T('Räume')}</div><div class="h3d-col" id="rooms-list"></div></div>
            </aside>
            <div class="h3d-bottom">
              <div class="h3d-hist" id="history-bar">
                <span class="h3d-hist-msg" id="hist-msg"></span>
                <button type="button" class="h3d-btn" id="hist-play" title="${T('Abspielen')}">&#9654;</button>
                <input type="range" id="hist-slider" min="0" max="0" value="0" aria-label="${T('Zeitpunkt')}">
                <span class="h3d-time" id="hist-time">${T('jetzt')}</span>
                <button type="button" class="h3d-btn" id="hist-now">${T('Jetzt')}</button>
              </div>
              <label class="h3d-op"><span>${T('Transparenz')}</span><input type="range" id="opacity" min="5" max="100" value="40"></label>
            </div>
          </div>
          <div class="h3d-info" id="info-panel"></div>
        </div>
      </ha-card>`;

    const on = (id, ev, fn) => this.querySelector('#' + id).addEventListener(ev, fn);
    on('menu-toggle', 'click', () => this.setMenu(!this.menuOpen));
    on('menu-close', 'click', () => this.setMenu(false));
    on('rot-left', 'click', () => this.rotateStep(0.4));
    on('rot-right', 'click', () => this.rotateStep(-0.4));
    on('pan-mode', 'click', () => this.setPanMode(!this._panMode));
    on('auto-rot', 'click', () => this.setAuto(!this._auto));
    on('explode-btn', 'click', () => {
      this.toggleExplode();
      this.savePrefs();
    });
    on('reset-cam', 'click', () => this.recenter());
    on('opacity', 'input', (e) => {
      this.opacity = parseInt(e.target.value, 10) / 100;
      this.applyOpacity();
      this.savePrefs();
    });
    on('hist-slider', 'input', (e) => {
      this.stopPlay();
      this.applyBucket(parseInt(e.target.value, 10));
    });
    on('hist-play', 'click', () => this.togglePlay());
    on('hist-now', 'click', () => this.setLive());
  }

  renderStatic() {
    const cfg = this.config;
    const title = this.querySelector('#card-title');
    title.textContent = cfg.title;
    title.style.display = cfg.title ? '' : 'none';
    this.querySelector('#opacity').value = String(Math.round(this.opacity * 100));
    this.buildToggles();
    this.buildStyleButtons();
    this.buildModeButtons();
    const eb = this.querySelector('#explode-btn');
    if (eb) eb.style.display = cfg.floors.length > 1 ? '' : 'none';
    this.paintExplodeBtn(this.explode > 0.5);
    this.buildLegend();
    this.buildRoomsList();
    this.renderHistBar();
  }

  /* ---------- Menüeinstellungen merken ---------- */

  prefsKey() {
    const t = String(this.config.title || '').trim();
    return PREFS_KEY + (t ? ':' + t : '');
  }

  // Liest die gespeicherten Einstellungen dieses Benutzers einmal je Seite
  loadPrefs() {
    const h = this._hass;
    if (!h || typeof h.callWS !== 'function') return;
    const key = this.prefsKey();
    if (PREFS_CACHE.has(key)) {
      // Erst nach dem Aufbau anwenden: Home Assistant setzt preview direkt danach
      Promise.resolve().then(() => { if (this.prefsKey() === key) this.applyPrefs(PREFS_CACHE.get(key)); });
      return;
    }
    if (this._prefsLoading === key) return;
    this._prefsLoading = key;
    Promise.resolve()
      .then(() => h.callWS({ type: 'frontend/get_user_data', key: key }))
      .then((r) => {
        const v = r && r.value && typeof r.value === 'object' && !Array.isArray(r.value) ? r.value : null;
        if (!PREFS_CACHE.has(key)) PREFS_CACHE.set(key, v);
        if (this._prefsLoading === key) this._prefsLoading = null;
        if (this.prefsKey() === key) this.applyPrefs(PREFS_CACHE.get(key));
      })
      .catch((e) => {
        if (this._prefsLoading === key) this._prefsLoading = null;
        console.warn('3D Energy House by Lutarym: gespeicherte Einstellungen nicht lesbar', e);
      });
  }

  prefsSig() {
    return JSON.stringify([this.styleName, this.displayMode, this.opacity, this.explode, [...this.hiddenFloors].sort(),
      this.roofHidden, this.labelsVisible, this.outdoorVisible, this.energyVisible, this.gardenVisible, this.sunVisible]);
  }

  // Übernimmt gespeicherte Einstellungen. Hat sich im Editor seither Darstellung,
  // Anzeige oder Transparenz beim Öffnen geändert, gilt dort der Editor.
  // In der Vorschau des Editors zählt nur die Konfiguration.
  applyPrefs(p) {
    if (this._preview || !p || typeof p !== 'object') return;
    const cfg = this.config;
    const base = (p.base && typeof p.base === 'object') ? p.base : {};
    const before = this.prefsSig();
    let editorChanged = false;
    const fromPrefs = (k, cfgVal) => {
      if (base[k] === cfgVal) return true;
      editorChanged = true;
      return false;
    };
    if (fromPrefs('style', cfg.style) && STYLES.some((x) => x.value === p.style)) this.styleName = p.style;
    if (fromPrefs('display', cfg.display) && MODES.some((m) => m.value === p.display)) this.displayMode = p.display;
    if (fromPrefs('opacity', cfg.opacity) && typeof p.opacity === 'number') this.opacity = clamp(p.opacity, 0.05, 1);
    if (Array.isArray(p.hidden)) {
      this.hiddenFloors = new Set(p.hidden.filter((i) => Number.isInteger(i) && i >= 0 && i < cfg.floors.length));
    }
    const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
    this.roofHidden = !bool(p.roof, !this.roofHidden);
    this.labelsVisible = bool(p.labels, this.labelsVisible);
    this.outdoorVisible = bool(p.outdoor, this.outdoorVisible);
    this.energyVisible = bool(p.energy, this.energyVisible);
    this.gardenVisible = bool(p.garden, this.gardenVisible);
    this.sunVisible = bool(p.sun, this.sunVisible);
    if (typeof p.explode === 'number') this.explode = cfg.floors.length > 1 ? clamp(p.explode, 0, 1) : 0;
    if (this.prefsSig() !== before && this._built) {
      this.stopExplodeAnim();
      this.renderStatic();
      if (this._ready3D) {
        this.rebuildScene();
        this.applyExplode();
      }
      this.applyOpacity();
      this.refreshView();
    }
    if (editorChanged) this.savePrefs();
  }

  // Schreibt die aktuellen Menüeinstellungen kurz verzögert für diesen Benutzer
  savePrefs() {
    const h = this._hass;
    if (this._preview || !h || typeof h.callWS !== 'function') return;
    const cfg = this.config;
    const key = this.prefsKey();
    const p = {
      style: this.styleNow(),
      display: this.displayMode,
      opacity: Math.round(this.opacity * 100) / 100,
      explode: Math.round((this._explodeRaf ? this._explodeTarget : this.explode) * 100) / 100,
      hidden: [...this.hiddenFloors].sort((a, b) => a - b),
      roof: !this.roofHidden,
      labels: this.labelsVisible,
      outdoor: this.outdoorVisible,
      energy: this.energyVisible,
      garden: this.gardenVisible,
      sun: this.sunVisible,
      base: { style: cfg.style, display: cfg.display, opacity: cfg.opacity }
    };
    PREFS_CACHE.set(key, p);
    if (this._prefsTimer) clearTimeout(this._prefsTimer);
    this._prefsTimer = setTimeout(() => {
      this._prefsTimer = null;
      Promise.resolve()
        .then(() => h.callWS({ type: 'frontend/set_user_data', key: key, value: p }))
        .catch((e) => console.warn('3D Energy House by Lutarym: Einstellungen nicht gespeichert', e));
    }, 500);
  }

  setMenu(open) {
    this.menuOpen = !!open;
    const d = this.querySelector('#drawer');
    if (d) d.classList.toggle('open', this.menuOpen);
    const b = this.querySelector('#menu-toggle');
    if (b) b.setAttribute('aria-expanded', String(this.menuOpen));
  }

  isNarrow() {
    const root = this.querySelector('.h3d-root');
    return !!(root && root.classList.contains('h3d-narrow'));
  }

  makeToggle(label, checked, cb) {
    const row = document.createElement('label');
    row.className = 'h3d-toggle';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = checked;
    box.addEventListener('change', () => {
      cb(box.checked);
      this.savePrefs();
    });
    const txt = document.createElement('span');
    txt.textContent = label;
    row.appendChild(box);
    row.appendChild(txt);
    return row;
  }

  buildToggles() {
    const box = this.querySelector('#floor-toggles');
    box.innerHTML = '';
    this.config.floors.forEach((f, i) => {
      box.appendChild(this.makeToggle(f.name, !this.hiddenFloors.has(i), (on) => {
        if (on) this.hiddenFloors.delete(i); else this.hiddenFloors.add(i);
        this.applyVisibility();
      }));
    });
    box.appendChild(this.makeToggle(T('Dach'), !this.roofHidden, (on) => {
      this.roofHidden = !on;
      this.applyVisibility();
    }));
    box.appendChild(this.makeToggle(T('Beschriftung'), this.labelsVisible, (on) => {
      this.labelsVisible = on;
      this.applyVisibility();
    }));
    if (this.config.outdoor.temp_entity) {
      box.appendChild(this.makeToggle(T('Außentemperatur'), this.outdoorVisible, (on) => {
        this.outdoorVisible = on;
        this.applyVisibility();
      }));
    }
    if (ENERGY_ITEMS.some((it) => this.config.energy[it.field])) {
      box.appendChild(this.makeToggle(T('Energiefluss'), this.energyVisible, (on) => {
        this.energyVisible = on;
        this.applyVisibility();
        if (this._autoFit) this.fitView(false);
      }));
    }
    box.appendChild(this.makeToggle(T('Garten'), this.gardenVisible, (on) => {
      this.gardenVisible = on;
      this.applyVisibility();
    }));
    box.appendChild(this.makeToggle(T('Sonne, Mond und Nordpfeil'), this.sunVisible, (on) => {
      this.sunVisible = on;
      this.applyVisibility();
      if (this._autoFit) this.fitView(false);
    }));
    if (this.config.floors.length > 1) {
      const wrap = document.createElement('label');
      wrap.className = 'h3d-range';
      wrap.innerHTML = '<span>' + T('Etagen auseinander') + '</span>';
      const range = document.createElement('input');
      range.type = 'range';
      range.id = 'explode';
      range.min = '0';
      range.max = '100';
      range.value = String(Math.round(this.explode * 100));
      range.addEventListener('input', () => {
        this.stopExplodeAnim();
        this.setExplode(parseInt(range.value, 10) / 100);
        this.paintExplodeBtn(this.explode > 0.5);
        this.savePrefs();
      });
      wrap.appendChild(range);
      box.appendChild(wrap);
    } else if (this.explode) {
      this.explode = 0;
    }
  }

  // Hebt die Etagen und das Dach an, damit untere Räume frei sichtbar werden
  setExplode(v) {
    this.explode = clamp(v || 0, 0, 1);
    this.syncExplodeSlider();
    this.applyExplode();
  }

  applyExplode() {
    if (!this._ready3D) return;
    const gap = this.explode * EXPLODE_GAP;
    this.floorGroups.forEach((g, i) => { g.position.y = i * gap; });
    if (this.roofGroup) this.roofGroup.position.y = this.floorGroups.length * gap;
    this._houseBounds = this.computeBounds(gap);
    this.updateFlowPaths();
    this.updateFloorTags();
    this.updateShadowBounds();
    if (this._autoFit) this.fitView(false);
    else this.requestRender();
  }

  availableModes() {
    return MODES.filter((m) => m.value !== 'fluct' || this.config.fluctuation.hours > 0);
  }

  mode() {
    const m = this.displayMode || 'temp';
    return (m === 'fluct' && !this.config.fluctuation.hours) ? 'temp' : m;
  }

  showTemp() {
    return this.mode() !== 'hum';
  }

  showHum() {
    const m = this.mode();
    return m === 'hum' || m === 'both';
  }

  setMode(m) {
    this.displayMode = m;
    this.buildModeButtons();
    this.buildLegend();
    this.refreshView();
  }

  buildModeButtons() {
    const box = this.querySelector('#mode-buttons');
    box.innerHTML = '';
    this.availableModes().forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.mode = m.value;
      b.textContent = m.label;
      if (m.value === this.mode()) b.classList.add('active');
      b.addEventListener('click', () => {
        this.setMode(m.value);
        this.savePrefs();
      });
      box.appendChild(b);
    });
  }

  buildLegend() {
    const m = this.mode();
    if (this.styleNow() === 'thermal') {
      const r = m === 'hum' ? ['30 %', '70 %'] : (m === 'fluct' ? ['0 K', '5 K'] : ['15 °C', '27 °C']);
      const grad = IR_STOPS.map((st) => toCss(st[1]) + ' ' + Math.round(st[0] * 100) + '%').join(',');
      this.querySelector('#legend').innerHTML =
        '<div class="h3d-grad" style="background:linear-gradient(90deg,' + grad + ')"></div>' +
        '<div class="h3d-gradl"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>' +
        '<div class="h3d-li-note">' + T('Wie eine Wärmebildkamera: dunkel bedeutet niedrig, hell bedeutet hoch. Schraffiert: kein Wert.') + '</div>';
      return;
    }
    const scale = m === 'hum' ? HUM_SCALE : (m === 'fluct' ? FLUCT_SCALE : TEMP_SCALE);
    const item = (color, text) =>
      '<div class="h3d-li"><span class="h3d-sw" style="background:' + toCss(color) + '"></span>' + esc(text) + '</div>';
    let html = scale.map((s) => item(s.color, s.label)).join('') + item(NO_VALUE, T('kein Wert'));
    if (m === 'both') {
      html += '<div class="h3d-li-note">' + T('Farbe nach Temperatur, Beschriftung mit beiden Werten') + '</div>';
    }
    if (m === 'fluct') {
      html += '<div class="h3d-li-note">' + T('Spanne zwischen niedrigster und höchster Temperatur der letzten {n} Stunden',
        { n: this.config.fluctuation.hours }) + '</div>';
    }
    this.querySelector('#legend').innerHTML = html;
  }

  buildRoomsList() {
    const list = this.querySelector('#rooms-list');
    list.innerHTML = '';
    this.config.floors.forEach((floor, fi) => {
      const head = document.createElement('div');
      head.className = 'h3d-fhead';
      head.textContent = floor.name;
      list.appendChild(head);
      floor.rooms.forEach((room, ri) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'h3d-room';
        btn.dataset.floor = String(fi);
        btn.dataset.room = String(ri);
        btn.addEventListener('click', () => {
          this.selectRoom(fi, ri);
          if (this.isNarrow()) this.setMenu(false);
        });
        list.appendChild(btn);
      });
    });
    this.paintRoomButtons(true);
  }

  /* ---------- Werte ---------- */

  fmt() {
    return fmtFor(this._hass);
  }

  tempKey(fi, ri) {
    return fi + ':' + ri;
  }

  isLive() {
    return this.histIndex === null;
  }

  collectStatEntities() {
    const ids = [];
    const add = (id) => { if (id && ids.indexOf(id) < 0) ids.push(id); };
    this.config.floors.forEach((f) => f.rooms.forEach((r) => { add(r.temp_entity); add(r.hum_entity); }));
    add(this.config.outdoor.temp_entity);
    ENERGY_ITEMS.forEach((it) => add(this.config.energy[it.field]));
    return ids;
  }

  collectEntities() {
    const ids = this.collectStatEntities();
    this.config.floors.forEach((f) => f.rooms.forEach((r) => r.contacts.forEach((id) => {
      if (ids.indexOf(id) < 0) ids.push(id);
    })));
    return ids;
  }

  // Ändert sich keine der benutzten Entitäten, bleibt alles unangetastet.
  // Home Assistant meldet Änderungen des gesamten Systems, oft mehrmals pro Sekunde.
  valueSignature(hass) {
    let s = String(resolveLocale(hass)) + ';';
    const states = (hass && hass.states) || {};
    for (const id of this._entityIds) {
      const st = states[id];
      if (!st) { s += id + '=x;'; continue; }
      const a = st.attributes || {};
      s += id + '=' + st.state + '|' + a.current_temperature + '|' + a.current_humidity + '|' +
        a.temperature + '|' + a.humidity + '|' + a.unit_of_measurement + ';';
    }
    return s;
  }

  updateValues(force) {
    if (!this._built || !this.isLive()) return;
    const hass = this._hass;
    if (!hass) {
      if (force) this.refreshView();
      return;
    }
    const sig = this.valueSignature(hass);
    if (!force && sig === this._valueSig) return;
    this._valueSig = sig;

    const states = hass.states || {};
    this.config.floors.forEach((floor, fi) => {
      floor.rooms.forEach((room, ri) => {
        const key = this.tempKey(fi, ri);
        this.temps[key] = room.temp_entity ? readTemp(room.temp_entity, states[room.temp_entity]) : undefined;
        this.hums[key] = room.hum_entity ? readHum(room.hum_entity, states[room.hum_entity]) : undefined;
      });
    });
    const out = this.config.outdoor.temp_entity;
    this.outdoorTemp = out ? readTemp(out, states[out]) : undefined;

    this.energy = {};
    ENERGY_ITEMS.forEach((it) => {
      const id = this.config.energy[it.field];
      if (id) this.energy[it.key] = readPower(states[id]);
    });

    this.openContacts = {};
    this.config.floors.forEach((floor, fi) => {
      floor.rooms.forEach((room, ri) => {
        const open = room.contacts.filter((id) => contactIsOpen(states[id]));
        if (open.length) this.openContacts[this.tempKey(fi, ri)] = open;
      });
    });

    if (this.stat) this.computeFlucts(this.stat.buckets.length - 1, true);
    this.refreshView();
  }

  valueColor(fi, ri, room) {
    if (!room) return NO_VALUE;
    const key = this.tempKey(fi, ri);
    const m = this.mode();
    if (m === 'fluct') {
      const fl = this.flucts[key];
      const c = fl ? fluctColorHex(fl.range) : null;
      return c === null ? roomColor(room) : c;
    }
    if (m === 'hum') {
      const c = humColorHex(this.hums[key]);
      return c === null ? roomColor(room) : c;
    }
    const t = this.temps[key];
    if (hasValue(t)) return tempColorHex(t);
    if (m === 'both') {
      const c = humColorHex(this.hums[key]);
      if (c !== null) return c;
    }
    return roomColor(room);
  }

  labelLines(fi, ri) {
    const key = this.tempKey(fi, ri);
    const f = this.fmt();
    const m = this.mode();
    const out = [];
    if (TAG_STYLES.indexOf(this.styleNow()) >= 0) {
      // Werte stehen auf den Schildern über dem Raum
    } else if (m === 'fluct') {
      const fl = this.flucts[key];
      if (fl) out.push(T('Spanne {n} K', { n: f.kelvin(fl.range) }));
    } else {
      if (m !== 'hum' && hasValue(this.temps[key])) out.push(f.temp(this.temps[key]) + ' °C');
      if ((m === 'hum' || m === 'both') && hasValue(this.hums[key])) out.push(f.hum(this.hums[key]) + ' %');
    }
    const open = this.openContacts[key];
    if (open) out.push('!' + contactText(open, this._hass && this._hass.states));
    return out;
  }

  roomButtonHtml(fi, ri) {
    const room = this.config.floors[fi] && this.config.floors[fi].rooms[ri];
    if (!room) return '';
    const key = this.tempKey(fi, ri);
    const f = this.fmt();
    const m = this.mode();
    const span = (color, text) => '<span style="color:' + toCss(color) + '">' + text + '</span>';
    const vals = [];
    if (m === 'fluct') {
      const fl = this.flucts[key];
      const c = fl ? fluctColorHex(fl.range) : null;
      vals.push(span(c === null ? NO_VALUE : c, fl ? f.kelvin(fl.range) + ' K' : '--'));
    } else {
      if (this.showTemp()) vals.push(span(tempColorHex(this.temps[key]), f.temp(this.temps[key]) + '°'));
      if (this.showHum()) {
        const c = humColorHex(this.hums[key]);
        vals.push(span(c === null ? NO_VALUE : c, f.hum(this.hums[key]) + '%'));
      }
    }
    if (this.openContacts[key]) vals.unshift(span(OPEN_COLOR, '&#9679;'));
    return '<div class="line"><span class="n">' + esc(displayName(room, ri)) + '</span><span class="vals">' +
      vals.join('') + '</span></div>';
  }

  paintRoomButtons(force) {
    this.querySelectorAll('#rooms-list .h3d-room').forEach((btn) => {
      const fi = parseInt(btn.dataset.floor, 10);
      const ri = parseInt(btn.dataset.room, 10);
      const html = this.roomButtonHtml(fi, ri);
      if (force || btn._html !== html) {
        btn.innerHTML = html;
        btn._html = html;
      }
      const sel = !!(this.selected && this.selected.fi === fi && this.selected.ri === ri);
      btn.classList.toggle('sel', sel);
      const border = sel ? toCss(this.valueColor(fi, ri, this.config.floors[fi].rooms[ri])) : '';
      if (btn.style.borderColor !== border) btn.style.borderColor = border;
    });
  }

  // Überträgt die aktuellen Werte auf Modell, Liste und Infofeld
  refreshView() {
    if (!this._built) return;
    if (this._ready3D) {
      this.config.floors.forEach((floor, fi) => {
        floor.rooms.forEach((room, ri) => {
          const key = this.tempKey(fi, ri);
          const c = this.valueColor(fi, ri, room);
          const mesh = this._meshByKey && this._meshByKey[key];
          if (mesh) {
            const open = !!this.openContacts[key];
            mesh.material.color.setHex(c);
            mesh.userData.isOpen = open;
            if (mesh.userData.glow) mesh.userData.glow.material.color.setHex(open ? OPEN_COLOR : c);
          }
          const label = this._labelByKey && this._labelByKey[key];
          if (label) this.updateLabel(label, displayName(room, ri), this.labelLines(fi, ri));
        });
      });
      this.updateOutdoorMesh();
      this.updateEnergy();
      this.updateStyle();
      this.applyOpacity();
    }
    this.paintRoomButtons(false);
    this.renderInfo();
  }

  renderInfo() {
    const box = this.querySelector('#info-panel');
    if (!box) return;
    const f = this.fmt();
    const cfg = this.config;
    const parts = [];

    const big = (title, value, unit, color, sub) =>
      '<div class="h3d-box h3d-big"><div class="t">' + title + '</div>' +
      '<div class="v" style="color:' + toCss(color) + '">' + value + '<small>' + unit + '</small></div>' +
      (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';

    if (cfg.outdoor.temp_entity) {
      const v = this.outdoorTemp;
      parts.push('<div class="h3d-box h3d-out"><div><div class="t">' + T('Außentemperatur') + '</div></div>' +
        '<div class="v" style="color:' + toCss(tempColorHex(v)) + '">' + f.temp(v) + ' °C</div></div>');
    }

    const enItems = ENERGY_ITEMS.filter((it) => cfg.energy[it.field]);
    if (enItems.length) {
      parts.push('<div class="h3d-box h3d-rows" id="energy-box"><div class="h3d-h">' + T('Energie') + '</div>' + enItems.map((it) => {
        const w = this.energy[it.key];
        const active = hasValue(w) && w > FLOW_MIN_W;
        return '<div class="h3d-row"><span>' + esc(it.label) + '</span><span' +
          (active ? ' style="color:' + toCss(it.color) + ';font-weight:600"' : '') + '>' + f.power(w) + '</span></div>';
      }).join('') + '</div>');
    }

    if (!this.isLive() && this.histBuckets[this.histIndex] !== undefined) {
      parts.push('<div class="h3d-note">' +
        T('Rückblick {t} Uhr, Stundenmittel', { t: esc(f.time(this.histBuckets[this.histIndex])) }) + '</div>');
    }

    const sel = this.selected;
    const floor = sel && cfg.floors[sel.fi];
    const room = floor && floor.rooms[sel.ri];

    if (!room) {
      parts.push('<div class="h3d-muted">' + T('Raum im Modell antippen') + '<br>' + T('oder im Menü wählen') + '</div>');
    } else {
      const key = this.tempKey(sel.fi, sel.ri);
      const t = this.temps[key];
      const h = this.hums[key];
      const m = this.mode();
      const fl = this.flucts[key];

      parts.push('<div class="h3d-name">' + esc(displayName(room, sel.ri)) + '</div>');
      parts.push('<div class="h3d-sub">' + esc(floor.name) + ' &middot; ' + esc(roomTypeLabel(room.type)) + '</div>');
      const open = this.openContacts[key];
      if (open) {
        const states = (this._hass && this._hass.states) || {};
        const names = open.map((id) => {
          const fn = states[id] && states[id].attributes && states[id].attributes.friendly_name;
          return esc(fn || id);
        });
        parts.push('<div class="h3d-box h3d-open"><div class="t">' + T('Offen') + '</div>' + names.map((x) => '<div>' + x + '</div>').join('') + '</div>');
      }

      const fluctBlock = () => {
        if (!cfg.fluctuation.hours || !room.temp_entity) return '';
        const c = fl ? fluctColorHex(fl.range) : null;
        const sub = fl ? T('von {a} bis {b} °C', { a: f.temp(fl.min), b: f.temp(fl.max) }) : T('keine Statistik vorhanden');
        return big(T('Schwankung {n} h', { n: cfg.fluctuation.hours }), fl ? f.kelvin(fl.range) : '--', ' K',
          c === null ? NO_VALUE : c, sub);
      };

      if (m === 'fluct') parts.push(fluctBlock());
      if (this.showTemp()) parts.push(big(T('Temperatur'), f.temp(t), ' °C', tempColorHex(t)));
      if (this.showHum()) {
        const c = humColorHex(h);
        parts.push(big(T('Luftfeuchtigkeit'), f.hum(h), ' %', c === null ? NO_VALUE : c));
      }
      if (m !== 'fluct' && m !== 'hum') parts.push(fluctBlock());

      parts.push('<div class="h3d-box h3d-rows">' +
        '<div class="h3d-row"><span>' + T('Fläche') + '</span><span>' + f.num(room.w * room.d, 1) + ' m²</span></div>' +
        '<div class="h3d-row"><span>' + T('Breite') + '</span><span>' + f.dim(room.w) + ' m</span></div>' +
        '<div class="h3d-row"><span>' + T('Tiefe') + '</span><span>' + f.dim(room.d) + ' m</span></div>' +
        '<div class="h3d-row"><span>' + T('Höhe') + '</span><span>' + f.dim(floor.height) + ' m</span></div></div>');

      parts.push('<div class="h3d-ents"><span>' + esc(room.temp_entity || T('kein Temperatur-Sensor')) + '</span>' +
        '<span>' + esc(room.hum_entity || T('kein Feuchte-Sensor')) + '</span></div>');
    }

    const html = parts.join('');
    if (html !== this._infoHtml) {
      box.innerHTML = html;
      this._infoHtml = html;
    }
  }

  selectRoom(fi, ri) {
    const floor = this.config.floors[fi];
    this.selected = (floor && floor.rooms[ri]) ? { fi: fi, ri: ri } : null;
    this.applyOpacity();
    this.paintRoomButtons(false);
    this.renderInfo();
  }

  /* ---------- Statistik: Rückblick und Schwankung ---------- */

  statSignature() {
    return stableStringify({
      ids: this._statIds.slice().sort(),
      h: this.config.history.hours,
      f: this.config.fluctuation.hours
    });
  }

  scheduleStats(delay) {
    if (this._statTimer) clearTimeout(this._statTimer);
    this._statTimer = setTimeout(() => {
      this._statTimer = null;
      this.loadStats();
    }, delay || 0);
  }

  startStatTimer() {
    this.stopStatTimer();
    // Die Stundenwerte wachsen nach. Alle 30 Minuten neu laden, solange live angezeigt wird.
    this._statInterval = setInterval(() => {
      const c = this.config;
      if (this.isLive() && !this.histPlaying && (c.history.hours || c.fluctuation.hours)) this.loadStats();
    }, 30 * 60 * 1000);
  }

  stopStatTimer() {
    if (this._statInterval) clearInterval(this._statInterval);
    this._statInterval = null;
    if (this._statTimer) clearTimeout(this._statTimer);
    this._statTimer = null;
  }

  histMessage(text) {
    const bar = this.querySelector('#history-bar');
    const msg = this.querySelector('#hist-msg');
    if (!bar || !msg) return;
    ['#hist-play', '#hist-slider', '#hist-time', '#hist-now'].forEach((id) => {
      const el = this.querySelector(id);
      if (el) el.style.display = text ? 'none' : '';
    });
    msg.style.display = text ? 'block' : 'none';
    msg.textContent = text || '';
    bar.style.display = 'flex';
  }

  renderHistBar() {
    const bar = this.querySelector('#history-bar');
    if (!this.config.history.hours) {
      bar.style.display = 'none';
      return;
    }
    if (this.histBuckets.length > 1) this.histMessage('');
    else if (!this.stat) this.histMessage(T('Rückblick wird geladen'));
  }

  async loadStats() {
    const cfg = this.config;
    const histH = cfg.history.hours;
    const flH = cfg.fluctuation.hours;
    const bar = this.querySelector('#history-bar');
    if (!bar) return;

    if (!histH && !flH) {
      this.stat = null;
      this.histBuckets = [];
      bar.style.display = 'none';
      return;
    }
    if (!histH) bar.style.display = 'none';

    const ids = this._statIds;
    if (!ids.length) {
      this.stat = null;
      this.histBuckets = [];
      if (histH) this.histMessage(T('Rückblick: kein Raum hat einen Sensor hinterlegt.'));
      return;
    }

    if (!this._hass || typeof this._hass.callWS !== 'function') {
      // Ohne Verbindung warten, bis Home Assistant hass übergibt
      this._statsPending = true;
      if (histH) this.histMessage(T('Rückblick wird geladen'));
      return;
    }

    if (histH && this.histBuckets.length < 2) this.histMessage(T('Rückblick wird geladen'));

    // Mehrere Abrufe können sich überholen. Nur der jüngste zählt.
    const token = ++this._statToken;
    const now = Date.now();
    const start = now - (histH + flH) * HOUR;

    let res;
    try {
      res = await this._hass.callWS({
        type: 'recorder/statistics_during_period',
        start_time: new Date(start).toISOString(),
        end_time: new Date(now).toISOString(),
        statistic_ids: ids,
        period: 'hour',
        types: ['mean', 'min', 'max']
      });
    } catch (e) {
      if (token !== this._statToken) return;
      console.warn('house-3d-card: Statistik nicht abrufbar:', e);
      this.stat = null;
      this.histBuckets = [];
      if (histH) this.histMessage(T('Rückblick: Abruf fehlgeschlagen ({e}).', { e: e && e.message ? e.message : T('unbekannter Fehler') }));
      this.flucts = {};
      this.refreshView();
      return;
    }
    if (token !== this._statToken) return;

    // Zeitraster aus vollen Stunden
    const first = Math.floor(start / HOUR) * HOUR;
    const last = Math.floor(now / HOUR) * HOUR;
    const buckets = [];
    for (let t = first; t <= last; t += HOUR) buckets.push(t);
    const n = buckets.length;
    const toNum = (v) => (v === null || v === undefined || isNaN(parseFloat(v))) ? null : parseFloat(v);

    const series = {};
    const withData = [];
    ids.forEach((id) => {
      const rows = (res && Array.isArray(res[id])) ? res[id] : [];
      const mean = new Array(n).fill(null);
      const min = new Array(n).fill(null);
      const max = new Array(n).fill(null);
      rows.forEach((row) => {
        const ts = typeof row.start === 'number' ? row.start : Date.parse(row.start);
        if (isNaN(ts)) return;
        const i = Math.round((Math.floor(ts / HOUR) * HOUR - first) / HOUR);
        if (i < 0 || i >= n) return;
        mean[i] = toNum(row.mean);
        min[i] = toNum(row.min);
        max[i] = toNum(row.max);
      });
      // Stunden ohne Wert übernehmen den letzten bekannten Wert. Für die
      // Schwankung zählen sie damit nicht als Ausschlag.
      let lastVal = null;
      for (let i = 0; i < n; i++) {
        if (mean[i] !== null) {
          lastVal = mean[i];
          if (min[i] === null) min[i] = mean[i];
          if (max[i] === null) max[i] = mean[i];
        } else {
          mean[i] = lastVal;
          min[i] = lastVal;
          max[i] = lastVal;
        }
      }
      if (rows.length) withData.push(id);
      series[id] = { mean: mean, min: min, max: max };
    });

    this.stat = { buckets: buckets, series: series, withData: withData };

    if (histH) {
      if (!withData.length) {
        this.histBuckets = [];
        this.histMessage(T('Rückblick: keine Langzeitstatistik vorhanden. Der Sensor braucht state_class measurement und darf im Recorder nicht ausgeschlossen sein.'));
      } else {
        this.histOffset = Math.max(0, n - 1 - histH);
        this.histBuckets = buckets.slice(this.histOffset);
        if (this.histBuckets.length < 2) {
          this.histMessage(T('Rückblick: zu wenig Daten für den gewählten Zeitraum.'));
        } else {
          this.histMessage('');
          const slider = this.querySelector('#hist-slider');
          slider.min = '0';
          slider.max = String(this.histBuckets.length - 1);
          if (this.isLive()) slider.value = slider.max;
        }
      }
    } else {
      this.histBuckets = [];
    }

    if (ids.length > withData.length) {
      console.info('house-3d-card: ' + (ids.length - withData.length) + ' Sensor(en) ohne Langzeitstatistik');
    }

    if (this.isLive()) {
      this._valueSig = null;
      this.updateValues(true);
    } else if (this.histBuckets.length) {
      this.applyBucket(Math.min(this.histIndex, this.histBuckets.length - 1));
    } else {
      this.setLive();
    }
  }

  // Spanne über das Zeitfenster, das bei Index fullIdx endet
  computeFlucts(fullIdx, live) {
    this.flucts = {};
    const flH = this.config.fluctuation.hours;
    if (!flH || !this.stat || fullIdx < 0) return;
    const from = Math.max(0, fullIdx - flH + 1);
    this.config.floors.forEach((floor, fi) => {
      floor.rooms.forEach((room, ri) => {
        const s = room.temp_entity && this.stat.series[room.temp_entity];
        if (!s) return;
        let lo = Infinity, hi = -Infinity;
        for (let j = from; j <= fullIdx; j++) {
          if (s.min[j] !== null && s.min[j] < lo) lo = s.min[j];
          if (s.max[j] !== null && s.max[j] > hi) hi = s.max[j];
        }
        // Ohne Statistikwerte im Fenster gibt es keine Spanne. Der aktuelle Wert
        // allein ergäbe sonst irreführend 0 K.
        if (lo === Infinity || hi === -Infinity) return;
        const key = this.tempKey(fi, ri);
        if (live && hasValue(this.temps[key])) {
          const cur = parseFloat(this.temps[key]);
          lo = Math.min(lo, cur);
          hi = Math.max(hi, cur);
        }
        if (lo === Infinity || hi === -Infinity) return;
        this.flucts[key] = { range: hi - lo, min: lo, max: hi };
      });
    });
  }

  applyBucket(index) {
    if (!this.histBuckets.length || !this.stat) return;
    const i = clamp(Math.round(index) || 0, 0, this.histBuckets.length - 1);
    this.histIndex = i;
    const full = this.histOffset + i;

    const pick = (id) => {
      const s = id && this.stat.series[id];
      const v = s ? s.mean[full] : null;
      return (v === null || v === undefined) ? undefined : v;
    };

    this.config.floors.forEach((floor, fi) => {
      floor.rooms.forEach((room, ri) => {
        const key = this.tempKey(fi, ri);
        this.temps[key] = pick(room.temp_entity);
        this.hums[key] = pick(room.hum_entity);
      });
    });
    this.outdoorTemp = pick(this.config.outdoor.temp_entity);
    // Home Assistant liefert die Statistik in der Einheit des Sensors
    this.energy = {};
    ENERGY_ITEMS.forEach((it) => {
      const id = this.config.energy[it.field];
      if (!id) return;
      const st = this._hass && this._hass.states && this._hass.states[id];
      this.energy[it.key] = toWatts(pick(id), st && st.attributes && st.attributes.unit_of_measurement);
    });
    this.openContacts = {};
    this.computeFlucts(full, false);
    this.updateSun(this.histBuckets[i] + HOUR / 2, true);

    const timeEl = this.querySelector('#hist-time');
    if (timeEl) timeEl.textContent = T('{t} Uhr', { t: this.fmt().time(this.histBuckets[i]) });
    const nowBtn = this.querySelector('#hist-now');
    if (nowBtn) nowBtn.classList.add('active');
    const slider = this.querySelector('#hist-slider');
    if (slider && parseInt(slider.value, 10) !== i) slider.value = String(i);

    this.refreshView();
  }

  setLive() {
    this.histIndex = null;
    this.stopPlay();
    const slider = this.querySelector('#hist-slider');
    if (slider) slider.value = slider.max;
    const timeEl = this.querySelector('#hist-time');
    if (timeEl) timeEl.textContent = T('jetzt');
    const nowBtn = this.querySelector('#hist-now');
    if (nowBtn) nowBtn.classList.remove('active');
    this._valueSig = null;
    this.updateValues(true);
    this.updateSun(Date.now(), true);
  }

  togglePlay() {
    if (this.histPlaying) {
      this.stopPlay();
      return;
    }
    const n = this.histBuckets.length;
    if (!n) return;

    this.histPlaying = true;
    const btn = this.querySelector('#hist-play');
    if (btn) {
      btn.innerHTML = '&#10074;&#10074;';
      btn.classList.add('active');
    }

    // Ein Durchlauf dauert höchstens etwa 30 Sekunden, auch bei einem Jahr
    const step = Math.max(1, Math.ceil(n / 120));
    let i = (this.histIndex === null) ? 0 : this.histIndex;
    this.applyBucket(i);
    this._playTimer = setInterval(() => {
      i = (i >= n - 1) ? 0 : Math.min(n - 1, i + step);
      this.applyBucket(i);
    }, 250);
  }

  stopPlay() {
    this.histPlaying = false;
    if (this._playTimer) clearInterval(this._playTimer);
    this._playTimer = null;
    const btn = this.querySelector('#hist-play');
    if (btn) {
      btn.innerHTML = '&#9654;';
      btn.classList.remove('active');
    }
  }

  /* ---------- 3D: Laden und Abbau ---------- */

  showStatus(text, isError) {
    const s = this.querySelector('#status');
    if (!s) return;
    s.textContent = text || '';
    s.style.display = text ? 'flex' : 'none';
    s.classList.toggle('err', !!isError);
    if (isError && text) console.error('house-3d-card:', text);
  }

  loadThree() {
    if (!this._threeLoad) {
      this._threeLoad = loadThreeModule().then((three) => {
        this.THREE = three;
        return three;
      });
      this._threeLoad.catch(() => { this._threeLoad = null; });
    }
    return this._threeLoad.then(() => {
      if (!this._ready3D && this._built && this.isConnected) {
        try {
          this.initThree();
        } catch (e) {
          this.showStatus(T('3D-Aufbau fehlgeschlagen: {e}', { e: e && e.message ? e.message : e }), true);
        }
      }
    }, (e) => {
      this.showStatus(T('Three.js konnte nicht geladen werden: {e}', { e: e && e.message ? e.message : e }), true);
    });
  }

  initThree() {
    const THREE = this.THREE;
    const container = this.querySelector('#canvas-container');
    if (!THREE || !container) return;

    this._scene = new THREE.Scene();
    // Kuppel um die Kamera, Verlauf nach Blickrichtung: oben Himmel, unten Dunst
    const cloudTex = canvasTexture(THREE, cloudCanvas());
    cloudTex.wrapS = THREE.RepeatWrapping;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
      uniforms: {
        top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() },
        clouds: { value: cloudTex }, cloudCol: { value: new THREE.Color() }, cloudAmt: { value: 0 }, cloudShift: { value: 0 }
      },
      vertexShader: SKY_VS,
      fragmentShader: SKY_FS,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false
    }));
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    this._scene.add(sky);
    this._sky = sky;
    this._skyKey = null;
    this.buildStars();
    this._ambient = new THREE.AmbientLight(0xffffff, 1.0);
    this._scene.add(this._ambient);
    const d1 = new THREE.DirectionalLight(0xffffff, 1.3);
    d1.position.set(20, 30, 16);
    this._scene.add(d1);
    this._scene.add(d1.target);
    this._sunLight = d1;
    const d2 = new THREE.DirectionalLight(0xffffff, 0.5);
    d2.position.set(-18, 12, -14);
    this._scene.add(d2);

    this._camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    this._raycaster = new THREE.Raycaster();

    this._renderer = new THREE.WebGLRenderer({ antialias: true });
    // Sehr hohe Pixeldichten bringen kaum Schärfe, kosten aber viel Rechenzeit
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(this._renderer.domElement);
    this._canvas = this._renderer.domElement;
    this.attachCanvas(this._canvas);

    this._ready3D = true;
    this._viewW = 0;
    this._viewH = 0;
    if (!this._orbit) this._orbit = { theta: DEFAULT_THETA, phi: DEFAULT_PHI, radius: 30, target: { x: 0, y: 4, z: 0 } };

    this.buildHouse();
    this.applyStoredOrFit();
    this.updateSun(Date.now(), true);
    this.showStatus('');
    this.onResize();
    this.refreshView();
    this.requestRender();
  }

  teardown3D() {
    if (!this._ready3D) return;
    this.stopPlay();
    this.stopFlowTimer();
    this.disposeHouse();
    [this._ground, this._sky, this._stars].forEach((o) => { if (o) this.disposeObject(o); });
    this._ground = null;
    this._sky = null;
    this._stars = null;
    try {
      this._renderer.dispose();
      if (typeof this._renderer.forceContextLoss === 'function') this._renderer.forceContextLoss();
    } catch (e) { /* bereits freigegeben */ }
    if (this._canvas && this._canvas.parentNode) this._canvas.parentNode.removeChild(this._canvas);
    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._canvas = null;
    this._ready3D = false;
    this._viewW = 0;
    this._viewH = 0;
    this.showStatus(T('3D wird geladen'));
  }

  disposeObject(obj) {
    obj.traverse((o) => {
      if (o.geometry && !o.isSprite) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        if (m.alphaMap) m.alphaMap.dispose();
        if (m.uniforms && m.uniforms.clouds && m.uniforms.clouds.value) m.uniforms.clouds.value.dispose();
        m.dispose();
      });
    });
    if (obj.parent) obj.parent.remove(obj);
  }

  disposeHouse() {
    [...this.floorGroups, this.roofGroup, this.outdoorMesh, this.compassGroup, this.energyGroup,
      this.moonMesh, this._envGroup].forEach((g) => { if (g) this.disposeObject(g); });
    this.moonMesh = null;
    this._envGroup = null;
    this._gardenGroup = null;
    this._envMats = [];
    this._spillMat = null;
    this._poolMat = null;
    this.trees = [];
    if (this._styleScene) this.disposeObject(this._styleScene);
    this._styleScene = null;
    this._styleRooms = {};
    this._heat = [];
    this._scan = null;
    this.floorTags = [];
    this.energyGroup = null;
    this.pvPanels = [];
    this.flows = [];
    this._energyObjs = {};
    this.compassGroup = null;
    this.floorGroups = [];
    this.roomMeshes = [];
    this.slabMeshes = [];
    this.labels = [];
    this.roofGroup = null;
    this.roofMesh = null;
    this.outdoorMesh = null;
    this._meshByKey = {};
    this._labelByKey = {};
  }

  rebuildScene() {
    if (!this._ready3D) return;
    const oldKey = this._boundsKey;
    this.buildHouse();
    this.updateSun(this.isLive() ? Date.now() : this.histBuckets[this.histIndex], true);
    if (this._boundsKey !== oldKey) {
      // Grundriss geändert: neu mittig ausrichten, Blickwinkel bleibt
      this._viewKey = null;
      this._autoFit = true;
      this.fitView(false);
    } else if (this._autoFit) {
      this.fitView(false);
    } else {
      this._applyCamera();
    }
  }

  /* ---------- 3D: Modell ---------- */

  buildHouse() {
    const THREE = this.THREE;
    const cfg = this.config;
    const W = cfg.house.width;
    const D = cfg.house.depth;
    this.disposeHouse();
    const token = this._buildToken = (this._buildToken || 0) + 1;
    const loader = new THREE.TextureLoader();

    let baseY = 0;
    cfg.floors.forEach((floor, fi) => {
      const group = new THREE.Group();

      // Bodenplatte mit optionalem Grundriss. Sie schreibt keine Tiefe, sonst
      // wären die Räume der Etage darunter von oben nicht zu sehen.
      const slabMat = new THREE.MeshBasicMaterial({
        color: floor.floorplan ? 0xffffff : 0x232935,
        transparent: true,
        opacity: Math.min(1, this.opacity + 0.35),
        side: THREE.DoubleSide,
        depthWrite: false
      });
      if (floor.floorplan) {
        loader.load(floor.floorplan, (tex) => {
          if (token !== this._buildToken || !this._ready3D) { tex.dispose(); return; }
          if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
          slabMat.map = tex;
          slabMat.needsUpdate = true;
          this.requestRender();
        }, undefined, () => console.warn('house-3d-card: Grundriss nicht ladbar:', floor.floorplan));
      }
      const slab = new THREE.Mesh(new THREE.PlaneGeometry(W, D), slabMat);
      slab.rotation.x = -Math.PI / 2;
      slab.position.set(0, baseY + 0.02, 0);
      slab.renderOrder = 0;
      group.add(slab);
      this.slabMeshes.push(slab);

      floor.rooms.forEach((room, ri) => {
        const key = this.tempKey(fi, ri);
        const open = roomTypeIsOpen(room.type);
        const col = roomColor(room);
        const geo = new THREE.BoxGeometry(room.w, floor.height, room.d);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          color: col,
          transparent: true,
          opacity: open ? this.opacity * 0.4 : this.opacity,
          depthWrite: false,
          roughness: 0.65,
          metalness: 0.05
        }));
        mesh.position.set(room.x + room.w / 2 - W / 2, baseY + floor.height / 2, room.z + room.d / 2 - D / 2);
        mesh.renderOrder = 2;
        const glow = new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: open ? 0.8 : 0.4 })
        );
        mesh.add(glow);
        mesh.userData = { fi: fi, ri: ri, name: displayName(room, ri), glow: glow, open: open };
        group.add(mesh);
        this.roomMeshes.push(mesh);
        this._meshByKey[key] = mesh;

        // Beschriftung flach auf dem Boden des Raumes, dreht sich mit dem Haus
        const label = this.makeLabel(displayName(room, ri), this.labelLines(fi, ri), room.w, room.d);
        label.position.set(mesh.position.x, baseY + 0.06, mesh.position.z);
        label.userData.fi = fi;
        label.userData.ri = ri;
        label.visible = this.labelsVisible;
        group.add(label);
        this.labels.push(label);
        this._labelByKey[key] = label;
      });

      this._scene.add(group);
      this.floorGroups.push(group);
      baseY += floor.height;
    });
    this.totalHeight = baseY;

    // Dach über dem Hauptbaukörper
    const r = cfg.roof;
    const turned = r.axis === 'z' && (r.type === 'gable' || r.type === 'mono');
    const rw = turned ? D + 2 * r.overhang : W + 2 * r.overhang;
    const rd = turned ? W + 2 * r.overhang : D + 2 * r.overhang;
    const roofGeo = buildRoofGeometry(THREE, r.type, rw, rd, r.height);
    const roofMesh = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({
      color: 0x6b4f3f,
      transparent: true,
      opacity: Math.min(0.9, this.opacity + 0.15),
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.8,
      metalness: 0.02
    }));
    roofMesh.position.y = baseY + (r.type === 'flat' ? 0.15 : 0);
    if (turned) roofMesh.rotation.y = Math.PI / 2;
    roofMesh.renderOrder = 3;
    roofMesh.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(roofGeo),
      new THREE.LineBasicMaterial({ color: 0x3a2c24, transparent: true, opacity: 0.6 })
    ));
    const roofGroup = new THREE.Group();
    roofGroup.add(roofMesh);
    this._scene.add(roofGroup);
    this.roofGroup = roofGroup;
    this.roofMesh = roofMesh;

    const hb = this.computeBounds(0);
    this._boundsKey = [hb.minX, hb.maxX, hb.minY, hb.maxY, hb.minZ, hb.maxZ].map((v) => round1(v)).join(',');
    this._houseBounds = this.computeBounds(this.explode * EXPLODE_GAP);

    // PV-Module, Wärmepumpe, Wallbox und Leitungen
    const deviceFront = this.buildEnergy(roofMesh, rw, rd);
    const env = this.planEnvironment();
    const ext = Math.max(hb.maxX - hb.minX, hb.maxZ - hb.minZ);
    const cr = clamp(ext * 0.1, 1.0, 2.4);

    // Außentemperatur als Tafel vor dem Haus
    if (cfg.outdoor.temp_entity) {
      const made = makeBadgeTexture(THREE, T('Außen'), '--', NO_VALUE);
      const pw = clamp((hb.maxX - hb.minX) * 0.3, 2.4, 6);
      const ph = pw / made.aspect;
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({
        map: made.texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      }));
      plate.rotation.x = -Math.PI / 2;
      // Die Tafel weicht Weg, Einfahrt und Nordpfeil vor dem Haus aus
      const blocks = [[hb.minX - 2 * cr - 0.6, hb.minX - 0.6]];
      [env.entry, env.drive].forEach((e) => { if (e && e.side === 'bottom') blocks.push([e.x - e.w / 2 - 0.3, e.x + e.w / 2 + 0.3]); });
      const free = (cx) => blocks.every((bl) => cx + pw / 2 <= bl[0] || cx - pw / 2 >= bl[1]);
      const cands = [(hb.minX + hb.maxX) / 2];
      blocks.slice(1).forEach((bl) => cands.push(bl[0] - pw / 2, bl[1] + pw / 2));
      const px = cands.find(free);
      plate.position.set(px === undefined ? cands[0] : px, 0.04, Math.max(hb.maxZ, deviceFront) + 0.8 + ph / 2);
      plate.renderOrder = 6;
      plate.userData = { text: '', w: pw, h: ph };
      this._scene.add(plate);
      this.outdoorMesh = plate;
    }

    // Nordpfeil am Boden vorne links, dreht sich mit dem Haus
    const compassPlane = new THREE.Mesh(new THREE.PlaneGeometry(cr * 2, cr * 2), new THREE.MeshBasicMaterial({
      map: makeCompassTexture(THREE),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    compassPlane.rotation.x = -Math.PI / 2;
    const compass = new THREE.Group();
    compass.add(compassPlane);
    compass.rotation.y = cfg.orientation.north * Math.PI / 180;
    compass.position.set(hb.minX - cr - 0.6, 0.03, hb.maxZ + cr + 0.6);
    compass.renderOrder = 6;
    compass.userData = { r: cr };
    this._scene.add(compass);
    this.compassGroup = compass;

    // Die Sonne selbst wird nicht gezeichnet, nur ihr Licht
    this._sunT = 0;

    // Mond als Scheibe mit Phase, etwas größer als die Sonne
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 128;
    moonCanvas.height = 128;
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(THREE, moonCanvas), transparent: true, depthWrite: false }));
    const ms = clamp(ext * 0.035, 0.35, 1.2) * 2.6;
    moon.scale.set(ms, ms, 1);
    moon.visible = false;
    moon.userData = { canvas: moonCanvas, key: '' };
    this._scene.add(moon);
    this.moonMesh = moon;

    this._envBounds = this.envBounds(hb);
    this.rebuildGround();
    this.buildStyle();
    this.buildEnvironment(env, hb);
    this.paintGarden();
    this.floorGroups.forEach((g, i) => { g.position.y = i * this.explode * EXPLODE_GAP; });
    this.roofGroup.position.y = this.floorGroups.length * this.explode * EXPLODE_GAP;
    this.updateFlowPaths();
    this.applyVisibility();
    this.applyOpacity();
  }

  // Ruhige Bodenfläche mit weichem Rand, Größe nach dem Haus
  rebuildGround() {
    const THREE = this.THREE;
    const hb = this._houseBounds;
    const eb = this._envBounds || hb;
    const ext = Math.max(Math.abs(hb.minX), Math.abs(hb.maxX), Math.abs(hb.minZ), Math.abs(hb.maxZ) + 4);
    const env = Math.max(Math.abs(eb.minX), Math.abs(eb.maxX), Math.abs(eb.minZ), Math.abs(eb.maxZ));
    // Das Grundstück liegt im deckenden Teil, erst dahinter läuft der Boden aus
    const radius = Math.max(18, Math.ceil(ext * 1.8 + 6), Math.ceil(env * Math.SQRT2 / 0.55 + 2));
    if (this._ground && this._groundR === radius) {
      this.paintGround();
      return;
    }
    if (this._ground) this.disposeObject(this._ground);
    const fade = canvasTexture(THREE, fadeCanvas());
    fade.colorSpace = THREE.NoColorSpace;
    const lawn = canvasTexture(THREE, lawnCanvas());
    lawn.wrapS = THREE.RepeatWrapping;
    lawn.wrapT = THREE.RepeatWrapping;
    lawn.repeat.set(radius / 2.5, radius / 2.5);
    this._lawnTex = lawn;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), new THREE.MeshBasicMaterial({
      color: (this._skyNow || SKY_NONE).ground,
      alphaMap: fade,
      transparent: true,
      depthWrite: false
    }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -0.02;
    disc.renderOrder = -1;
    this._scene.add(disc);
    this._ground = disc;
    this._groundR = radius;
    this.paintGround();
  }

  // Farben von Himmel und Boden für eine Sonnenhöhe, ohne Wert neutral dunkel
  paintSky(el) {
    const sky = skyAt(el);
    const key = sky.top + ':' + sky.hor + ':' + sky.ground + ':' + sky.cloud + ':' + sky.ca.toFixed(2);
    if (this._skyKey === key) return;
    this._skyKey = key;
    this._skyNow = sky;
    if (this._sky) {
      const u = this._sky.material.uniforms;
      u.top.value.setHex(sky.top);
      u.hor.value.setHex(sky.hor);
      u.low.value.setHex(mixColor(sky.ground, sky.hor, 0.6));
      u.cloudCol.value.setHex(sky.cloud);
      u.cloudAmt.value = sky.ca;
    }
    this.paintGround();
    this.requestRender();
  }

  labelSize(aspect, roomW, roomD) {
    let h = Math.min(roomD * 0.55, 1.3);
    let w = h * aspect;
    const maxW = roomW * 0.88;
    if (w > maxW) {
      w = maxW;
      h = w / aspect;
    }
    return { w: w, h: h };
  }

  makeLabel(name, lines, roomW, roomD) {
    const THREE = this.THREE;
    const made = makeLabelTexture(THREE, name, lines);
    const size = this.labelSize(made.aspect, roomW, roomD);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), new THREE.MeshBasicMaterial({
      map: made.texture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    plane.rotation.x = -Math.PI / 2;
    plane.renderOrder = 5;
    plane.userData = {
      text: name + '|' + (lines || []).join('|'),
      isLabel: true,
      roomW: roomW,
      roomD: roomD,
      aspect: made.aspect
    };
    return plane;
  }

  // Neu gezeichnet wird nur, wenn sich Name oder Wert tatsächlich ändern
  updateLabel(label, name, lines) {
    const key = name + '|' + (lines || []).join('|');
    if (label.userData.text === key) return;
    const made = makeLabelTexture(this.THREE, name, lines);
    if (label.material.map) label.material.map.dispose();
    label.material.map = made.texture;
    label.material.needsUpdate = true;
    if (made.aspect !== label.userData.aspect) {
      const size = this.labelSize(made.aspect, label.userData.roomW, label.userData.roomD);
      label.geometry.dispose();
      label.geometry = new this.THREE.PlaneGeometry(size.w, size.h);
      label.userData.aspect = made.aspect;
    }
    label.userData.text = key;
  }

  updateOutdoorMesh() {
    const plate = this.outdoorMesh;
    if (!plate) return;
    const v = this.outdoorTemp;
    const text = hasValue(v) ? this.fmt().temp(v) + ' °C' : '--';
    const color = hasValue(v) ? tempColorHex(v) : NO_VALUE;
    const key = text + '|' + color;
    if (plate.userData.text === key) return;
    const made = makeBadgeTexture(this.THREE, T('Außen'), text, color);
    if (plate.material.map) plate.material.map.dispose();
    plate.material.map = made.texture;
    plate.material.needsUpdate = true;
    plate.userData.text = key;
  }

  /* ---------- 3D: Umgebung, Garten und Tageszeit ---------- */

  // Hauseingang und Zufahrt aus dem Grundriss des Erdgeschosses. Der Weg führt
  // zum Flur, bevorzugt an der unteren Seite des Grundrisses. Die Einfahrt führt
  // an die kurze Seite des Carports, sonst der Garage.
  planEnvironment() {
    const cfg = this.config;
    const W = cfg.house.width, D = cfg.house.depth;
    const f0 = cfg.floors[0];
    const rooms = (f0 ? f0.rooms : []).map((r) => ({
      r: r, x0: r.x - W / 2, z0: r.z - D / 2, x1: r.x - W / 2 + r.w, z1: r.z - D / 2 + r.d
    }));
    const inside = (x, z) => rooms.some((o) => x > o.x0 + 1e-6 && x < o.x1 - 1e-6 && z > o.z0 + 1e-6 && z < o.z1 - 1e-6);
    const typeOf = (o) => {
      const t = findRoomType(o.r.type);
      return t ? t.value : '';
    };
    const outer = (o) => [
      { side: 'bottom', x: (o.x0 + o.x1) / 2, z: o.z1, len: o.x1 - o.x0, nx: 0, nz: 1 },
      { side: 'right', x: o.x1, z: (o.z0 + o.z1) / 2, len: o.z1 - o.z0, nx: 1, nz: 0 },
      { side: 'left', x: o.x0, z: (o.z0 + o.z1) / 2, len: o.z1 - o.z0, nx: -1, nz: 0 },
      { side: 'top', x: (o.x0 + o.x1) / 2, z: o.z0, len: o.x1 - o.x0, nx: 0, nz: -1 }
    ].filter((e) => !inside(e.x + e.nx * 0.15, e.z + e.nz * 0.15));
    // Wärmepumpe und Wallbox stehen schon, der Weg weicht ihnen aus
    const devs = ['hp', 'wb'].map((k) => this._energyObjs && this._energyObjs[k]).filter(Boolean)
      .map((o) => ({ x: o.device.position.x, z: o.device.position.z, r: o.device.userData.r || 0.5 }));
    const blocked = (e) => devs.some((d) => {
      const across = e.side === 'top' || e.side === 'bottom';
      const along = across ? d.x - e.x : d.z - e.z;
      const out = across ? (d.z - e.z) * e.nz : (d.x - e.x) * e.nx;
      return out > -0.05 && Math.abs(along) < e.w / 2 + d.r + 0.2;
    });
    // Sucht von der Mitte aus die nächste freie Stelle, sonst bleibt die Mitte
    const shift = (e, lo, hi, at) => {
      if (!blocked(e)) return e;
      for (let s = 0.1; s <= hi - lo + 0.05; s += 0.1) {
        for (const c of [e.x0 - s, e.x0 + s]) {
          if (c < lo - 1e-6 || c > hi + 1e-6) continue;
          const n = at(c);
          if (n && !blocked(n)) return n;
        }
      }
      return e;
    };
    let entry;
    const hall = rooms.find((o) => typeOf(o) === 'hall' && outer(o).length);
    if (hall) {
      const e = outer(hall)[0];
      const w = Math.min(1.3, e.len);
      const across = e.side === 'top' || e.side === 'bottom';
      const mid = across ? e.x : e.z;
      const at = (c) => {
        const n = Object.assign({ w: w, x0: mid }, e, across ? { x: c } : { z: c });
        // Der ganze Weg muss an einer Außenkante liegen
        const ok = [-w / 2 + 0.05, 0, w / 2 - 0.05].every((o) => !inside(
          (across ? c + o : n.x) + e.nx * 0.15, (across ? n.z : c + o) + e.nz * 0.15));
        return ok ? n : null;
      };
      entry = shift(at(mid) || Object.assign({ w: w, x0: mid }, e), mid - e.len / 2 + w / 2, mid + e.len / 2 - w / 2, at);
    } else {
      const at = (c) => {
        let z = D / 2;
        rooms.forEach((o) => { if (o.x0 < c + 0.65 && o.x1 > c - 0.65) z = Math.max(z, o.z1); });
        return { side: 'bottom', x: c, z: z, len: 1.3, w: 1.3, nx: 0, nz: 1, x0: 0 };
      };
      entry = shift(at(0), -W / 2 + 0.65, W / 2 - 0.65, at);
    }
    delete entry.x0;
    let drive = null;
    const car = rooms.find((o) => typeOf(o) === 'carport') || rooms.find((o) => typeOf(o) === 'garage');
    if (car) {
      const es = outer(car);
      const longZ = (car.z1 - car.z0) >= (car.x1 - car.x0);
      const pref = longZ ? ['bottom', 'top'] : ((car.x0 + car.x1) / 2 >= 0 ? ['right', 'left'] : ['left', 'right']);
      const e = es.find((x) => x.side === pref[0]) || es.find((x) => x.side === pref[1]) || es[0];
      if (e) drive = Object.assign({ w: e.len }, e);
    }
    const lit = [];
    rooms.forEach((o) => {
      if (['garage', 'carport', 'storage'].indexOf(typeOf(o)) >= 0) return;
      outer(o).forEach((e) => { if (e.len >= 1.2) lit.push(e); });
    });
    return { entry: entry, drive: drive, lit: lit };
  }

  // Streifen vom Haus bis über die Hecke hinaus
  stripRect(e, b) {
    const h = e.w / 2;
    if (e.side === 'bottom') return { x0: e.x - h, x1: e.x + h, z0: e.z, z1: b.maxZ + 0.6 };
    if (e.side === 'top') return { x0: e.x - h, x1: e.x + h, z0: b.minZ - 0.6, z1: e.z };
    if (e.side === 'right') return { x0: e.x, x1: b.maxX + 0.6, z0: e.z - h, z1: e.z + h };
    return { x0: b.minX - 0.6, x1: e.x, z0: e.z - h, z1: e.z + h };
  }

  // Grundstück um Haus, Geräte, Tafel und Nordpfeil mit Platz für Bäume
  envBounds(hb) {
    const b = { minX: hb.minX, maxX: hb.maxX, minZ: hb.minZ, maxZ: hb.maxZ };
    const grow = (x, z, rx, rz) => {
      b.minX = Math.min(b.minX, x - rx);
      b.maxX = Math.max(b.maxX, x + rx);
      b.minZ = Math.min(b.minZ, z - rz);
      b.maxZ = Math.max(b.maxZ, z + rz);
    };
    ['hp', 'wb'].forEach((k) => {
      const o = this._energyObjs && this._energyObjs[k];
      if (o) grow(o.device.position.x, o.device.position.z, o.device.userData.r, o.device.userData.r);
    });
    if (this.outdoorMesh) grow(this.outdoorMesh.position.x, this.outdoorMesh.position.z, this.outdoorMesh.userData.w / 2, this.outdoorMesh.userData.h / 2);
    if (this.compassGroup) grow(this.compassGroup.position.x, this.compassGroup.position.z, this.compassGroup.userData.r, this.compassGroup.userData.r);
    b.minX -= 5;
    b.maxX += 5;
    b.minZ -= 5;
    b.maxZ += 5;
    return b;
  }

  // Weg, Einfahrt, Hecke, Bäume und das Licht, das nachts aus dem Haus fällt
  buildEnvironment(env, hb) {
    const THREE = this.THREE;
    const b = this._envBounds;
    const group = new THREE.Group();
    this._scene.add(group);
    this._envGroup = group;
    const garden = new THREE.Group();
    group.add(garden);
    this._gardenGroup = garden;
    const mats = this._envMats = [];
    const mat = (opts, base) => {
      const m = new THREE.MeshStandardMaterial(opts);
      m.userData.base = base;
      mats.push(m);
      return m;
    };
    const strips = [];
    const strip = (e, kind) => {
      const r = this.stripRect(e, b);
      const tex = canvasTexture(THREE, pavingCanvas(kind));
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(Math.max(1, (r.x1 - r.x0) / 1.0), Math.max(1, (r.z1 - r.z0) / 1.0));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), mat({ map: tex, roughness: 0.95 }, 0xffffff));
      m.rotation.x = -Math.PI / 2;
      m.position.set((r.x0 + r.x1) / 2, kind === 'drive' ? 0.006 : 0.008, (r.z0 + r.z1) / 2);
      m.receiveShadow = true;
      m.userData.kind = kind;
      garden.add(m);
      strips.push({ r: r, side: e.side });
    };
    if (env.entry) strip(env.entry, 'path');
    if (env.drive) strip(env.drive, 'drive');
    this._envStrips = strips;

    // Hecke rund um das Grundstück, mit Lücken für Weg und Einfahrt
    const hedgeMat = mat({ map: null, roughness: 1 }, 0xffffff);
    const ht = 0.55;
    const side = (sideName, a0, a1, fixed, horizontal) => {
      let segs = [[a0, a1]];
      strips.filter((s) => s.side === sideName).forEach((s) => {
        const g0 = (horizontal ? s.r.x0 : s.r.z0) - 0.25, g1 = (horizontal ? s.r.x1 : s.r.z1) + 0.25;
        segs = segs.reduce((acc, seg) => {
          if (g1 <= seg[0] || g0 >= seg[1]) acc.push(seg);
          else {
            if (g0 - seg[0] > 0.3) acc.push([seg[0], g0]);
            if (seg[1] - g1 > 0.3) acc.push([g1, seg[1]]);
          }
          return acc;
        }, []);
      });
      segs.forEach((seg) => {
        const len = seg[1] - seg[0];
        const tex = canvasTexture(THREE, hedgeCanvas());
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(Math.max(1, len / 1.5), 1);
        const m = hedgeMat.clone();
        m.map = tex;
        m.userData.base = 0xffffff;
        mats.push(m);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? len : ht, 0.85, horizontal ? ht : len), m);
        mesh.position.set(horizontal ? (seg[0] + seg[1]) / 2 : fixed, 0.425, horizontal ? fixed : (seg[0] + seg[1]) / 2);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.hedge = sideName;
        garden.add(mesh);
      });
    };
    side('top', b.minX - ht / 2, b.maxX + ht / 2, b.minZ, true);
    side('bottom', b.minX - ht / 2, b.maxX + ht / 2, b.maxZ, true);
    side('left', b.minZ + ht / 2, b.maxZ - ht / 2, b.minX, false);
    side('right', b.minZ + ht / 2, b.maxZ - ht / 2, b.maxX, false);

    // Bäume in den Ecken und an den Seiten, wo Platz ist
    const busy = [{ x0: hb.minX - 0.8, x1: hb.maxX + 0.8, z0: hb.minZ - 0.8, z1: hb.maxZ + 0.8 }];
    strips.forEach((s) => busy.push({ x0: s.r.x0 - 0.8, x1: s.r.x1 + 0.8, z0: s.r.z0 - 0.8, z1: s.r.z1 + 0.8 }));
    const addBusy = (x, z, r) => busy.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
    ['hp', 'wb'].forEach((k) => {
      const o = this._energyObjs && this._energyObjs[k];
      if (o) addBusy(o.device.position.x, o.device.position.z, o.device.userData.r + 0.6);
    });
    if (this.outdoorMesh) {
      const p = this.outdoorMesh;
      busy.push({ x0: p.position.x - p.userData.w / 2 - 0.5, x1: p.position.x + p.userData.w / 2 + 0.5,
        z0: p.position.z - p.userData.h / 2 - 0.5, z1: p.position.z + p.userData.h / 2 + 0.5 });
    }
    if (this.compassGroup) addBusy(this.compassGroup.position.x, this.compassGroup.position.z, this.compassGroup.userData.r + 0.5);
    const trunk = mat({ color: 0x6b4a2f, roughness: 0.9 }, 0x6b4a2f);
    const leaves = [0x4f8a3c, 0x5f9c48, 0x3f7432].map((c) => mat({ color: c, roughness: 0.9, flatShading: true }, c));
    const mx = (b.minX + b.maxX) / 2, mz = (b.minZ + b.maxZ) / 2;
    // Die vordere rechte Ecke bleibt frei, von dort blickt die Standardansicht auf das Haus
    const cands = [[b.minX + 2.2, b.minZ + 2.2], [b.maxX - 2.2, b.minZ + 2.2], [b.minX + 2.2, b.maxZ - 2.2],
      [b.minX + 2.2, mz], [mx, b.minZ + 2.2], [b.maxX - 2.2, mz]];
    const rnd = seeded(Math.round(this.config.house.width * 31 + this.config.house.depth * 17));
    this.trees = [];
    cands.forEach((c) => {
      if (this.trees.length >= 5) return;
      const crown = 1.0 + rnd() * 0.5;
      const trunkH = 1.2 + rnd() * 0.5;
      if (busy.some((o) => c[0] > o.x0 - crown && c[0] < o.x1 + crown && c[1] > o.z0 - crown && c[1] < o.z1 + crown)) return;
      const tree = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, trunkH, 8), trunk);
      t.position.y = trunkH / 2;
      t.castShadow = true;
      tree.add(t);
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Mesh(new THREE.IcosahedronGeometry(crown * (0.7 + rnd() * 0.3), 1), leaves[k]);
        s.position.set((rnd() - 0.5) * crown * 0.8, trunkH + crown * 0.6 + rnd() * crown * 0.4, (rnd() - 0.5) * crown * 0.8);
        s.castShadow = true;
        tree.add(s);
      }
      tree.position.set(c[0], 0, c[1]);
      tree.userData.crown = crown;
      garden.add(tree);
      this.trees.push(tree);
    });

    // Nachts fällt warmes Licht aus dem Erdgeschoss auf den Boden
    const spillMat = new THREE.MeshBasicMaterial({ map: this._styleTex ? this._styleTex.rise : canvasTexture(THREE, riseCanvas()),
      color: 0xffc078, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    spillMat.visible = false;
    this._spillMat = spillMat;
    env.lit.forEach((e) => {
      const holder = new THREE.Group();
      const p = new THREE.Mesh(new THREE.PlaneGeometry(e.len * 0.8, 2.4), spillMat);
      p.rotation.x = -Math.PI / 2;
      p.renderOrder = 1;
      holder.add(p);
      holder.rotation.y = Math.atan2(-e.nx, -e.nz);
      holder.position.set(e.x + e.nx * 1.35, 0.014, e.z + e.nz * 1.35);
      group.add(holder);
    });
  }

  // Rasen nur mit Garten, sonst die ruhige Fläche in der Farbe des Himmels
  paintGround() {
    const g = this._ground;
    if (!g) return;
    const m = g.material;
    const want = this.gardenVisible ? this._lawnTex : null;
    if (m.map !== want) {
      m.map = want;
      m.needsUpdate = true;
    }
    m.color.setHex(this.gardenVisible ? grayHex(this.envBright()) : (this._skyNow || SKY_NONE).ground);
  }

  // Helligkeit von Rasen, Weg und Bäumen: am Tag voll, nachts gedämpft,
  // im Wärmebild und im Hologramm dunkler, damit die Werte leuchten
  envBright() {
    const base = typeof this._envLight === 'number' ? this._envLight : 0.6;
    const st = this.styleNow();
    return base * ((st === 'thermal' || st === 'hologram') ? 0.45 : 1);
  }

  paintGarden() {
    const f = this.envBright();
    (this._envMats || []).forEach((m) => m.color.setHex(mixColor(0x000000, m.userData.base, f)));
    this.paintGround();
  }

  // Sterne auf einer Kugel um die Kamera, zum Horizont hin schwächer
  buildStars() {
    const THREE = this.THREE;
    const group = new THREE.Group();
    const rnd = seeded(3);
    const make = (n, size, minB) => {
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const y = -0.12 + rnd() * 1.12;
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        pos[i * 3] = Math.cos(a) * r * 380;
        pos[i * 3 + 1] = y * 380;
        pos[i * 3 + 2] = Math.sin(a) * r * 380;
        const v = clamp((y + 0.12) / 0.25, 0, 1) * (minB + rnd() * (1 - minB));
        col[i * 3] = v * 0.92;
        col[i * 3 + 1] = v * 0.95;
        col[i * 3 + 2] = v;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: size, sizeAttenuation: false, vertexColors: true,
        transparent: true, opacity: 0, depthWrite: false }));
      pts.renderOrder = -9;
      pts.frustumCulled = false;
      group.add(pts);
    };
    make(700, 1.5, 0.35);
    make(90, 2.6, 0.7);
    group.visible = false;
    this._scene.add(group);
    this._stars = group;
  }

  moonAt(ms) {
    const c = this._hass && this._hass.config;
    if (!c || typeof c.latitude !== 'number' || typeof c.longitude !== 'number') return null;
    return Object.assign(moonPosition(ms, c.latitude, c.longitude), moonIllumination(ms));
  }

  // Mond mit Phase an seiner Stelle am Himmel, gleich weit entfernt wie die Sonne
  updateMoon(t, R, cx, cy, cz) {
    const m = this.moonMesh;
    if (!m) return null;
    const mp = this.moonAt(t);
    const show = !!mp && this.sunVisible && this.config.orientation.set && mp.elevation > -1;
    m.visible = show;
    if (!mp) return null;
    const dir = compassToScene(mp.azimuth, mp.elevation, this.config.orientation.north);
    m.position.set(cx + dir.x * R, cy + dir.y * R, cz + dir.z * R);
    const south = this.southern();
    const key = mp.fraction.toFixed(2) + (mp.waxing ? '+' : '-') + (south ? 's' : 'n');
    if (m.userData.key !== key) {
      m.userData.key = key;
      const cv = m.userData.canvas;
      const ctx = cv.getContext('2d');
      if (ctx) drawMoon(ctx, cv.width, mp.fraction, mp.waxing, south);
      m.material.map.needsUpdate = true;
    }
    return mp;
  }

  // Alles, was von der Tageszeit abhängt, außer Sonne und Himmelsfarben
  applyTimeOfDay(el, t) {
    const known = typeof el === 'number';
    const night = known ? clamp((2 - el) / 8, 0, 1) : 0;
    this._night = night;
    const stars = known ? clamp((-3 - el) / 8, 0, 1) : 0;
    if (this._stars) {
      this._stars.visible = stars > 0.01;
      this._stars.children.forEach((p) => { p.material.opacity = stars; });
    }
    if (this._sky) this._sky.material.uniforms.cloudShift.value = ((t / 3600000) * 0.02) % 1;
    if (this._poolMat) {
      this._poolMat.opacity = 0.32 * night;
      this._poolMat.visible = night > 0.01;
    }
    if (this._spillMat) {
      this._spillMat.opacity = 0.5 * night;
      this._spillMat.visible = night > 0.01;
    }
    if (this._styleMats) {
      this._styleMats.wall.emissive.setHex(mixColor(0x000000, 0xffa35c, 0.22 * night));
      this._styleMats.plate.emissive.setHex(mixColor(0x000000, 0xffa35c, 0.12 * night));
    }
    this._envLight = known ? clamp((el + 10) / 22, 0.22, 1) : 0.6;
    this.paintGarden();
  }

  /* ---------- 3D: Darstellungen ---------- */

  styleNow() {
    return STYLES.some((x) => x.value === this.styleName) ? this.styleName : 'dollhouse';
  }

  setStyle(s) {
    if (!STYLES.some((x) => x.value === s) || s === this.styleNow()) return;
    this.styleName = s;
    this.buildStyleButtons();
    this.buildLegend();
    if (this._ready3D) this.rebuildScene();
    this.refreshView();
  }

  buildStyleButtons() {
    const box = this.querySelector('#style-buttons');
    if (!box) return;
    box.innerHTML = '';
    STYLES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.style = s.value;
      b.textContent = s.label;
      if (s.value === this.styleNow()) b.classList.add('active');
      b.addEventListener('click', () => {
        this.setStyle(s.value);
        this.savePrefs();
      });
      box.appendChild(b);
    });
  }

  // Wert eines Raumes als Anteil von 0 bis 1 für Säulenhöhe und Wärmebild,
  // null ohne Wert. Die Bereiche stehen auch in der Legende des Wärmebilds.
  normValue(fi, ri) {
    const key = this.tempKey(fi, ri);
    const m = this.mode();
    if (m === 'fluct') {
      const fl = this.flucts[key];
      return fl ? clamp(fl.range / 5, 0, 1) : null;
    }
    const t = this.temps[key], h = this.hums[key];
    if (m === 'hum') return hasValue(h) ? clamp((parseFloat(h) - 30) / 40, 0, 1) : null;
    if (hasValue(t)) return clamp((parseFloat(t) - 15) / 12, 0, 1);
    if (m === 'both' && hasValue(h)) return clamp((parseFloat(h) - 30) / 40, 0, 1);
    return null;
  }

  // Kurzer Wert für die Schilder über den Räumen
  shortValue(fi, ri) {
    const key = this.tempKey(fi, ri);
    const f = this.fmt();
    const m = this.mode();
    if (m === 'fluct') {
      const fl = this.flucts[key];
      return fl ? f.kelvin(fl.range) + ' K' : '';
    }
    const t = this.temps[key], h = this.hums[key];
    const parts = [];
    if (m !== 'hum' && hasValue(t)) parts.push(f.temp(t) + '°');
    if ((m === 'hum' || m === 'both') && hasValue(h)) parts.push(f.hum(h) + ' %');
    return parts.join(' · ');
  }

  // Baut die Teile der gewählten Darstellung in die Etagengruppen. Die
  // unsichtbaren Raumkästen bleiben für Antippen, Auswahl und offene Fenster.
  buildStyle() {
    const THREE = this.THREE;
    const st = this.styleNow();
    const cfg = this.config;
    const W = cfg.house.width, D = cfg.house.depth;
    const classic = st === 'classic';
    this._styleRooms = {};
    this._heat = [];
    this._scan = null;
    this.roomMeshes.forEach((m) => { m.material.visible = classic; });
    this.slabMeshes.forEach((s) => { s.visible = classic; });
    const scene = new THREE.Group();
    this._scene.add(scene);
    this._styleScene = scene;
    this._styleMats = {
      wall: new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.95 }),
      cap: new THREE.MeshStandardMaterial({ color: 0x34373e, roughness: 0.8 }),
      side: new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.9 }),
      under: new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.9 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.9 }),
      darkWall: new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 0.7 }),
      plate: new THREE.MeshStandardMaterial({ color: 0xf5f6f8, roughness: 0.6 })
    };
    this._styleTex = {
      radial: canvasTexture(THREE, radialCanvas()),
      rise: canvasTexture(THREE, riseCanvas())
    };
    let baseY = 0;
    cfg.floors.forEach((floor, fi) => {
      const rooms = floor.rooms.map((r, ri) => {
        const x0 = r.x - W / 2, z0 = r.z - D / 2;
        return { room: r, fi: fi, ri: ri, x0: x0, z0: z0, x1: x0 + r.w, z1: z0 + r.d, w: r.w, d: r.d,
          cx: x0 + r.w / 2, cz: z0 + r.d / 2, open: roomTypeIsOpen(r.type), key: this.tempKey(fi, ri) };
      });
      const part = new THREE.Group();
      this.floorGroups[fi].add(part);
      if (st === 'dollhouse') this.buildDollhouse(part, rooms, baseY, floor.height);
      else if (st === 'thermal') this.buildThermal(part, rooms, baseY, floor.height, fi);
      else if (st === 'hologram') this.buildHologram(part, rooms, baseY, floor.height);
      else if (st === 'columns') this.buildColumns(part, rooms, baseY, floor.height);
      baseY += floor.height;
    });
    if (st === 'columns') {
      // Die Säule steht in der Mitte, der Name rückt nach vorn
      this.labels.forEach((l) => {
        const room = cfg.floors[l.userData.fi].rooms[l.userData.ri];
        l.position.z += Math.min(room.d * 0.3, 1);
      });
    }
    if (st === 'hologram') this.buildScan(scene, baseY);
    // Nachts warmes Licht auf den Böden, nicht im Wärmebild und Hologramm
    this._poolMat = null;
    if (['dollhouse', 'columns', 'classic'].indexOf(st) >= 0) {
      const pool = new THREE.MeshBasicMaterial({ map: this._styleTex.radial, color: 0xffb766, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false });
      pool.visible = false;
      this._poolMat = pool;
      let y = 0;
      cfg.floors.forEach((floor, fi) => {
        floor.rooms.forEach((r) => {
          const t = findRoomType(r.type);
          if (t && ['garage', 'carport', 'storage'].indexOf(t.value) >= 0) return;
          const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w * 0.9, r.d * 0.9), pool);
          m.rotation.x = -Math.PI / 2;
          m.position.set(r.x - W / 2 + r.w / 2, y + 0.035, r.z - D / 2 + r.d / 2);
          m.renderOrder = 3;
          this.floorGroups[fi].add(m);
        });
        y += floor.height;
      });
    }
    this.styleRoof(st);
    this.styleShadows(st, scene);
    this.buildFloorTags();
  }

  wallMesh(s, h, thick, mat) {
    const THREE = this.THREE;
    const len = Math.hypot(s[2] - s[0], s[3] - s[1]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + thick, h, thick), mat);
    m.position.set((s[0] + s[2]) / 2, h / 2, (s[1] + s[3]) / 2);
    if (Math.abs(s[2] - s[0]) < 1e-6) m.rotation.y = Math.PI / 2;
    return m;
  }

  // Puppenhaus: Böden aus Holz, Fliesen oder Beton, Wände halbhoch aufgeschnitten,
  // Temperatur als farbiger Schein auf dem Boden
  buildDollhouse(part, rooms, y, h) {
    const THREE = this.THREE;
    const M = this._styleMats;
    rooms.forEach((o) => {
      const kind = floorKind(o.room.type);
      const tex = canvasTexture(THREE, floorCanvas(kind));
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      const rep = kind === 'wood' ? 2 : 1.2;
      tex.repeat.set(Math.max(1, o.w / rep), Math.max(1, o.d / rep));
      const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.18, o.d), [M.side, M.side, top, M.under, M.side, M.side]);
      slab.position.set(o.cx, y - 0.09, o.cz);
      slab.castShadow = true;
      slab.receiveShadow = true;
      part.add(slab);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(o.w * 0.98, o.d * 0.98), new THREE.MeshBasicMaterial({
        map: this._styleTex.radial,
        transparent: true,
        opacity: 0.8,
        depthWrite: false
      }));
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(o.cx, y + 0.012, o.cz);
      glow.renderOrder = 2;
      glow.visible = false;
      part.add(glow);
      this._styleRooms[o.key] = { glow: glow };
    });
    const hw = Math.max(0.9, h * 0.45);
    wallSegments(rooms).forEach((sg) => {
      if (sg.open) return;
      const thick = sg.n === 1 ? 0.26 : 0.12;
      const wall = this.wallMesh(sg.s, hw, thick, M.wall);
      wall.position.y += y;
      wall.castShadow = true;
      wall.receiveShadow = true;
      part.add(wall);
      const cap = this.wallMesh(sg.s, 0.025, thick + 0.004, M.cap);
      cap.position.y = y + hw + 0.012;
      part.add(cap);
    });
  }

  // Wärmebild: Boden als Bild einer Wärmebildkamera, warme Luft als Schleier
  buildThermal(part, rooms, y, h, fi) {
    const THREE = this.THREE;
    const M = this._styleMats;
    if (!rooms.length) return;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    rooms.forEach((o) => {
      x0 = Math.min(x0, o.x0); x1 = Math.max(x1, o.x1);
      z0 = Math.min(z0, o.z0); z1 = Math.max(z1, o.z1);
    });
    const ppm = Math.min(32, 512 / Math.max(x1 - x0, z1 - z0));
    const W = Math.max(2, Math.ceil((x1 - x0) * ppm)), H = Math.max(2, Math.ceil((z1 - z0) * ppm));
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const tex = canvasTexture(THREE, cv);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((x0 + x1) / 2, y + 0.02, (z0 + z1) / 2);
    plane.renderOrder = 1;
    part.add(plane);
    const base = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.3, 0.14, z1 - z0 + 0.3), M.dark);
    base.position.set((x0 + x1) / 2, y - 0.07, (z0 + z1) / 2);
    part.add(base);
    wallSegments(rooms).forEach((sg) => {
      if (sg.open) return;
      const wall = this.wallMesh(sg.s, 0.42, sg.n === 1 ? 0.12 : 0.07, M.darkWall);
      wall.position.y += y;
      part.add(wall);
    });
    rooms.forEach((o) => {
      const veil = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ map: this._styleTex.rise, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const hh = h * 0.8;
      [[o.w, o.cx, o.z0, 0], [o.w, o.cx, o.z1, 0], [o.d, o.x0, o.cz, Math.PI / 2], [o.d, o.x1, o.cz, Math.PI / 2]].forEach((p) => {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(p[0] * 0.98, hh), mat);
        pl.position.set(p[1], y + hh / 2 + 0.05, p[2]);
        pl.rotation.y = p[3];
        pl.renderOrder = 3;
        veil.add(pl);
      });
      veil.visible = false;
      part.add(veil);
      this._styleRooms[o.key] = { veil: veil, veilMat: mat };
    });
    this._heat[fi] = { cv: cv, tex: tex, rooms: rooms, x0: x0, z0: z0, ppm: ppm, W: W, H: H, sig: null, buf: null };
  }

  // Wärmebild neu zeichnen, nur wenn sich die Werte einer Etage geändert haben
  updateThermal() {
    (this._heat || []).forEach((ht) => {
      if (!ht) return;
      const rs = ht.rooms.map((o) => Object.assign({}, o, { v: this.normValue(o.fi, o.ri) }));
      const sig = rs.map((o) => (o.v === null ? 'x' : o.v.toFixed(4))).join(',');
      if (sig === ht.sig) return;
      ht.sig = sig;
      ht.buf = heatPixels(rs, ht.x0, ht.z0, ht.ppm, ht.W, ht.H);
      const ctx = ht.cv.getContext('2d');
      const img = (ctx && typeof ctx.createImageData === 'function') ? ctx.createImageData(ht.W, ht.H) : null;
      if (img && img.data) {
        img.data.set(ht.buf);
        ctx.putImageData(img, 0, 0);
      }
      ht.tex.needsUpdate = true;
    });
  }

  // Hologramm: leuchtende Kanten, Raster am Boden, Lichtsäule je Raum
  buildHologram(part, rooms, y, h) {
    const THREE = this.THREE;
    const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
    rooms.forEach((o) => {
      const gt = canvasTexture(THREE, holoGridCanvas());
      gt.wrapS = THREE.RepeatWrapping;
      gt.wrapT = THREE.RepeatWrapping;
      gt.repeat.set(Math.max(1, Math.round(o.w)), Math.max(1, Math.round(o.d)));
      const grid = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d), new THREE.MeshBasicMaterial(Object.assign({ map: gt, opacity: 0.55 }, add)));
      grid.rotation.x = -Math.PI / 2;
      grid.position.set(o.cx, y + 0.02, o.cz);
      grid.renderOrder = 2;
      part.add(grid);
      const box = new THREE.BoxGeometry(o.w, h, o.d);
      const vol = new THREE.Mesh(box, new THREE.MeshBasicMaterial(Object.assign({ opacity: 0.06 }, add)));
      vol.position.set(o.cx, y + h / 2, o.cz);
      part.add(vol);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial(Object.assign({ opacity: 0.95 }, add)));
      vol.add(edges);
      const halo = new THREE.LineSegments(edges.geometry, new THREE.LineBasicMaterial(Object.assign({ color: HOLO_CYAN, opacity: 0.25 }, add)));
      halo.scale.set(1.015, 1.01, 1.015);
      vol.add(halo);
      const r = clamp(Math.min(o.w, o.d) * 0.06, 0.12, 0.28);
      const column = new THREE.Group();
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 24, 1, true),
        new THREE.MeshBasicMaterial(Object.assign({ map: this._styleTex.rise, opacity: 0.95, side: THREE.DoubleSide }, add)));
      const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 1, 12), new THREE.MeshBasicMaterial(Object.assign({ opacity: 0.9 }, add)));
      column.add(beam);
      column.add(core);
      column.visible = false;
      part.add(column);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.6, r * 2.3, 48),
        new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide, opacity: 0.8 }, add)));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(o.cx, y + 0.03, o.cz);
      ring.visible = false;
      part.add(ring);
      const tag = this.makeValueTag();
      part.add(tag);
      this._styleRooms[o.key] = { grid: grid, vol: vol, edges: edges, column: column, beam: beam, core: core, ring: ring,
        tag: tag, base: y, hmin: 0.35, hmax: h * 0.92, cx: o.cx, cz: o.cz };
    });
  }

  // Waagrechte Scanebene, wandert im Hologramm langsam auf und ab
  buildScan(scene, top) {
    const THREE = this.THREE;
    const hb = this._houseBounds;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(hb.maxX - hb.minX + 1, hb.maxZ - hb.minZ + 1), new THREE.MeshBasicMaterial({
      color: HOLO_CYAN, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((hb.minX + hb.maxX) / 2, top * 0.6, (hb.minZ + hb.maxZ) / 2);
    plane.add(new THREE.LineSegments(new THREE.EdgesGeometry(plane.geometry), new THREE.LineBasicMaterial({
      color: HOLO_CYAN, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })));
    scene.add(plane);
    this._scan = plane;
  }

  animateScan(now) {
    const s = this._scan;
    if (!s || this._visible === false || this.styleNow() !== 'hologram') return false;
    const hb = this._houseBounds;
    const k = (Math.sin(now / 1000 * 0.6) + 1) / 2;
    s.position.y = 0.1 + k * Math.max(0.5, hb.maxY - 0.3);
    return true;
  }

  // Säulen: helle Tafeln je Raum, Temperatur als farbige Säule
  buildColumns(part, rooms, y, h) {
    const THREE = this.THREE;
    const M = this._styleMats;
    rooms.forEach((o) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.1, o.w - 0.06), 0.1, Math.max(0.1, o.d - 0.06)), M.plate);
      plate.position.set(o.cx, y - 0.05, o.cz);
      plate.castShadow = true;
      plate.receiveShadow = true;
      part.add(plate);
      const tile = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.1, o.w - 0.16), 0.03, Math.max(0.1, o.d - 0.16)),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
      tile.position.set(o.cx, y + 0.015, o.cz);
      tile.receiveShadow = true;
      part.add(tile);
      const r = clamp(Math.min(o.w, o.d) * 0.14, 0.22, 0.55);
      const column = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 40),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.05 }));
      column.castShadow = true;
      column.visible = false;
      part.add(column);
      const tag = this.makeValueTag();
      part.add(tag);
      this._styleRooms[o.key] = { tile: tile, column: column, tag: tag, base: y + 0.03, hmin: 0.25, hmax: h * 0.95, cx: o.cx, cz: o.cz };
    });
  }

  styleRoof(st) {
    const roof = this.roofMesh;
    if (!roof) return;
    const set = {
      dollhouse: [0xb0563d, 0x6b2d1f, 0.9],
      thermal: [0x1a0b26, 0xff7a3d, 0.75],
      hologram: [0x0a2533, HOLO_CYAN, 0.85],
      columns: [0xffffff, 0x9aa3b2, 0.5],
      classic: [0x6b4f3f, 0x3a2c24, 0.6]
    }[st];
    roof.material.color.setHex(set[0]);
    roof.children.forEach((ch) => {
      if (ch.isLineSegments) {
        ch.material.color.setHex(set[1]);
        ch.material.opacity = set[2];
      }
    });
  }

  roofOpacity() {
    const st = this.styleNow();
    const o = this.opacity;
    if (st === 'dollhouse') return clamp(0.3 + o * 0.6, 0.3, 0.9);
    if (st === 'thermal' || st === 'columns') return clamp(0.03 + o * 0.15, 0.03, 0.2);
    if (st === 'hologram') return clamp(0.02 + o * 0.1, 0.02, 0.15);
    return Math.min(0.9, o + 0.15);
  }

  // Schatten nach Sonnenstand im Puppenhaus und bei den Säulen
  styleShadows(st, scene) {
    const THREE = this.THREE;
    const sun = this._sunLight;
    const R = this._renderer;
    const on = SHADOW_STYLES.indexOf(st) >= 0 && !!(R && R.shadowMap && sun && sun.shadow);
    if (R && R.shadowMap) {
      R.shadowMap.enabled = true;
      R.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if (sun) sun.castShadow = on;
    if (!on) return;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    this.updateShadowBounds();
    const size = (this._groundR || 30) * 2;
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity: st === 'columns' ? 0.22 : 0.3 }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = -0.005;
    catcher.receiveShadow = true;
    scene.add(catcher);
  }

  updateShadowBounds() {
    const sun = this._sunLight;
    if (!sun || !sun.castShadow || !sun.shadow || !this._houseBounds) return;
    const hb = this._houseBounds;
    let half = Math.max(hb.maxX - hb.minX, hb.maxZ - hb.minZ, hb.maxY - hb.minY) / 2 + 6;
    const eb = this._envBounds;
    if (eb && this.gardenVisible) half = Math.max(half, Math.abs(eb.minX), Math.abs(eb.maxX), Math.abs(eb.minZ), Math.abs(eb.maxZ)) + 2;
    const sc = sun.shadow.camera;
    sc.left = -half;
    sc.right = half;
    sc.top = half;
    sc.bottom = -half;
    sc.near = 0.5;
    sc.far = 500;
    sc.updateProjectionMatrix();
  }

  // Werteschild über einem Raum, gleich groß auf dem Bildschirm
  makeValueTag() {
    const THREE = this.THREE;
    const made = makeTagTexture(THREE, '', '--', NO_VALUE);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: made.texture, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
    tag.center.set(0.5, 0);
    tag.renderOrder = 9;
    tag.userData = { text: '', aspect: made.aspect, px: 20 };
    tag.visible = false;
    this.scaleTag(tag);
    return tag;
  }

  updateValueTag(tag, text, color) {
    const key = text + '|' + color;
    if (tag.userData.text === key) return;
    const made = makeTagTexture(this.THREE, '', text, color);
    if (tag.material.map) tag.material.map.dispose();
    tag.material.map = made.texture;
    tag.material.needsUpdate = true;
    tag.userData.text = key;
    tag.userData.aspect = made.aspect;
    this.scaleTag(tag);
  }

  // Etagennamen neben dem Haus, erscheinen beim Auseinanderfahren
  buildFloorTags() {
    const THREE = this.THREE;
    const cfg = this.config;
    this.floorTags = [];
    if (cfg.floors.length < 2) return;
    const W = cfg.house.width, D = cfg.house.depth;
    let baseY = 0;
    cfg.floors.forEach((floor, fi) => {
      let x0 = -W / 2, z1 = D / 2;
      floor.rooms.forEach((r) => {
        x0 = Math.min(x0, r.x - W / 2);
        z1 = Math.max(z1, r.z - D / 2 + r.d);
      });
      const made = makeTagTexture(THREE, floor.name, '', 0x9aa3b2);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: made.texture, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
      tag.center.set(1, 0.5);
      tag.renderOrder = 9;
      tag.userData = { aspect: made.aspect, px: 20, floorTag: true };
      this.scaleTag(tag);
      tag.position.set(x0 - 0.4, baseY + floor.height * 0.4, z1);
      this.floorGroups[fi].add(tag);
      this.floorTags.push(tag);
      baseY += floor.height;
    });
    this.updateFloorTags();
  }

  updateFloorTags() {
    const a = clamp((this.explode - 0.15) / 0.45, 0, 1);
    (this.floorTags || []).forEach((t) => {
      t.material.opacity = a;
      t.visible = a > 0.01;
    });
  }

  // Werte auf die Teile der Darstellung übertragen
  updateStyle() {
    const st = this.styleNow();
    if (st === 'classic' || !this._styleRooms) return;
    this.config.floors.forEach((floor, fi) => floor.rooms.forEach((room, ri) => {
      const o = this._styleRooms[this.tempKey(fi, ri)];
      if (!o) return;
      const v = this.normValue(fi, ri);
      const has = v !== null;
      const col = this.valueColor(fi, ri, room);
      if (o.glow) {
        o.glow.visible = has;
        o.glow.material.color.setHex(col);
      }
      if (o.veil) {
        o.veil.visible = has;
        if (has) o.veilMat.color.setHex(rampHex(IR_STOPS, v));
      }
      if (o.grid) {
        [o.grid, o.vol, o.edges, o.ring, o.beam, o.core].forEach((m) => m.material.color.setHex(col));
        o.ring.visible = has;
      }
      if (o.tile) o.tile.material.color.setHex(mixColor(col, 0xffffff, 0.78));
      if (o.column) {
        o.column.visible = has;
        if (o.column.material) {
          o.column.material.color.setHex(col);
          o.column.material.emissive.setHex(mixColor(0x000000, col, 0.18));
        }
        const hgt = o.hmin + (has ? v : 0) * (o.hmax - o.hmin);
        o.column.scale.y = hgt;
        o.column.position.set(o.cx, o.base + 0.02 + hgt / 2, o.cz);
        o.tag.visible = has;
        o.tag.position.set(o.cx, o.base + 0.12 + hgt, o.cz);
        if (has) this.updateValueTag(o.tag, this.shortValue(fi, ri), col);
      }
    }));
    if (st === 'thermal') this.updateThermal();
  }

  // Knopf in der oberen Leiste: Etagen weich auseinander- und zusammenfahren
  toggleExplode() {
    this.animateExplode(this.explode > 0.5 ? 0 : 1);
  }

  animateExplode(to) {
    const from = this.explode;
    const target = clamp(to, 0, 1);
    this.stopExplodeAnim();
    this._explodeTarget = target;
    this.paintExplodeBtn(target > 0.5);
    if (!this._ready3D || this._stopped || Math.abs(target - from) < 1e-3) {
      this.setExplode(target);
      this.syncExplodeSlider();
      return;
    }
    const dur = 900;
    const start = Date.now();
    const step = () => {
      const k = clamp((Date.now() - start) / dur, 0, 1);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.setExplode(from + (target - from) * e);
      this.syncExplodeSlider();
      this._explodeRaf = (k < 1 && !this._stopped) ? requestAnimationFrame(step) : 0;
    };
    this._explodeRaf = requestAnimationFrame(step);
  }

  stopExplodeAnim() {
    if (this._explodeRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this._explodeRaf);
    this._explodeRaf = 0;
  }

  paintExplodeBtn(on) {
    const b = this.querySelector('#explode-btn');
    if (!b) return;
    b.classList.toggle('active', !!on);
    b.setAttribute('aria-pressed', String(!!on));
  }

  syncExplodeSlider() {
    const r = this.querySelector('#explode');
    if (r) r.value = String(Math.round(this.explode * 100));
  }

  /* ---------- 3D: Energiefluss ---------- */

  southern() {
    const c = this._hass && this._hass.config;
    return !!(c && typeof c.latitude === 'number' && c.latitude < 0);
  }

  // Platz an einer Seite des Hauptbaus. f ist der Anteil entlang der Seite.
  // Steht an dieser Stelle ein Anbau im Erdgeschoss, rückt das Gerät vor dessen
  // Außenwand. rot dreht die Vorderseite des Geräts vom Haus weg.
  sidePlacement(side, f, dev) {
    const cfg = this.config;
    const W = cfg.house.width, D = cfg.house.depth;
    const u = dev.userData;
    const gap = 0.45 + u.d / 2;
    const half = u.w / 2 + 0.2;
    const across = side === 'top' || side === 'bottom';
    const along = across ? -W / 2 + f * W : -D / 2 + f * D;
    const rooms = ((cfg.floors[0] && cfg.floors[0].rooms) || []).map((rm) => ({
      x0: rm.x - W / 2, x1: rm.x - W / 2 + rm.w, z0: rm.z - D / 2, z1: rm.z - D / 2 + rm.d
    })).filter((r) => (across ? r.x0 < along + half && r.x1 > along - half : r.z0 < along + half && r.z1 > along - half));
    if (side === 'top') return { x: along, z: Math.min(-D / 2, ...rooms.map((r) => r.z0)) - gap, rot: Math.PI };
    if (side === 'bottom') return { x: along, z: Math.max(D / 2, ...rooms.map((r) => r.z1)) + gap, rot: 0 };
    if (side === 'left') return { x: Math.min(-W / 2, ...rooms.map((r) => r.x0)) - gap, z: along, rot: -Math.PI / 2 };
    return { x: Math.max(W / 2, ...rooms.map((r) => r.x1)) + gap, z: along, rot: Math.PI / 2 };
  }

  // Wallbox im Carport, sonst in der Garage, an der Wand, die dem Haus am nächsten ist
  carportPlacement() {
    const cfg = this.config;
    const f0 = cfg.floors[0];
    if (!f0) return null;
    const isType = (rm, v) => {
      const t = findRoomType(rm.type);
      return !!(t && t.value === v);
    };
    const rm = f0.rooms.find((r) => isType(r, 'carport')) || f0.rooms.find((r) => isType(r, 'garage'));
    if (!rm) return null;
    const W = cfg.house.width, D = cfg.house.depth;
    const x0 = rm.x - W / 2, x1 = x0 + rm.w, z0 = rm.z - D / 2, z1 = z0 + rm.d;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const ix = Math.min(0.3, rm.w / 2), iz = Math.min(0.3, rm.d / 2);
    const opts = [
      { dist: Math.hypot(x0, cz), x: x0 + ix, z: cz, rot: Math.PI / 2 },
      { dist: Math.hypot(x1, cz), x: x1 - ix, z: cz, rot: -Math.PI / 2 },
      { dist: Math.hypot(cx, z0), x: cx, z: z0 + iz, rot: 0 },
      { dist: Math.hypot(cx, z1), x: cx, z: z1 - iz, rot: Math.PI }
    ];
    return opts.reduce((a, b) => (b.dist < a.dist ? b : a));
  }

  // Baut alles für den Energiefluss. Gibt die vorderste Kante der Geräte an der
  // unteren Seite zurück, damit die Außentafel nicht darauf liegt.
  buildEnergy(roofMesh, rw, rd) {
    const THREE = this.THREE;
    const en = this.config.energy;
    this._energyObjs = {};
    this.flows = [];
    this.pvPanels = [];
    this._pvSouth = this.southern();
    if (!ENERGY_ITEMS.some((it) => en[it.field])) return -Infinity;

    const group = new THREE.Group();
    this._scene.add(group);
    this.energyGroup = group;
    const items = {};
    ENERGY_ITEMS.forEach((it) => { items[it.key] = it; });
    let front = -Infinity;

    // Verteilpunkt im Haus: unter den Modulen, sonst in der Mitte des Hauptbaus
    const hub = new THREE.Vector3(0, 0.15, 0);
    this._energyHub = hub;
    if (en.pv_entity) {
      const panels = this.buildPvPanels(roofMesh, rw, rd);
      this.pvPanels = panels;
      const centers = panels.map((p) => p.getWorldPosition(new THREE.Vector3()));
      hub.x = centers.reduce((s, c) => s + c.x, 0) / centers.length;
      hub.z = centers.reduce((s, c) => s + c.z, 0) / centers.length;
      // Ein Schild für die ganze Anlage, über der ersten Fläche
      const tag = this.makeEnergyTag(items.pv);
      tag.position.set(0, 0, 0.45);
      panels[0].add(tag);
      const flows = panels.map((p) => {
        const f = this.makeFlow(items.pv, this.pvPath(p));
        group.add(f.line);
        return f;
      });
      this._energyObjs.pv = { tag: tag, flows: flows };
    }

    const place = (key, dev, side, f) => {
      const u = dev.userData;
      const p = side === 'auto'
        ? (this.carportPlacement() || this.sidePlacement('right', f, dev))
        : this.sidePlacement(side, f, dev);
      dev.position.set(p.x, 0, p.z);
      dev.rotation.y = p.rot;
      u.r = Math.max(u.w, u.d) / 2;
      group.add(dev);
      const tag = this.makeEnergyTag(items[key]);
      tag.position.set(p.x, u.h + 0.25, p.z);
      group.add(tag);
      // Leitung vom Verteilpunkt zur Rückseite des Geräts
      const back = new THREE.Vector3(p.x - Math.sin(p.rot) * u.d / 2, 0.15, p.z - Math.cos(p.rot) * u.d / 2);
      const flow = this.makeFlow(items[key], [hub, back]);
      group.add(flow.line);
      this._energyObjs[key] = { device: dev, tag: tag, flows: [flow] };
      if (side === 'bottom') front = Math.max(front, p.z + u.r);
    };
    if (en.heatpump_entity) place('hp', this.makeHeatPump(), en.heatpump_side, 0.3);
    if (en.wallbox_entity) place('wb', this.makeWallbox(), en.wallbox_side, 0.72);
    return front;
  }

  // Dachflächen in Koordinaten des Daches. e: Mitte der Traufe, u: hangaufwärts,
  // n: nach außen, bw und tw: Breite an Traufe und First, side: Seite im
  // Grundriss, zu der die Fläche abfällt.
  roofFaces(roofMesh, rw, rd) {
    const THREE = this.THREE;
    const r = this.config.roof;
    const H = r.height, hw = rw / 2, hd = rd / 2;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const faces = [];
    const add = (e, top, along, bw, tw) => {
      const d = top.clone().sub(e);
      const len = d.length();
      const u = d.normalize();
      const n = new THREE.Vector3().crossVectors(along, u).normalize();
      if (n.y < 0) n.negate();
      const w = n.clone().applyAxisAngle(V(0, 1, 0), roofMesh.rotation.y);
      const side = Math.abs(w.x) > Math.abs(w.z) ? (w.x > 0 ? 'right' : 'left') : (w.z > 0 ? 'bottom' : 'top');
      faces.push({ e: e, u: u, n: n, len: len, bw: bw, tw: tw, side: side });
    };
    if (r.type === 'gable' || r.type === 'hip') {
      const inset = r.type === 'hip' ? Math.min(hw * 0.6, hd) : 0;
      add(V(0, 0, hd), V(0, H, 0), V(1, 0, 0), rw, rw - 2 * inset);
      add(V(0, 0, -hd), V(0, H, 0), V(1, 0, 0), rw, rw - 2 * inset);
      if (r.type === 'hip') {
        add(V(-hw, 0, 0), V(-hw + inset, H, 0), V(0, 0, 1), rd, 0);
        add(V(hw, 0, 0), V(hw - inset, H, 0), V(0, 0, 1), rd, 0);
      }
    } else if (r.type === 'mono') {
      add(V(0, 0, -hd), V(0, H, hd), V(1, 0, 0), rw, rw);
    }
    return faces;
  }

  // Module auf den gewählten Dachflächen. Ohne Auswahl auf der Fläche, die am
  // meisten zur Mittagssonne zeigt, beim Flachdach flach liegend.
  buildPvPanels(roofMesh, rw, rd) {
    const THREE = this.THREE;
    const r = this.config.roof;
    const chosen = this.config.energy.pv_faces;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    if (r.type === 'flat') {
      const sides = SIDES.map((s) => s.value).filter((s) => chosen.indexOf(s) >= 0);
      if (!sides.length) {
        return [this.makePvPanel(roofMesh, V(0, 0.15, 0), V(0, 0, -1), V(0, 1, 0),
          Math.max(0.6, rw - 2 * Math.max(0.4, rw * 0.08)), rd * 0.5)];
      }
      // Aufständerung: je gewählter Seite ein Feld, leicht zu dieser Seite geneigt
      const dir = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };
      const alongX = rw >= rd;
      sides.sort((a, b) => (alongX ? dir[a][0] - dir[b][0] : dir[a][1] - dir[b][1]));
      const k = sides.length;
      const sa = Math.sin(12 * Math.PI / 180), ca = Math.cos(12 * Math.PI / 180);
      return sides.map((s, i) => {
        const cw = alongX ? rw / k : rw, cd = alongX ? rd : rd / k;
        const cx = alongX ? -rw / 2 + (i + 0.5) * cw : 0;
        const cz = alongX ? 0 : -rd / 2 + (i + 0.5) * cd;
        const dx = dir[s][0], dz = dir[s][1];
        const along = dx !== 0 ? cw : cd;
        const across = dx !== 0 ? cd : cw;
        const ph = along * 0.6 / ca;
        const pw = Math.max(0.6, across - 2 * Math.max(0.3, across * 0.08));
        return this.makePvPanel(roofMesh, V(cx, 0.15 + ph / 2 * sa, cz),
          V(-ca * dx, sa, -ca * dz), V(sa * dx, ca, sa * dz), pw, ph);
      });
    }

    const faces = this.roofFaces(roofMesh, rw, rd);
    let use = faces.filter((f) => chosen.indexOf(f.side) >= 0);
    if (!use.length && !this.config.orientation.set) {
      // Ohne Norden keine Himmelsrichtung, dann die Fläche nach unten im Grundriss
      use = faces.filter((f) => f.side === 'bottom');
      if (!use.length) use = [faces[0]];
    }
    if (!use.length) {
      const want = this.southern() ? 0 : 180;
      const north = this.config.orientation.north;
      const off = (f) => Math.abs(((((north + SIDE_AZ[f.side] - want) % 360) + 540) % 360) - 180);
      use = [faces.reduce((a, b) => (off(b) < off(a) - 1e-6 ? b : a))];
    }
    return use.map((f) => {
      // Dreieck des Walmdachs: unten breit, deshalb tiefer ansetzen
      const tri = f.tw < f.bw * 0.5;
      const t0 = tri ? 0.08 : 0.225, t1 = tri ? 0.54 : 0.775;
      const wAt = (t) => f.bw + (f.tw - f.bw) * t;
      const pw = Math.max(0.6, Math.min(wAt(t0), wAt(t1)) - 2 * Math.max(0.4, f.bw * 0.08));
      const c = f.e.clone().addScaledVector(f.u, f.len * (t0 + t1) / 2);
      return this.makePvPanel(roofMesh, c, f.u, f.n, pw, (t1 - t0) * f.len);
    });
  }

  makePvPanel(roofMesh, c, u, n, pw, ph) {
    const THREE = this.THREE;
    const tex = makePanelTexture(THREE);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, Math.round(pw / 1.1)), Math.max(1, Math.round(ph / 1.8)));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x5f6878,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    const x = new THREE.Vector3().crossVectors(u, n);
    panel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, n));
    panel.position.copy(c).addScaledVector(n, 0.06);
    panel.renderOrder = 4;
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(panel.geometry),
      new THREE.LineBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.2 }));
    panel.add(edge);
    panel.userData = { edge: edge, w: pw, h: ph };
    roofMesh.add(panel);
    return panel;
  }

  // Außeneinheit der Wärmepumpe, Vorderseite mit Lüfter zeigt nach +z
  makeHeatPump() {
    const THREE = this.THREE;
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xd5d9df, roughness: 0.6, metalness: 0.1 }));
    body.position.y = 0.4;
    g.add(body);
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.27, 32), new THREE.MeshBasicMaterial({ color: 0x2b3038 }));
    fan.position.set(-0.14, 0.42, 0.212);
    g.add(fan);
    g.userData = { w: 1.0, d: 0.42, h: 0.8 };
    return g;
  }

  // Ladesäule mit Leuchte, die beim Laden grün wird
  makeWallbox() {
    const THREE = this.THREE;
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.3, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x3a4150, roughness: 0.5, metalness: 0.2 }));
    post.position.y = 0.65;
    g.add(post);
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0x5d6675 }));
    lamp.position.set(0, 1.0, 0.112);
    g.add(lamp);
    g.userData = { w: 0.32, d: 0.22, h: 1.3, lamp: lamp };
    return g;
  }

  // Kleines Schild in einer Zeile. Es behält auf dem Bildschirm seine Größe,
  // dreht sich zum Betrachter und steht über seinem Ankerpunkt.
  makeEnergyTag(item) {
    const THREE = this.THREE;
    const made = makeTagTexture(THREE, item.tag, '--', NO_VALUE);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({
      map: made.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      sizeAttenuation: false
    }));
    tag.center.set(0.5, 0);
    tag.renderOrder = 7;
    tag.userData = { text: '', aspect: made.aspect };
    this.scaleTag(tag);
    return tag;
  }

  // Höhe TAG_PX Bildpunkte, unabhängig vom Abstand zur Kamera
  scaleTag(tag) {
    const fov = this._camera ? this._camera.fov : 50;
    const s = (tag.userData.px || TAG_PX) * 2 * Math.tan(fov * Math.PI / 360) / (this._viewH || 600);
    tag.scale.set(s * tag.userData.aspect, s, 1);
  }

  updateEnergyTag(tag, item, w, active) {
    const text = this.fmt().power(w);
    const color = active ? item.color : NO_VALUE;
    const key = text + '|' + color;
    if (tag.userData.text === key) return;
    const made = makeTagTexture(this.THREE, item.tag, text, color);
    if (tag.material.map) tag.material.map.dispose();
    tag.material.map = made.texture;
    tag.material.needsUpdate = true;
    tag.userData.text = key;
    tag.userData.aspect = made.aspect;
    this.scaleTag(tag);
  }

  // Leitung mit wandernden Punkten in Flussrichtung
  makeFlow(item, pts) {
    const THREE = this.THREE;
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({
      color: item.color,
      transparent: true,
      opacity: 0.12,
      depthWrite: false
    }));
    line.renderOrder = 6;
    const flow = { key: item.key, line: line, dots: [], phase: 0, speed: 0, active: false, pts: [], cum: [0], len: 0 };
    this.setFlowPath(flow, pts);
    const n = clamp(Math.round(flow.len / 0.8), 4, 14);
    const geo = new THREE.SphereGeometry(0.1, 12, 8);
    const mat = new THREE.MeshBasicMaterial({ color: item.color, transparent: true, opacity: 0.95, depthWrite: false });
    for (let i = 0; i < n; i++) {
      const d = new THREE.Mesh(geo, mat);
      d.visible = false;
      d.renderOrder = 6;
      line.add(d);
      flow.dots.push(d);
    }
    this.placeDots(flow);
    this.flows.push(flow);
    return flow;
  }

  setFlowPath(flow, pts) {
    flow.pts = pts.map((q) => q.clone());
    flow.cum = [0];
    for (let i = 1; i < flow.pts.length; i++) flow.cum.push(flow.cum[i - 1] + flow.pts[i].distanceTo(flow.pts[i - 1]));
    flow.len = flow.cum[flow.cum.length - 1];
    const old = flow.line.geometry;
    flow.line.geometry = new this.THREE.BufferGeometry().setFromPoints(flow.pts);
    if (old) old.dispose();
    this.placeDots(flow);
  }

  pointOnPath(flow, s, out) {
    const pts = flow.pts, cum = flow.cum;
    if (pts.length < 2) return out;
    const dist = s * flow.len;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < dist) i++;
    const seg = cum[i] - cum[i - 1];
    return out.copy(pts[i - 1]).lerp(pts[i], seg > 0 ? clamp((dist - cum[i - 1]) / seg, 0, 1) : 0);
  }

  placeDots(flow) {
    const n = flow.dots.length;
    flow.dots.forEach((d, i) => this.pointOnPath(flow, (i / n + flow.phase) % 1, d.position));
  }

  // Von der Mitte einer Modulfläche senkrecht nach unten, dann zum Verteilpunkt
  pvPath(panel) {
    const c = panel.getWorldPosition(new this.THREE.Vector3());
    const hub = this._energyHub;
    const below = new this.THREE.Vector3(c.x, hub.y, c.z);
    return below.distanceTo(hub) > 0.01 ? [c, below, hub] : [c, hub];
  }

  // Die Leitungen der Module folgen dem Dach, wenn die Etagen angehoben werden
  updateFlowPaths() {
    const pv = this._energyObjs && this._energyObjs.pv;
    if (!pv || !this._energyHub) return;
    pv.flows.forEach((f, i) => {
      if (this.pvPanels[i]) this.setFlowPath(f, this.pvPath(this.pvPanels[i]));
    });
  }

  updateEnergy() {
    const objs = this._energyObjs || {};
    ENERGY_ITEMS.forEach((it) => {
      const o = objs[it.key];
      if (!o) return;
      const w = this.energy[it.key];
      const active = hasValue(w) && w > FLOW_MIN_W;
      this.updateEnergyTag(o.tag, it, w, active);
      o.flows.forEach((f) => {
        f.active = active;
        // Schneller bei mehr Leistung, logarithmisch, damit kleine Werte sichtbar bleiben
        f.speed = active ? 0.6 + 0.6 * Math.log10(1 + w / 100) : 0;
        f.line.material.opacity = active ? 0.45 : 0.12;
        f.dots.forEach((d) => { d.visible = active; });
      });
      if (o.device && o.device.userData.lamp) o.device.userData.lamp.material.color.setHex(active ? it.color : 0x5d6675);
    });
    if (this.pvPanels.length) {
      const w = this.energy.pv;
      const ratio = hasValue(w) ? clamp(w / (this.config.energy.pv_peak * 1000), 0, 1) : 0;
      this.pvPanels.forEach((p) => {
        p.material.color.setHex(mixColor(0x5f6878, 0xffffff, ratio));
        p.userData.edge.material.opacity = 0.2 + 0.8 * ratio;
      });
    }
  }

  // Bewegt die Punkte. Gibt true zurück, solange etwas fließt und zu sehen ist.
  animateFlows(now) {
    const running = this.flows.filter((f) => f.active && f.len > 0 && f.line.visible);
    if (!running.length || !this.energyGroup || !this.energyGroup.visible || this._visible === false) {
      this._flowT = 0;
      return false;
    }
    const dt = this._flowT ? clamp((now - this._flowT) / 1000, 0, 0.1) : 0;
    this._flowT = now;
    running.forEach((f) => {
      f.phase = (f.phase + dt * f.speed / f.len) % 1;
      this.placeDots(f);
    });
    return true;
  }

  // Etwa 25 Bilder pro Sekunde reichen für die Punkte und schonen das Gerät
  scheduleFlowFrame() {
    if (this._flowTimer || this._stopped) return;
    this._flowTimer = setTimeout(() => {
      this._flowTimer = null;
      this.requestRender();
    }, 40);
  }

  stopFlowTimer() {
    if (this._flowTimer) clearTimeout(this._flowTimer);
    this._flowTimer = null;
    this._flowT = 0;
  }

  applyVisibility() {
    this.floorGroups.forEach((g, i) => { g.visible = !this.hiddenFloors.has(i); });
    if (this.roofGroup) this.roofGroup.visible = !this.roofHidden;
    this.labels.forEach((l) => { l.visible = this.labelsVisible; });
    if (this.outdoorMesh) this.outdoorMesh.visible = this.outdoorVisible;
    if (this.compassGroup) this.compassGroup.visible = this.sunVisible && this.config.orientation.set;
    if (this.energyGroup) this.energyGroup.visible = this.energyVisible;
    if (this._gardenGroup) this._gardenGroup.visible = this.gardenVisible;
    this.paintGround();
    this.updateShadowBounds();
    this.pvPanels.forEach((pn) => { pn.visible = this.energyVisible; });
    const pvo = this._energyObjs && this._energyObjs.pv;
    if (pvo) pvo.flows.forEach((f) => { f.line.visible = !this.roofHidden; });
    this.updateSun(this.isLive() ? Date.now() : this.histBuckets[this.histIndex], true);
    this.requestRender();
  }

  // Sonnenstand aus Standort und Uhrzeit, ersatzweise aus sun.sun
  sunAt(ms) {
    const c = this._hass && this._hass.config;
    if (c && typeof c.latitude === 'number' && typeof c.longitude === 'number') {
      return sunPosition(ms, c.latitude, c.longitude);
    }
    const st = this._hass && this._hass.states && this._hass.states['sun.sun'];
    const a = st && st.attributes;
    if (this.isLive() && a && hasValue(a.azimuth) && hasValue(a.elevation)) {
      return { azimuth: parseFloat(a.azimuth), elevation: parseFloat(a.elevation) };
    }
    return null;
  }

  updateSun(ms, force) {
    if (!this._ready3D || !this._houseBounds || !this.compassGroup || !this._sunLight) return;
    const t = ms || Date.now();
    if (!force && Math.abs(t - (this._sunT || 0)) < 60000) return;
    this._sunT = t;
    const light = this._sunLight;
    const at = this.sunAt(t);
    this.paintSky(at ? at.elevation : null);
    const pos = this.sunVisible ? at : null;
    this.sunPos = pos;
    const hb = this._houseBounds;
    const cx = (hb.minX + hb.maxX) / 2, cy = (hb.minY + hb.maxY) / 2, cz = (hb.minZ + hb.maxZ) / 2;
    light.target.position.set(cx, cy, cz);
    const R = Math.max(hb.maxX - hb.minX, hb.maxZ - hb.minZ, hb.maxY - hb.minY) * 0.9 + 6;
    const moon = this.updateMoon(t, R, cx, cy, cz);
    this.applyTimeOfDay(at ? at.elevation : null, t);
    const amb = this._ambient;
    if (!pos) {
      light.position.set(cx + 20, cy + 30, cz + 16);
      light.intensity = 1.3;
      light.color.setHex(0xffffff);
      if (amb) {
        amb.color.setHex(0xffffff);
        amb.intensity = 1.0;
      }
      this.requestRender();
      return;
    }
    if (pos.elevation > 0) {
      // Licht aus Richtung der Sonne, ohne festgelegten Norden von schräg vorn.
      // Tief stehende Sonne färbt das Licht warm.
      const warm = clamp(pos.elevation / 14, 0, 1);
      if (this.config.orientation.set) {
        const dir = compassToScene(pos.azimuth, pos.elevation, this.config.orientation.north);
        light.position.set(cx + dir.x * R, cy + dir.y * R, cz + dir.z * R);
      } else {
        light.position.set(cx + 20, cy + 30, cz + 16);
      }
      light.intensity = 0.5 + 1.1 * Math.sin(pos.elevation * Math.PI / 180);
      light.color.setHex(mixColor(0xff9a52, 0xffffff, warm));
      if (amb) {
        amb.color.setHex(mixColor(0xffd9bd, 0xffffff, warm));
        amb.intensity = 1.0;
      }
    } else {
      // Nachts kühles, schwaches Licht vom Mond oder von oben, die Farben bleiben lesbar
      if (moon && moon.elevation > 0 && this.moonMesh.visible) {
        light.position.copy(this.moonMesh.position);
        light.intensity = 0.25 + 0.2 * moon.fraction;
      } else {
        light.position.set(cx, cy + 30, cz);
        light.intensity = 0.35;
      }
      light.color.setHex(0xb8c4ff);
      if (amb) {
        amb.color.setHex(0xd5dcff);
        amb.intensity = 0.85;
      }
    }
    this.requestRender();
  }

  applyOpacity() {
    const classic = this.styleNow() === 'classic';
    this.roomMeshes.forEach((m) => {
      const sel = !!(this.selected && m.userData.fi === this.selected.fi && m.userData.ri === this.selected.ri);
      const g = m.userData.glow;
      if (classic) {
        const base = m.userData.open ? this.opacity * 0.4 : this.opacity;
        m.material.opacity = sel ? Math.min(1, base + 0.45) : base;
        if (g) {
          g.visible = true;
          g.material.opacity = (sel || m.userData.isOpen) ? 1 : (m.userData.open ? 0.8 : 0.4);
        }
      } else if (g) {
        // Nur Auswahl und offene Fenster zeigen den Umriss des Raumes
        g.visible = sel || !!m.userData.isOpen;
        g.material.opacity = 1;
        if (sel && !m.userData.isOpen) g.material.color.setHex(0xffffff);
      }
    });
    if (this.roofMesh) this.roofMesh.material.opacity = this.roofOpacity();
    this.slabMeshes.forEach((s) => { s.material.opacity = Math.min(1, this.opacity + 0.35); });
    this.requestRender();
  }

  /* ---------- 3D: Kamera ---------- */

  // Ausdehnung von Hauptbaukörper, Dach und allen Räumen samt Anbauten
  computeBounds(gap) {
    const cfg = this.config;
    const W = cfg.house.width, D = cfg.house.depth, oh = cfg.roof.overhang;
    const g = gap || 0;
    let total = cfg.floors.length * g;
    cfg.floors.forEach((f) => { total += f.height; });
    const b = {
      minX: -W / 2 - oh, maxX: W / 2 + oh,
      minY: 0, maxY: total + (cfg.roof.type === 'flat' ? 0.3 : cfg.roof.height),
      minZ: -D / 2 - oh, maxZ: D / 2 + oh
    };
    let base = 0;
    cfg.floors.forEach((f) => {
      f.rooms.forEach((rm) => {
        const x0 = rm.x - W / 2, z0 = rm.z - D / 2;
        b.minX = Math.min(b.minX, x0);
        b.maxX = Math.max(b.maxX, x0 + rm.w);
        b.minZ = Math.min(b.minZ, z0);
        b.maxZ = Math.max(b.maxZ, z0 + rm.d);
        b.maxY = Math.max(b.maxY, base + f.height);
      });
      base += f.height + g;
    });
    return b;
  }

  fitBounds() {
    const b = Object.assign({}, this._houseBounds || this.computeBounds());
    const cp = this.compassGroup;
    if (cp && cp.visible) {
      b.minX = Math.min(b.minX, cp.position.x - cp.userData.r);
      b.maxZ = Math.max(b.maxZ, cp.position.z + cp.userData.r);
    }
    const p = this.outdoorMesh;
    if (p && p.visible) {
      b.maxZ = Math.max(b.maxZ, p.position.z + p.userData.h / 2);
      b.minX = Math.min(b.minX, p.position.x - p.userData.w / 2);
      b.maxX = Math.max(b.maxX, p.position.x + p.userData.w / 2);
    }
    if (this.energyGroup && this.energyGroup.visible) {
      const grow = (x, z, r, top) => {
        b.minX = Math.min(b.minX, x - r);
        b.maxX = Math.max(b.maxX, x + r);
        b.minZ = Math.min(b.minZ, z - r);
        b.maxZ = Math.max(b.maxZ, z + r);
        b.maxY = Math.max(b.maxY, top);
      };
      ['hp', 'wb'].forEach((k) => {
        const o = this._energyObjs[k];
        if (!o) return;
        const q = o.device.position;
        grow(q.x, q.z, o.device.userData.r, o.tag.position.y);
      });
      const pv = this._energyObjs.pv;
      if (pv && this.roofGroup && this.roofGroup.visible) {
        const q = pv.tag.getWorldPosition(new this.THREE.Vector3());
        grow(q.x, q.z, 0, q.y);
      }
    }
    return b;
  }

  // Achsen der Kamera aus den Kugelkoordinaten
  cameraBasis(theta, phi) {
    const st = Math.sin(theta), ct = Math.cos(theta), sp = Math.sin(phi), cp = Math.cos(phi);
    return {
      back:  { x: sp * st, y: cp, z: sp * ct },
      right: { x: ct, y: 0, z: -st },
      up:    { x: -st * cp, y: sp, z: -ct * cp }
    };
  }

  // Richtet die Kamera so aus, dass das ganze Haus mittig ins Bild passt.
  // Berechnet wird die tatsächliche Projektion der Eckpunkte, nicht nur eine
  // grobe Kugel, damit das Haus weder angeschnitten noch zu klein ist.
  fitView(resetAngles) {
    if (!this._camera || !this._orbit) return;
    const o = this._orbit;
    if (resetAngles) {
      o.theta = DEFAULT_THETA;
      o.phi = DEFAULT_PHI;
    }
    o.phi = clamp(o.phi, 0.12, Math.PI / 2.02);
    const b = this.fitBounds();
    const corners = [];
    [b.minX, b.maxX].forEach((x) => [b.minY, b.maxY].forEach((y) => [b.minZ, b.maxZ].forEach((z) => corners.push({ x: x, y: y, z: z }))));

    const vfov = this._camera.fov * Math.PI / 180;
    const ty = Math.tan(vfov / 2);
    const tx = ty * (this._camera.aspect || 1);
    const M = 0.84;     // Anteil der Bildfläche, den das Haus höchstens einnimmt
    const B = this.cameraBasis(o.theta, o.phi);
    const dot = (a, c) => a.x * c.x + a.y * c.y + a.z * c.z;
    const target = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, z: (b.minZ + b.maxZ) / 2 };

    const radiusFor = (t) => {
      let r = 0;
      corners.forEach((c) => {
        const d = { x: c.x - t.x, y: c.y - t.y, z: c.z - t.z };
        const zb = dot(d, B.back);
        r = Math.max(r, zb + Math.abs(dot(d, B.right)) / (M * tx), zb + Math.abs(dot(d, B.up)) / (M * ty), zb + 1);
      });
      return r;
    };

    let r = radiusFor(target);
    for (let k = 0; k < 4; k++) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      corners.forEach((c) => {
        const d = { x: c.x - target.x, y: c.y - target.y, z: c.z - target.z };
        const depth = r - dot(d, B.back);
        const nx = dot(d, B.right) / (depth * tx);
        const ny = dot(d, B.up) / (depth * ty);
        minX = Math.min(minX, nx); maxX = Math.max(maxX, nx);
        minY = Math.min(minY, ny); maxY = Math.max(maxY, ny);
      });
      const ox = (minX + maxX) / 2, oy = (minY + maxY) / 2;
      if (Math.abs(ox) < 0.002 && Math.abs(oy) < 0.002) break;
      // Verschiebung des Zielpunkts in der Bildebene
      const sx = ox * r * tx, sy = oy * r * ty;
      target.x += B.right.x * sx + B.up.x * sy;
      target.y += B.right.y * sx + B.up.y * sy;
      target.z += B.right.z * sx + B.up.z * sy;
      r = radiusFor(target);
    }

    o.target = target;
    o.radius = r;
    this._fitRadius = r;
    this._applyCamera();
  }

  viewKey() {
    if (!this._viewKey) this._viewKey = stableStringify({ t: this.config.title, b: this._boundsKey || '' });
    return this._viewKey;
  }

  applyStoredOrFit() {
    const saved = VIEW_STORE.get(this.viewKey());
    if (saved) {
      this._orbit = { theta: saved.theta, phi: saved.phi, radius: saved.radius, target: Object.assign({}, saved.target) };
      this._fitRadius = saved.fitRadius || saved.radius;
      this._autoFit = !!saved.autoFit;
      this._applyCamera();
    } else {
      this._autoFit = true;
      this.fitView(false);
    }
  }

  _applyCamera() {
    const o = this._orbit;
    const cam = this._camera;
    if (!o || !cam) return;
    o.phi = clamp(o.phi, 0.12, Math.PI / 2.02);
    const fr = this._fitRadius || o.radius || 30;
    o.radius = clamp(o.radius, fr * 0.15, fr * 6);
    const B = this.cameraBasis(o.theta, o.phi);
    cam.position.set(o.target.x + o.radius * B.back.x, o.target.y + o.radius * B.back.y, o.target.z + o.radius * B.back.z);
    cam.lookAt(o.target.x, o.target.y, o.target.z);
    if (this._sky) this._sky.position.copy(cam.position);
    if (this._stars) this._stars.position.copy(cam.position);
    const far = Math.max(1000, o.radius * 20);
    if (cam.far !== far) {
      cam.far = far;
      cam.updateProjectionMatrix();
    }
    VIEW_STORE.set(this.viewKey(), {
      theta: o.theta, phi: o.phi, radius: o.radius, target: Object.assign({}, o.target),
      fitRadius: this._fitRadius, autoFit: this._autoFit
    });
    if (VIEW_STORE.size > 50) VIEW_STORE.delete(VIEW_STORE.keys().next().value);
    this.requestRender();
  }

  rotateBy(dx, dy) {
    this._orbit.theta -= dx * 0.006;
    this._orbit.phi -= dy * 0.006;
    this._applyCamera();
  }

  rotateStep(a) {
    if (!this._orbit) return;
    this._orbit.theta += a;
    this._applyCamera();
  }

  // Verschiebt das Haus in der Bildebene um dx, dy Bildpunkte
  panBy(dx, dy) {
    const o = this._orbit;
    if (!o || !this._camera) return;
    this._autoFit = false;
    const h = this._viewH || 400;
    const k = 2 * o.radius * Math.tan(this._camera.fov * Math.PI / 360) / h;
    const B = this.cameraBasis(o.theta, o.phi);
    o.target.x += (-dx * B.right.x + dy * B.up.x) * k;
    o.target.y += (-dx * B.right.y + dy * B.up.y) * k;
    o.target.z += (-dx * B.right.z + dy * B.up.z) * k;
    // Nicht beliebig weit, damit das Haus nicht verloren geht
    const b = this.fitBounds();
    const ext = Math.max(b.maxX - b.minX, b.maxZ - b.minZ, b.maxY - b.minY);
    o.target.x = clamp(o.target.x, b.minX - ext, b.maxX + ext);
    o.target.y = clamp(o.target.y, b.minY - ext, b.maxY + ext);
    o.target.z = clamp(o.target.z, b.minZ - ext, b.maxZ + ext);
    this._applyCamera();
  }

  zoomBy(factor) {
    if (!this._orbit) return;
    this._autoFit = false;
    this._orbit.radius *= factor;
    this._applyCamera();
  }

  recenter() {
    this._autoFit = true;
    this.fitView(true);
  }

  setPanMode(on) {
    this._panMode = !!on;
    const b = this.querySelector('#pan-mode');
    if (b) {
      b.classList.toggle('active', this._panMode);
      b.setAttribute('aria-pressed', String(this._panMode));
    }
    if (this._canvas) this._canvas.style.cursor = this._panMode ? 'move' : 'grab';
  }

  setAuto(on) {
    this._auto = !!on;
    this._lastT = 0;
    const b = this.querySelector('#auto-rot');
    if (b) {
      b.classList.toggle('active', this._auto);
      b.setAttribute('aria-pressed', String(this._auto));
    }
    this.requestRender();
  }

  /* ---------- 3D: Zeichnen nur bei Bedarf ---------- */

  requestRender() {
    if (this._raf || !this._ready3D || this._stopped) return;
    this._raf = requestAnimationFrame((t) => {
      this._raf = 0;
      this.renderFrame(t);
    });
  }

  renderFrame(t) {
    if (!this._ready3D || this._stopped) return;
    const now = typeof t === 'number' ? t : Date.now();
    if (this._auto && this._visible !== false && !this._pointers.size) {
      const dt = this._lastT ? Math.min(0.1, (now - this._lastT) / 1000) : 1 / 60;
      this._lastT = now;
      this._orbit.theta += 0.25 * dt;
      this._applyCamera();          // fordert das nächste Bild an
    } else {
      this._lastT = 0;
    }
    const flowing = this.animateFlows(now);
    const scanning = this.animateScan(now);
    if (flowing || scanning) this.scheduleFlowFrame();
    this._renderer.render(this._scene, this._camera);
  }

  observe() {
    const root = this.querySelector('.h3d-root');
    const stage = this.querySelector('#canvas-container');
    if (window.ResizeObserver && root && stage) {
      if (!this._ro) this._ro = new ResizeObserver(() => this.onResize());
      this._ro.observe(root);
      this._ro.observe(stage);
    }
    // Außerhalb des sichtbaren Bereichs wird die Dauerdrehung angehalten
    if (window.IntersectionObserver) {
      if (!this._io) {
        this._io = new IntersectionObserver((entries) => {
          this._visible = entries.some((e) => e.isIntersecting);
          if (this._visible) this.requestRender();
        });
      }
      this._io.observe(this);
    }
  }

  unobserve() {
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
  }

  onResize() {
    const root = this.querySelector('.h3d-root');
    if (root && root.clientWidth > 0) root.classList.toggle('h3d-narrow', root.clientWidth < 640);
    if (!this._ready3D) return;
    const stage = this.querySelector('#canvas-container');
    const w = stage ? stage.clientWidth : 0;
    const h = stage ? stage.clientHeight : 0;
    if (!w || !h || (w === this._viewW && h === this._viewH)) return;
    this._viewW = w;
    this._viewH = h;
    this._camera.aspect = w / h;
    this._camera.updateProjectionMatrix();
    this._renderer.setSize(w, h);
    this._scene.traverse((o) => { if (o.isSprite && o.userData && o.userData.aspect) this.scaleTag(o); });
    // Solange niemand verschoben oder gezoomt hat, bleibt das Haus mittig
    if (this._autoFit) this.fitView(false);
    this.requestRender();
  }

  /* ---------- 3D: Bedienung mit Maus und Finger ---------- */

  attachCanvas(el) {
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    el.addEventListener('pointermove', (e) => this.onPointerMove(e));
    el.addEventListener('pointerup', (e) => this.onPointerUp(e, false));
    el.addEventListener('pointercancel', (e) => this.onPointerUp(e, true));
    el.addEventListener('lostpointercapture', (e) => {
      if (this._pointers.has(e.pointerId)) this.onPointerUp(e, true);
    });
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && !this._pointers.size) this._wheelArmed = false;
    });
    el.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
  }

  onPointerDown(e) {
    if (!this._canvas) return;
    try { this._canvas.setPointerCapture(e.pointerId); } catch (err) { /* nicht unterstützt */ }
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this._wheelArmed = true;
    if (this._pointers.size === 1) {
      const pan = this._panMode || e.button === 1 || e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey;
      this._drag = { mode: pan ? 'pan' : 'rotate', moved: false, sx: e.clientX, sy: e.clientY, click: (e.button || 0) === 0 };
    } else if (this._pointers.size === 2) {
      const p = [...this._pointers.values()];
      this._drag = {
        mode: 'pinch', moved: true, click: false,
        dist: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
        mid: { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }
      };
    }
    this._canvas.style.cursor = (this._drag && this._drag.mode === 'pan') ? 'move' : 'grabbing';
  }

  onPointerMove(e) {
    const p = this._pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') this.updateHover(e);
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    const d = this._drag;
    if (!d) return;

    if (d.mode === 'pinch') {
      if (this._pointers.size < 2) return;
      const q = [...this._pointers.values()];
      const dist = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y);
      const mid = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 };
      if (dist > 0 && d.dist > 0) this.zoomBy(d.dist / dist);
      this.panBy(mid.x - d.mid.x, mid.y - d.mid.y);
      d.dist = dist;
      d.mid = mid;
      return;
    }

    if (!d.moved && Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) > 4) d.moved = true;
    if (!d.moved) return;
    if (d.mode === 'pan') this.panBy(dx, dy);
    else this.rotateBy(dx, dy);
  }

  onPointerUp(e, cancel) {
    const had = this._pointers.has(e.pointerId);
    this._pointers.delete(e.pointerId);
    try { if (this._canvas) this._canvas.releasePointerCapture(e.pointerId); } catch (err) { /* nicht gefangen */ }
    const d = this._drag;
    if (!this._pointers.size) {
      this._drag = null;
      if (this._canvas) this._canvas.style.cursor = this._panMode ? 'move' : 'grab';
      if (had && !cancel && d && d.click && !d.moved) {
        const hit = this.pick(e);
        if (hit) this.selectRoom(hit.userData.fi, hit.userData.ri);
      }
      this.requestRender();
    } else if (this._pointers.size === 1 && d && d.mode === 'pinch') {
      // Nach dem Zwei-Finger-Griff ohne Sprung mit einem Finger weiter
      const rest = [...this._pointers.values()][0];
      this._drag = { mode: this._panMode ? 'pan' : 'rotate', moved: true, sx: rest.x, sy: rest.y, click: false };
    }
  }

  // Das Mausrad zoomt erst, wenn ins Bild geklickt wurde. Sonst bliebe das
  // Scrollen der Seite an der Karte hängen. Strg und Mausrad zoomt immer.
  onWheel(e) {
    if (!this._wheelArmed && !e.ctrlKey && !e.metaKey) {
      const now = Date.now();
      if (now - (this._hintShownAt || 0) > 8000) {
        this._hintShownAt = now;
        this.showHint(T('Zum Zoomen erst ins Bild klicken oder Strg und Mausrad verwenden'));
      }
      return;
    }
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    this.zoomBy(Math.exp(clamp(dy, -200, 200) * 0.0015));
  }

  showHint(text) {
    const h = this.querySelector('#hint');
    if (!h) return;
    h.textContent = text;
    h.classList.add('show');
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => h.classList.remove('show'), 1800);
  }

  updateHover(e) {
    const now = Date.now();
    if (now - (this._hoverT || 0) < 60 || !this._canvas) return;
    this._hoverT = now;
    this._canvas.style.cursor = this.pick(e) ? 'pointer' : (this._panMode ? 'move' : 'grab');
  }

  pick(e) {
    if (!this._raycaster || !this._camera || !this._canvas) return null;
    const r = this._canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const ndc = new this.THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    // Ohne laufende Zeichenschleife müssen die Matrizen hier aktuell gehalten werden
    this._scene.updateMatrixWorld();
    this._camera.updateMatrixWorld();
    this._raycaster.setFromCamera(ndc, this._camera);
    const visible = this.roomMeshes.filter((m) => !this.hiddenFloors.has(m.userData.fi));
    const hits = this._raycaster.intersectObjects(visible, false);
    return hits.length ? hits[0].object : null;
  }
}

/* ========================== Editor ========================== */

// Eigene Eingabefelder statt ha-textfield. Interne Elemente von Home Assistant
// sind nur registriert, wenn zuvor ein eingebauter Editor sie geladen hat.
// Ist das nicht der Fall, bleibt das Feld eine leere Hülle ohne Funktion.
const INPUT_CSS =
  'width:100%;box-sizing:border-box;padding:10px;border-radius:6px;font-size:14px;' +
  'font-family:inherit;border:1px solid var(--divider-color,#c4c4c4);' +
  'background:var(--card-background-color,#fff);color:var(--primary-text-color,#212121);';

const LABEL_CSS =
  'display:block;font-size:12px;margin-bottom:4px;color:var(--secondary-text-color,#727272);';

const SECTION_CSS =
  'border:1px solid var(--divider-color);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px;';

const HINT_CSS = 'font-size:11px;color:var(--secondary-text-color);line-height:1.4;';

// Arbeitsbereich für Grundriss und Räume. Mit der Klasse full füllt er den
// Bildschirm, der Plan wird groß und die Raumdaten stehen rechts daneben.
const EDITOR_CSS = `
.h3e-ws { display: flex; flex-direction: column; gap: 10px; }
.h3e-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.h3e-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.h3e-b { padding: 7px 10px; border-radius: 6px; cursor: pointer; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); font: inherit; font-size: 13px; line-height: 1.2; }
.h3e-b:disabled { opacity: .4; cursor: default; }
.h3e-b.on { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color); font-weight: 600; }
.h3e-danger { color: var(--error-color, #c0392b); align-self: flex-start; }
.h3e-main { display: flex; flex-direction: column; gap: 14px; }
.h3e-plan { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.h3e-cwrap { position: relative; }
#plan-canvas { display: block; width: 100%; box-sizing: border-box; border: 1px solid var(--divider-color); border-radius: 6px; background: #15181f; touch-action: none; outline: none; cursor: crosshair; }
#plan-canvas:focus-visible { border-color: var(--primary-color); }
.h3e-side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.h3e-box { display: flex; flex-direction: column; gap: 10px; }
.h3e-head { font-size: 13px; font-weight: 600; }
.h3e-hint { font-size: 11px; color: var(--secondary-text-color); line-height: 1.4; }
.h3e-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.h3e-lab { font-size: 12px; color: var(--secondary-text-color); }
.h3e-sel { padding: 7px; border-radius: 6px; border: 1px solid var(--divider-color); background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit; font-size: 13px; }
.h3e-ws.full { position: fixed; inset: 0; z-index: 99; margin: 0; padding: 12px; box-sizing: border-box; overflow: hidden; background: var(--card-background-color, var(--primary-background-color, #1c1c1c)); color: var(--primary-text-color); }
.h3e-ws.full .h3e-main { flex: 1 1 auto; min-height: 0; flex-direction: row; }
.h3e-ws.full .h3e-plan { flex: 1 1 auto; min-height: 0; }
.h3e-ws.full .h3e-cwrap { flex: 1 1 auto; min-height: 0; }
.h3e-ws.full #plan-canvas { position: absolute; inset: 0; height: 100%; }
.h3e-ws.full .h3e-side { flex: 0 0 360px; max-width: 42%; overflow-y: auto; padding-right: 4px; }
@media (max-width: 700px) {
  .h3e-ws.full .h3e-main { flex-direction: column; }
  .h3e-ws.full .h3e-plan { flex: 1 1 55%; }
  .h3e-ws.full .h3e-side { flex: 1 1 45%; max-width: none; }
}
`;

function fieldHtml(id, label, type, extra) {
  return '<label style="' + LABEL_CSS + '" for="' + id + '">' + label + '</label>' +
         '<input id="' + id + '" type="' + (type || 'text') + '" ' + (extra || '') +
         ' style="' + INPUT_CSS + '">';
}

function makeField(label, type) {
  const wrap = document.createElement('div');
  const lab = document.createElement('label');
  lab.style.cssText = LABEL_CSS;
  lab.textContent = label;
  const input = document.createElement('input');
  input.type = type || 'text';
  input.style.cssText = INPUT_CSS;
  wrap.appendChild(lab);
  wrap.appendChild(input);
  wrap.input = input;
  return wrap;
}

// Gewählte Knöpfe in der Hauptfarbe von Home Assistant
function paintToggle(b, active) {
  b.style.border = '1px solid var(--divider-color)';
  b.style.background = active ? 'var(--primary-color)' : 'transparent';
  b.style.color = active ? 'var(--text-primary-color)' : 'var(--primary-text-color)';
  b.style.fontWeight = active ? '600' : '400';
}

// Für den Editor: nur north_arrow. Die ältere Angabe north wird umgerechnet,
// ihr früherer Standardwert 0 gilt als nicht festgelegt.
function editorOrientation(o) {
  const n = normalizeOrientation(o);
  return n.set ? { north_arrow: Math.round(n.arrow * 10) / 10 } : {};
}

function typeFieldValue(type) {
  const t = findRoomType(type);
  return t ? T(t.label) : String(type || '');
}

class House3DCardEditor extends HTMLElement {

  setConfig(config) {
    const base = DEFAULT_CONFIG();
    const c = JSON.parse(JSON.stringify(config || {}));
    const en = (c.energy && typeof c.energy === 'object') ? c.energy : {};
    const str = (v) => (typeof v === 'string' ? v : '');
    // Alles Unbekannte unverändert übernehmen. Home Assistant legt hier eigene
    // Angaben ab, etwa grid_options für die Kartengröße oder visibility.
    const next = {
      ...c,
      type: 'custom:house-3d-card',
      title: c.title || '',
      opacity: typeof c.opacity === 'number' ? c.opacity : 40,
      display: MODES.some((m) => m.value === c.display) ? c.display : 'temp',
      style: STYLES.some((x) => x.value === c.style) ? c.style : 'dollhouse',
      house: {
        width: (c.house && c.house.width) || base.house.width,
        depth: (c.house && c.house.depth) || base.house.depth
      },
      roof: {
        type: (c.roof && c.roof.type) || 'gable',
        height: (c.roof && c.roof.height !== undefined) ? c.roof.height : 3,
        overhang: (c.roof && c.roof.overhang !== undefined) ? c.roof.overhang : 0.4,
        axis: (c.roof && c.roof.axis) === 'z' ? 'z' : 'x'
      },
      outdoor: {
        temp_entity: (c.outdoor && typeof c.outdoor.temp_entity === 'string') ? c.outdoor.temp_entity : ''
      },
      orientation: editorOrientation(c.orientation),
      energy: {
        pv_entity: str(en.pv_entity),
        pv_peak: en.pv_peak !== undefined ? en.pv_peak : 10,
        pv_faces: cleanList(en.pv_faces).filter((x) => SIDES.some((y) => y.value === x)),
        heatpump_entity: str(en.heatpump_entity),
        heatpump_side: SIDES.some((x) => x.value === en.heatpump_side) ? en.heatpump_side : 'right',
        wallbox_entity: str(en.wallbox_entity),
        wallbox_side: (en.wallbox_side === 'auto' || SIDES.some((x) => x.value === en.wallbox_side)) ? en.wallbox_side : 'auto'
      },
      fluctuation: {
        hours: (c.fluctuation && c.fluctuation.hours !== undefined) ? c.fluctuation.hours : 24
      },
      history: {
        hours: (c.history && c.history.hours !== undefined) ? c.history.hours : 0
      },
      floors: (Array.isArray(c.floors) && c.floors.length) ? c.floors : base.floors
    };
    next.floors.forEach((f) => {
      if (!Array.isArray(f.rooms)) f.rooms = [];
      f.rooms.forEach((r) => {
        if (!r.type) r.type = 'room';
        if (r.contacts !== undefined && !Array.isArray(r.contacts)) r.contacts = cleanList(r.contacts);
      });
    });

    // Spielt Home Assistant nur unsere eigene Änderung zurück, ändert sich
    // inhaltlich nichts. Dann bleibt die Oberfläche unangetastet, sonst
    // springt die Etage zurück und Textfelder verlieren den Fokus.
    if (this._config && stableStringify(next) === stableStringify(this._config)) return;

    this._config = next;
    if (this._magnet === undefined) this._magnet = true;
    // Von außen geändert, etwa im Code-Editor: der Verlauf passt nicht mehr
    this._histReset();

    const maxFloor = this._config.floors.length - 1;
    if (typeof this._activeFloor !== 'number' || this._activeFloor > maxFloor) this._activeFloor = 0;
    const rooms = this._config.floors[this._activeFloor].rooms;
    if (this._selRoom === undefined) this._selRoom = null;
    if (this._selRoom !== null && !rooms[this._selRoom]) this._selRoom = null;

    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    uiHass = hass;
    // Home Assistant setzt hass bei jeder Zustandsänderung neu, oft mehrmals
    // pro Sekunde. Würde hier neu gerendert, klappte jedes geöffnete Auswahlfeld
    // sofort wieder zu und Textfelder verlören den Fokus.
    if (first) {
      this._render();
      return;
    }
    this.querySelectorAll('ha-selector').forEach((p) => { p.hass = hass; });
  }

  connectedCallback() {
    const cv = this.querySelector('#plan-canvas');
    if (this._cvRo && cv) this._cvRo.observe(cv);
    if (!this._onFs) this._onFs = () => this._fsChanged();
    document.addEventListener('fullscreenchange', this._onFs);
    document.addEventListener('webkitfullscreenchange', this._onFs);
  }

  disconnectedCallback() {
    if (this._cvRo) this._cvRo.disconnect();
    if (this._onFs) {
      document.removeEventListener('fullscreenchange', this._onFs);
      document.removeEventListener('webkitfullscreenchange', this._onFs);
    }
    if (this._full) this._setFull(false);
    this._flushFire();
  }

  _fire() {
    // Eine eigenständige Kopie senden. Würde this._config selbst übergeben,
    // hielte Home Assistant dieselbe Referenz, die der Editor danach weiter
    // verändert. Beim nächsten Senden fände es keinen Unterschied und
    // verwürfe die Änderung.
    try {
      const out = JSON.parse(JSON.stringify(this._config));
      // Norden nicht festgelegt: gar keine Angabe statt eines leeren Eintrags
      if (out.orientation && !Object.keys(out.orientation).length) delete out.orientation;
      this.dispatchEvent(new CustomEvent('config-changed', {
        detail: { config: out },
        bubbles: true,
        composed: true
      }));
    } catch (e) {
      console.error('house-3d-card: Konfiguration konnte nicht übergeben werden:', e);
    }
  }

  _fmt() {
    return fmtFor(this._hass);
  }

  _render() {
    if (!this._config || !this._hass) return;
    if (this._rendered) {
      this._refresh();
      return;
    }
    this._rendered = true;

    const btn = 'padding:8px;border-radius:6px;cursor:pointer;';
    this.innerHTML = `
      <style>${EDITOR_CSS}</style>
      <div style="display:flex;flex-direction:column;gap:18px;padding:8px 0;">

        <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--secondary-text-color);">
          <span style="background:#2f6bff;color:#fff;border-radius:4px;padding:2px 7px;font-weight:600;">3D Energy House by Lutarym ${VERSION}</span>
          <span>${T('Steht hier eine ältere Nummer, lädt der Browser noch die alte Datei.')}</span>
        </div>

        <div>${fieldHtml('f-title', T('Titel (optional)'), 'text')}</div>

        <div style="display:flex;gap:12px;">
          <div style="flex:1;">${fieldHtml('f-width', T('Hausbreite in m'), 'number', 'step="0.1" min="3" max="40"')}</div>
          <div style="flex:1;">${fieldHtml('f-depth', T('Haustiefe in m'), 'number', 'step="0.1" min="3" max="40"')}</div>
        </div>

        <div>
          <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Darstellung beim Öffnen')}</div>
          <div id="style-buttons-ed" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px;"></div>
          <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Anzeige beim Öffnen')}</div>
          <div id="display-buttons" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="button" class="disp-btn" data-mode="temp" style="${btn}">${T('Temperatur')}</button>
            <button type="button" class="disp-btn" data-mode="hum" style="${btn}">${T('Feuchte')}</button>
            <button type="button" class="disp-btn" data-mode="both" style="${btn}">${T('Beides')}</button>
            <button type="button" class="disp-btn" data-mode="fluct" style="${btn}">${T('Schwankung')}</button>
          </div>
        </div>

        <div style="${SECTION_CSS}">
          <div style="font-weight:600;">${T('Außentemperatur')}</div>
          <div id="outdoor-field"></div>
          <div style="${HINT_CSS}">${T('Sensor oder Wetter-Entität. Erscheint rechts im Infofeld und als Tafel vor dem Haus.')}</div>
        </div>

        <div style="${SECTION_CSS}">
          <div style="font-weight:600;">${T('Energiefluss')}</div>
          <div id="pv-field"></div>
          <div>${fieldHtml('f-pv-peak', T('Spitzenleistung der PV-Anlage in kWp'), 'number', 'step="0.1" min="0.1" max="10000"')}</div>
          <div style="${HINT_CSS}margin-top:-6px;">${T('Bestimmt, wie hell die Module leuchten.')}</div>
          <div>
            <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Dachflächen mit PV-Modulen')}</div>
            <div id="pv-faces" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;"></div>
            <div id="pv-faces-hint" style="${HINT_CSS}margin-top:6px;"></div>
          </div>
          <div id="hp-field"></div>
          <div>
            <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Wärmepumpe steht im Grundriss')}</div>
            <div id="hp-sides" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;"></div>
          </div>
          <div id="wb-field"></div>
          <div>
            <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Wallbox steht im Grundriss')}</div>
            <div id="wb-sides" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;"></div>
          </div>
          <div style="${HINT_CSS}">
            ${T('Leistungssensoren in W oder kW. Oben, rechts, unten und links beziehen sich auf den Grundriss unten.\n            Auto stellt die Wallbox in den Carport oder die Garage, ohne beides rechts neben das Haus.')}
          </div>
        </div>

        <div style="${SECTION_CSS}">
          <div style="font-weight:600;">${T('Schwankung und Rückblick')}</div>
          <div>${fieldHtml('f-fluct', T('Schwankung: Zeitraum in Stunden, 0 schaltet aus'), 'number', 'step="1" min="0" max="8760"')}</div>
          <div style="${HINT_CSS}">${T('Zeigt je Raum die Spanne zwischen niedrigster und höchster Temperatur im Zeitraum.')}</div>
          <div>${fieldHtml('f-hist', T('Rückblick: Zeitraum in Stunden, 0 schaltet aus'), 'number', 'step="1" min="0" max="26280"')}</div>
          <div style="${HINT_CSS}">
            ${T('Blendet in der Karte einen Schieberegler mit Abspielen-Knopf ein.\n            Grundlage für beides sind die Stundenwerte der Langzeitstatistik.\n            24 entspricht einem Tag, 168 einer Woche, 8760 einem Jahr.')}
          </div>
        </div>

        <div style="${SECTION_CSS}">
          <div style="font-weight:600;">${T('Dach')}</div>
          <div>
            <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Dachform')}</div>
            <div id="roof-types" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
          </div>
          <div style="display:flex;gap:12px;">
            <div style="flex:1;">${fieldHtml('f-roof-h', T('Dachhöhe in m'), 'number', 'step="0.1" min="0.2" max="10"')}</div>
            <div style="flex:1;">${fieldHtml('f-roof-oh', T('Überstand in m'), 'number', 'step="0.1" min="0" max="2"')}</div>
          </div>
          <div id="ridge-row">
            <div style="font-size:12px;color:var(--secondary-text-color);margin-bottom:6px;">${T('Firstrichtung')}</div>
            <div style="display:flex;gap:6px;">
              <button class="axis-btn" type="button" data-axis="x" style="flex:1;${btn}">${T('längs (X)')}</button>
              <button class="axis-btn" type="button" data-axis="z" style="flex:1;${btn}">${T('quer (Z)')}</button>
            </div>
          </div>
        </div>

        <div style="${SECTION_CSS}">
          <div style="font-weight:600;">${T('Grundriss, Räume und Norden')}</div>
          <div id="ws" class="h3e-ws">
            <div class="h3e-bar">
              <div id="floor-tabs" class="h3e-tabs"></div>
              <button id="floor-add" type="button" class="h3e-b">${T('+ Etage')}</button>
              <button id="full-btn" type="button" class="h3e-b" style="margin-left:auto;">${T('Vollbild')}</button>
            </div>
            <div class="h3e-bar">
              <button id="room-add" type="button" class="h3e-b">${T('+ Raum')}</button>
              <button id="annex-add" type="button" class="h3e-b">${T('+ Anbau')}</button>
              <button id="undo-btn" type="button" class="h3e-b" title="${T('Rückgängig, Strg+Z')}">${T('&#8630; Rückgängig')}</button>
              <button id="redo-btn" type="button" class="h3e-b" title="${T('Wiederholen, Strg+Y')}">${T('&#8631; Wiederholen')}</button>
              <button id="magnet-btn" type="button" class="h3e-b" title="${T('Kanten rasten an Nachbarräumen und am Hausrand ein')}">${T('Magnet')}</button>
            </div>
            <div class="h3e-main">
              <div class="h3e-plan">
                <div class="h3e-cwrap"><canvas id="plan-canvas" tabindex="0" aria-label="${T('Grundriss')}"></canvas></div>
                <div class="h3e-hint">
                  ${T('Raum ziehen verschiebt ihn, die Anfasser an Kanten und Ecken ändern die Größe, in freier Fläche aufziehen legt einen neuen Raum an.\n                  Pfeiltasten verschieben um 10 cm, mit Umschalt um 1 m. Entf löscht, Strg+Z macht rückgängig, Strg+Y wiederholt.')}
                </div>
              </div>
              <div class="h3e-side">
                <div class="h3e-box">
                  <div class="h3e-head">${T('Norden')}</div>
                  <div>${fieldHtml('f-north', T('Nordpfeil in Grad, im Uhrzeigersinn ab oben'), 'number', 'step="1" min="0" max="359" placeholder="' + T('nicht festgelegt') + '"')}</div>
                  <div class="h3e-hint">${T('Den Pfeil oben rechts im Plan in Richtung Norden ziehen. Ohne Angabe gibt es keinen Nordpfeil und keinen Mond, das Licht fällt dann von schräg vorn.')}</div>
                </div>
                <div class="h3e-box">
                  <div class="h3e-head">${T('Etage')}</div>
                  <div style="display:flex;gap:10px;">
                    <div style="flex:2;">${fieldHtml('f-floor-name', T('Bezeichnung'), 'text')}</div>
                    <div style="flex:1;">${fieldHtml('f-floor-h', T('Höhe in m'), 'number', 'step="0.1" min="1.5" max="6"')}</div>
                  </div>
                  <div>${fieldHtml('f-plan', T('Grundriss-Bild, z.B. /local/grundriss_eg.png'), 'text')}</div>
                  <div class="h3e-hint">${T('Bild nach /config/www/ legen und hier als /local/dateiname.png eintragen.')}</div>
                  <div id="copy-row" class="h3e-row">
                    <label for="copy-src" class="h3e-lab">${T('Räume übernehmen von')}</label>
                    <select id="copy-src" class="h3e-sel"></select>
                    <button id="copy-btn" type="button" class="h3e-b">${T('Übernehmen')}</button>
                  </div>
                  <div id="copy-ask" class="h3e-row" style="display:none;">
                    <span class="h3e-lab">${T('Diese Etage hat schon Räume.')}</span>
                    <button id="copy-replace" type="button" class="h3e-b">${T('Ersetzen')}</button>
                    <button id="copy-append" type="button" class="h3e-b">${T('Ergänzen')}</button>
                    <button id="copy-cancel" type="button" class="h3e-b">${T('Abbrechen')}</button>
                  </div>
                  <div id="copy-hint" class="h3e-hint">${T('Übernimmt Lage, Größe und Typ der Räume, ohne Namen, Farbe und Sensoren.')}</div>
                  <button id="floor-del" type="button" class="h3e-b h3e-danger">${T('Etage entfernen')}</button>
                </div>
                <div class="h3e-box">
                  <div class="h3e-head">${T('Räume dieser Etage')}</div>
                  <div id="room-list" style="display:flex;flex-direction:column;gap:4px;"></div>
                </div>
                <div id="room-editor" class="h3e-box"></div>
              </div>
            </div>
          </div>
        </div>

      </div>
    `;

    this.querySelector('#f-title').addEventListener('input', (e) => {
      const v = e.target.value.trim();
      if (v) this._config.title = v; else delete this._config.title;
      this._fire();
    });

    // Während des Tippens nur grob absichern, erst beim Verlassen des Feldes
    // auf den erlaubten Bereich begrenzen. Sonst wird aus der ersten Ziffer
    // von "15" sofort das Minimum und die Vorschau springt bei jedem Zeichen.
    const numField = (id, min, max, fallback, set) => {
      const el = this.querySelector(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        if (isNaN(v)) return;
        set(Math.min(max, Math.max(0.1, v)));
        this._drawPlan();
        this._fire();
      });
      el.addEventListener('change', (e) => {
        const v = clampNum(e.target.value, min, max, fallback);
        set(v);
        e.target.value = v;
        this._drawPlan();
        this._fire();
      });
    };

    numField('#f-width',   3,   40,    12,  (v) => { this._config.house.width = v; });
    numField('#f-depth',   3,   40,    10,  (v) => { this._config.house.depth = v; });
    numField('#f-roof-h',  0.2, 10,    3,   (v) => { this._config.roof.height = v; });
    numField('#f-roof-oh', 0,   2,     0.4, (v) => { this._config.roof.overhang = v; });
    numField('#f-hist',    0,   26280, 0,   (v) => { this._config.history.hours = Math.round(v); });
    numField('#f-fluct',   0,   8760,  24,  (v) => { this._config.fluctuation.hours = Math.round(v); });
    this._outdoorEl = this._sensorField(
      this.querySelector('#outdoor-field'), T('Außentemperatur-Sensor (optional)'), 'out',
      () => this._config.outdoor.temp_entity,
      (v) => { this._config.outdoor.temp_entity = v; },
      'f-outdoor'
    );

    this._energyEls = {
      pv_entity: this._sensorField(this.querySelector('#pv-field'), T('PV-Leistung (optional)'), 'power',
        () => this._config.energy.pv_entity, (v) => { this._config.energy.pv_entity = v; }, 'f-pv', 'sensor.pv_leistung'),
      heatpump_entity: this._sensorField(this.querySelector('#hp-field'), T('Leistung der Wärmepumpe (optional)'), 'power',
        () => this._config.energy.heatpump_entity, (v) => { this._config.energy.heatpump_entity = v; }, 'f-hp', 'sensor.waermepumpe_leistung'),
      wallbox_entity: this._sensorField(this.querySelector('#wb-field'), T('Leistung der Wallbox (optional)'), 'power',
        () => this._config.energy.wallbox_entity, (v) => { this._config.energy.wallbox_entity = v; }, 'f-wb', 'sensor.wallbox_leistung')
    };
    numField('#f-pv-peak', 0.1, 10000, 10, (v) => { this._config.energy.pv_peak = v; });

    const sideButtons = (boxId, cls, withAuto, set) => {
      const box = this.querySelector(boxId);
      (withAuto ? [{ value: 'auto', label: T('Auto') }] : []).concat(SIDES).forEach((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.dataset.side = o.value;
        b.textContent = o.label;
        b.style.cssText = btn;
        b.addEventListener('click', () => {
          set(o.value);
          this._refresh();
          this._fire();
        });
        box.appendChild(b);
      });
    };
    sideButtons('#hp-sides', 'hp-side-btn', false, (v) => { this._config.energy.heatpump_side = v; });
    sideButtons('#wb-sides', 'wb-side-btn', true, (v) => { this._config.energy.wallbox_side = v; });

    const roofBox = this.querySelector('#roof-types');
    ROOF_TYPES.forEach((rt) => {
      const b = document.createElement('button');
      b.className = 'roof-btn';
      b.dataset.type = rt.value;
      b.textContent = rt.label;
      b.type = 'button';
      b.style.cssText = 'flex:1;min-width:90px;' + btn;
      b.addEventListener('click', () => {
        this._config.roof.type = rt.value;
        this._refresh();
        this._fire();
      });
      roofBox.appendChild(b);
    });

    const styleBox = this.querySelector('#style-buttons-ed');
    STYLES.forEach((st) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'style-btn';
      b.dataset.style = st.value;
      b.textContent = st.label;
      b.style.cssText = btn;
      b.addEventListener('click', () => {
        this._config.style = st.value;
        this._refresh();
        this._fire();
      });
      styleBox.appendChild(b);
    });

    this.querySelectorAll('.disp-btn').forEach((b) => {
      b.addEventListener('click', () => {
        this._config.display = b.dataset.mode;
        this._refresh();
        this._fire();
      });
    });

    this.querySelectorAll('.axis-btn').forEach((b) => {
      b.addEventListener('click', () => {
        this._config.roof.axis = b.dataset.axis;
        this._refresh();
        this._fire();
      });
    });

    this._bindWorkspace();

    this._setupCanvas();
    this._refresh();
  }

  // Werkzeugleiste, Etagenfelder, Norden und Kopieren im Arbeitsbereich
  _bindWorkspace() {
    const q = (id) => this.querySelector(id);
    q('#ws').addEventListener('keydown', (e) => this._onKey(e));

    q('#floor-add').addEventListener('click', () => {
      if (this._config.floors.length >= 5) return;
      this._config.floors.push({ name: T('Etage {n}', { n: this._config.floors.length + 1 }), height: 2.5, floorplan: '', rooms: [] });
      this._activeFloor = this._config.floors.length - 1;
      this._selRoom = null;
      this._refresh();
      this._commit();
      this._fire();
    });

    q('#floor-del').addEventListener('click', () => {
      if (this._config.floors.length <= 1) return;
      this._config.floors.splice(this._activeFloor, 1);
      this._activeFloor = Math.max(0, this._activeFloor - 1);
      this._selRoom = null;
      this._refresh();
      this._commit();
      this._fire();
    });

    q('#f-floor-name').addEventListener('input', (e) => {
      this._config.floors[this._activeFloor].name = e.target.value;
      this._buildFloorTabs();
      this._buildCopyRow();
      this._fire();
    });
    q('#f-floor-name').addEventListener('change', () => this._commit());

    q('#f-floor-h').addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      if (isNaN(v)) return;
      this._config.floors[this._activeFloor].height = Math.min(6, Math.max(0.5, v));
      this._fire();
    });
    q('#f-floor-h').addEventListener('change', (e) => {
      const v = clampNum(e.target.value, 1.5, 6, 2.6);
      this._config.floors[this._activeFloor].height = v;
      e.target.value = v;
      this._commit();
      this._fire();
    });

    q('#f-plan').addEventListener('input', (e) => {
      this._config.floors[this._activeFloor].floorplan = e.target.value.trim();
      this._loadPlanImage();
      this._fire();
    });
    q('#f-plan').addEventListener('change', () => this._commit());

    q('#room-add').addEventListener('click', () => this._addRoom('room'));
    q('#annex-add').addEventListener('click', () => this._addRoom('annex'));
    q('#undo-btn').addEventListener('click', () => this._undoStep());
    q('#redo-btn').addEventListener('click', () => this._redoStep());
    q('#magnet-btn').addEventListener('click', () => {
      this._magnet = !this._magnet;
      this._paintToolBtns();
    });
    q('#full-btn').addEventListener('click', () => this._setFull(!this._full));

    q('#f-north').addEventListener('input', (e) => {
      const t = String(e.target.value).trim();
      if (t === '') {
        this._config.orientation = {};
      } else {
        const v = parseFloat(t);
        if (isNaN(v)) return;
        this._config.orientation = { north_arrow: ((Math.round(v) % 360) + 360) % 360 };
      }
      this._buildPvFaces();
      this._drawPlan();
      this._fireSoon();
    });
    q('#f-north').addEventListener('change', () => {
      this._syncNorthField(true);
      this._flushFire();
      this._commit();
    });

    q('#copy-btn').addEventListener('click', () => {
      if (this._config.floors[this._activeFloor].rooms.length) q('#copy-ask').style.display = '';
      else this._copyFloor('replace');
    });
    q('#copy-replace').addEventListener('click', () => this._copyFloor('replace'));
    q('#copy-append').addEventListener('click', () => this._copyFloor('append'));
    q('#copy-cancel').addEventListener('click', () => { q('#copy-ask').style.display = 'none'; });
  }

  // Knöpfe für die Dachflächen der aktuellen Dachform, beschriftet mit der
  // Himmelsrichtung aus der Ausrichtung des Hauses. Mehrere sind wählbar.
  _buildPvFaces() {
    const box = this.querySelector('#pv-faces');
    if (!box) return;
    const cfg = this._config;
    const en = cfg.energy;
    if (!Array.isArray(en.pv_faces)) en.pv_faces = cleanList(en.pv_faces);
    const ori = normalizeOrientation(cfg.orientation);
    box.innerHTML = '';
    pvSidesFor(cfg.roof).forEach((side) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pv-face-btn';
      b.dataset.side = side;
      const sideLabel = SIDES.find((x) => x.value === side).label;
      b.innerHTML = ori.set
        ? compassName(ori.north + SIDE_AZ[side]) + '<br><span style="font-size:11px;opacity:.75;">' + sideLabel.toLowerCase() + '</span>'
        : sideLabel;
      b.style.cssText = 'padding:6px 4px;border-radius:6px;cursor:pointer;line-height:1.3;font-family:inherit;';
      paintToggle(b, en.pv_faces.indexOf(side) >= 0);
      b.addEventListener('click', () => {
        const list = this._config.energy.pv_faces;
        const i = list.indexOf(side);
        if (i >= 0) list.splice(i, 1); else list.push(side);
        this._buildPvFaces();
        this._fire();
      });
      box.appendChild(b);
    });
    const hint = this.querySelector('#pv-faces-hint');
    if (!hint) return;
    if (cfg.roof.type === 'flat') {
      hint.textContent = T('Beim Flachdach werden die Module leicht zur gewählten Seite geneigt, bei mehreren Seiten nebeneinander. Ohne Auswahl liegen sie flach.');
    } else if (cfg.roof.type === 'mono') {
      hint.textContent = T('Das Pultdach hat nur eine Fläche.');
    } else {
      hint.textContent = T('Mehrere Flächen sind möglich, etwa Ost und West. Ohne Auswahl die Fläche, die am meisten nach Süden zeigt, ohne festgelegten Norden die untere. Die Himmelsrichtungen folgen aus dem Nordpfeil im Grundriss.');
    }
  }

  // Auswahlfeld für eine Entität. ha-selector nur verwenden, wenn es
  // registriert ist, sonst ein eigenes Feld mit Vorschlagsliste.
  _sensorField(container, label, kind, get, set, id, placeholder) {
    if (window.customElements && window.customElements.get('ha-selector')) {
      const picker = document.createElement('ha-selector');
      picker.hass = this._hass;
      picker.selector = { entity: { filter: { domain: SENSOR_DOMAINS[kind] } } };
      picker.label = label;
      picker.value = get() || '';
      picker.addEventListener('value-changed', (e) => {
        set(e.detail.value || '');
        this._commit();
        this._fire();
      });
      container.appendChild(picker);
      return picker;
    }
    const wrap = makeField(label, 'text');
    const inp = wrap.input;
    inp.id = id;
    inp.value = get() || '';
    inp.setAttribute('list', this._ensureDatalist(kind).id);
    inp.setAttribute('placeholder', placeholder || (kind === 'hum' ? 'sensor.bad_luftfeuchtigkeit' : 'sensor.wohnzimmer_temperatur'));
    inp.addEventListener('input', (e) => {
      set(e.target.value.trim());
      this._fire();
    });
    inp.addEventListener('change', () => this._commit());
    container.appendChild(wrap);
    return inp;
  }

  // Fenster- und Türkontakte eines Raumes, beliebig viele
  _contactsField(container, room) {
    if (!Array.isArray(room.contacts)) room.contacts = [];
    const wrap = document.createElement('div');
    const lab = document.createElement('label');
    lab.style.cssText = LABEL_CSS;
    lab.textContent = T('Fenster- und Türkontakte (optional)');
    wrap.appendChild(lab);

    if (window.customElements && window.customElements.get('ha-selector')) {
      const picker = document.createElement('ha-selector');
      picker.hass = this._hass;
      picker.selector = { entity: { multiple: true, filter: { domain: 'binary_sensor' } } };
      picker.value = room.contacts.slice();
      picker.addEventListener('value-changed', (e) => {
        const v = e.detail.value;
        room.contacts = Array.isArray(v) ? v.filter((x) => x) : (v ? [v] : []);
        this._buildRoomList();
        this._commit();
        this._fire();
      });
      wrap.appendChild(picker);
      container.appendChild(wrap);
      return;
    }

    const listId = this._ensureDatalist('contact').id;
    const list = document.createElement('div');
    list.id = 'room-contacts';
    list.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
    const btnCss = 'padding:8px 10px;border-radius:6px;cursor:pointer;border:1px solid var(--divider-color);background:transparent;color:var(--primary-text-color);font-family:inherit;';
    const render = () => {
      list.innerHTML = '';
      room.contacts.forEach((id, i) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:6px;';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'contact-field';
        inp.style.cssText = INPUT_CSS;
        inp.value = id;
        inp.setAttribute('list', listId);
        inp.setAttribute('placeholder', 'binary_sensor.fenster_bad');
        inp.addEventListener('input', (e) => {
          room.contacts[i] = e.target.value.trim();
          this._fire();
        });
        inp.addEventListener('change', () => this._commit());
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'contact-del';
        del.textContent = T('entfernen');
        del.style.cssText = btnCss + 'color:var(--error-color,#c0392b);flex-shrink:0;';
        del.addEventListener('click', () => {
          room.contacts.splice(i, 1);
          render();
          this._buildRoomList();
          this._commit();
          this._fire();
        });
        row.appendChild(inp);
        row.appendChild(del);
        list.appendChild(row);
      });
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'contact-add';
      add.textContent = T('+ Kontakt');
      add.style.cssText = btnCss + 'align-self:flex-start;';
      add.addEventListener('click', () => {
        room.contacts.push('');
        render();
        const fields = list.querySelectorAll('.contact-field');
        if (fields.length && typeof fields[fields.length - 1].focus === 'function') fields[fields.length - 1].focus();
      });
      list.appendChild(add);
    };
    render();
    wrap.appendChild(list);
    container.appendChild(wrap);
  }

  // Eine Vorschlagsliste je Messgröße, gefiltert nach Einheit und Geräteklasse.
  // Findet der Filter nichts, werden alle passenden Domänen angeboten.
  _ensureDatalist(kind) {
    const id = 'house3d-' + kind + '-entities';
    let dl = this.querySelector('#' + id);
    if (dl) return dl;
    dl = document.createElement('datalist');
    dl.id = id;
    const states = (this._hass && this._hass.states) || {};
    let ids = Object.keys(states).filter((eid) => matchesKind(kind, eid, states[eid]));
    if (!ids.length) ids = Object.keys(states).filter((eid) => SENSOR_DOMAINS[kind].indexOf(domainOf(eid)) >= 0);
    ids.sort().forEach((eid) => {
      const o = document.createElement('option');
      o.value = eid;
      const fn = states[eid] && states[eid].attributes && states[eid].attributes.friendly_name;
      if (fn) o.label = fn;
      dl.appendChild(o);
    });
    this.appendChild(dl);
    return dl;
  }

  _overlaps(rooms, x, z, w, d) {
    return rooms.some((r) => x < r.x + r.w && x + w > r.x && z < r.z + r.d && z + d > r.z);
  }

  // Sucht eine freie Stelle im angegebenen Bereich. Gibt null zurück, wenn alles belegt ist.
  _findFreeSpot(rooms, w, d, x0, x1, z0, z1) {
    const step = 0.5;
    for (let z = z0; z <= z1 - d + 0.001; z += step) {
      for (let x = x0; x <= x1 - w + 0.001; x += step) {
        if (!this._overlaps(rooms, x, z, w, d)) return { x: round1(x), z: round1(z) };
      }
    }
    return null;
  }

  _addRoom(type) {
    const f = this._config.floors[this._activeFloor];
    const b = this._bounds();
    const gap = 0.2;
    let w = 3, d = 3, spot = null;

    if (type === 'annex') {
      w = round1(Math.max(1, Math.min(3, b.mx - gap)));
      d = round1(Math.max(1, Math.min(3, b.D)));
      // Streifen rechts, unten, links, oben nacheinander absuchen
      const strips = [
        [b.W + gap, b.W + b.mx, 0, b.D],
        [0, b.W, b.D + gap, b.D + b.mz],
        [-b.mx, -gap, 0, b.D],
        [0, b.W, -b.mz, -gap]
      ];
      for (const st of strips) {
        spot = this._findFreeSpot(f.rooms, w, d, st[0], st[1], st[2], st[3]);
        if (spot) break;
      }
    } else {
      spot = this._findFreeSpot(f.rooms, w, d, 0, b.W, 0, b.D);
    }

    // Ist alles belegt, versetzt anlegen statt deckungsgleich stapeln
    if (!spot) {
      const minX = type === 'annex' ? b.W + gap : 0;
      let off = 0.5;
      let x = minX, z = 0;
      while (this._overlaps(f.rooms, x, z, w, d) && off < 30) {
        x = round1(minX + off);
        z = round1(off);
        off += 0.5;
      }
      spot = {
        x: round1(Math.max(-b.mx, Math.min(b.W + b.mx - w, x))),
        z: round1(Math.max(-b.mz, Math.min(b.D + b.mz - d, z)))
      };
    }

    f.rooms.push({ name: '', type: type, x: spot.x, z: spot.z, w: w, d: d, temp_entity: '', hum_entity: '', contacts: [] });
    this._selRoom = f.rooms.length - 1;
    this._afterRoomChange(true);
  }

  // Neuer Raum aus einem aufgezogenen Rechteck. Liegt er ganz außerhalb des
  // Hauptbaukörpers, wird er als Anbau angelegt.
  _addRoomAt(rect) {
    const f = this._config.floors[this._activeFloor];
    const W = this._config.house.width, D = this._config.house.depth;
    const inside = rect.x < W && rect.x + rect.w > 0 && rect.z < D && rect.z + rect.d > 0;
    f.rooms.push({
      name: '', type: inside ? 'room' : 'annex',
      x: round2(rect.x), z: round2(rect.z), w: round2(rect.w), d: round2(rect.d),
      temp_entity: '', hum_entity: '', contacts: []
    });
    this._selRoom = f.rooms.length - 1;
    this._afterRoomChange(true);
  }

  _deleteRoom(index) {
    const f = this._config.floors[this._activeFloor];
    if (!f.rooms[index]) return;
    f.rooms.splice(index, 1);
    if (this._selRoom === index) this._selRoom = null;
    else if (this._selRoom !== null && this._selRoom > index) this._selRoom--;
    this._afterRoomChange(true);
  }

  _duplicateRoom(index) {
    const f = this._config.floors[this._activeFloor];
    const room = f.rooms[index];
    if (!room) return;
    const copy = JSON.parse(JSON.stringify(room));
    copy.x = round2(Math.min(room.x + 1, 60 - room.w));
    copy.z = round2(Math.min(room.z + 1, 60 - room.d));
    f.rooms.push(copy);
    this._selRoom = f.rooms.length - 1;
    this._afterRoomChange(true);
  }

  // Liste, Felder und Plan nachziehen, Schritt merken und übergeben
  _afterRoomChange(rebuildEditor) {
    this._buildRoomList();
    this._buildRoomEditor(!!rebuildEditor);
    this._drawPlan();
    this._commit();
    this._fire();
  }

  _buildRoomList() {
    const box = this.querySelector('#room-list');
    if (!box) return;
    const f = this._config.floors[this._activeFloor];
    const fm = this._fmt();
    box.innerHTML = '';

    if (!f.rooms.length) {
      box.innerHTML = '<div class="h3e-hint">' + T('Noch keine Räume. Im Plan aufziehen oder mit „+ Raum“ anlegen.') + '</div>';
      return;
    }

    f.rooms.forEach((r, i) => {
      const row = document.createElement('div');
      const active = i === this._selRoom;
      row.className = 'room-row';
      row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;border:1px solid ' +
        (active ? 'var(--primary-color)' : 'var(--divider-color)') + ';background:' +
        (active ? 'rgba(127,127,127,0.12)' : 'transparent') + ';';

      const swatch = document.createElement('span');
      swatch.style.cssText = 'width:12px;height:12px;border-radius:3px;flex-shrink:0;background:' + toCss(roomColor(r)) + ';';
      row.appendChild(swatch);

      const label = document.createElement('button');
      label.type = 'button';
      label.style.cssText = 'flex:1;text-align:left;background:transparent;border:0;color:var(--primary-text-color);cursor:pointer;font-size:13px;padding:2px 0;font-family:inherit;';
      const nm = (r.name || '').trim();
      label.innerHTML = (nm !== ''
        ? '<span>' + esc(nm) + '</span>'
        : '<span style="opacity:.55;font-style:italic;">' + T('ohne Namen') + '</span>') +
        '<span style="opacity:.55;font-size:11px;"> &middot; ' + esc(roomTypeLabel(r.type)) + ' &middot; ' +
        fm.dim(r.w) + ' × ' + fm.dim(r.d) + ' m</span>';
      label.addEventListener('click', () => {
        this._selRoom = i;
        this._buildRoomList();
        this._buildRoomEditor(true);
        this._drawPlan();
      });
      row.appendChild(label);

      const del = document.createElement('button');
      del.type = 'button';
      del.title = T('Raum löschen');
      del.textContent = T('löschen');
      del.style.cssText = 'background:transparent;border:1px solid var(--divider-color);border-radius:5px;color:var(--error-color,#c0392b);cursor:pointer;font-size:11px;padding:4px 8px;flex-shrink:0;font-family:inherit;';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        this._deleteRoom(i);
      });
      row.appendChild(del);

      box.appendChild(row);
    });
  }

  _buildFloorTabs() {
    const tabs = this.querySelector('#floor-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    this._config.floors.forEach((f, i) => {
      const b = document.createElement('button');
      b.textContent = f.name || T('Etage {n}', { n: i + 1 });
      b.type = 'button';
      b.className = 'h3e-b floor-tab' + (i === this._activeFloor ? ' on' : '');
      b.addEventListener('click', () => {
        if (this._activeFloor === i) return;
        this._activeFloor = i;
        this._selRoom = null;
        this._refresh();
      });
      tabs.appendChild(b);
    });
    const add = this.querySelector('#floor-add');
    if (add) add.disabled = this._config.floors.length >= 5;
    const del = this.querySelector('#floor-del');
    if (del) del.disabled = this._config.floors.length <= 1;
  }

  _refresh() {
    if (!this._rendered) return;

    const setField = (id, val) => {
      const el = this.querySelector(id);
      if (el && !this._focused(el)) el.value = val;
    };
    setField('#f-title', this._config.title || '');
    setField('#f-width', this._config.house.width);
    setField('#f-depth', this._config.house.depth);
    setField('#f-roof-h', this._config.roof.height);
    setField('#f-roof-oh', this._config.roof.overhang);
    setField('#f-hist', this._config.history.hours);
    setField('#f-fluct', this._config.fluctuation.hours);
    this._syncNorthField();
    if (this._outdoorEl && !this._focused(this._outdoorEl)) {
      this._outdoorEl.value = this._config.outdoor.temp_entity || '';
    }
    setField('#f-pv-peak', this._config.energy.pv_peak);
    Object.keys(this._energyEls || {}).forEach((k) => {
      const el = this._energyEls[k];
      if (el && !this._focused(el)) el.value = this._config.energy[k] || '';
    });

    const paint = paintToggle;
    this.querySelectorAll('.roof-btn').forEach((b) => paint(b, b.dataset.type === this._config.roof.type));
    this.querySelectorAll('.axis-btn').forEach((b) => paint(b, b.dataset.axis === this._config.roof.axis));
    this.querySelectorAll('.disp-btn').forEach((b) => paint(b, b.dataset.mode === this._config.display));
    this.querySelectorAll('.style-btn').forEach((b) => paint(b, b.dataset.style === this._config.style));
    this.querySelectorAll('.hp-side-btn').forEach((b) => paint(b, b.dataset.side === this._config.energy.heatpump_side));
    this.querySelectorAll('.wb-side-btn').forEach((b) => paint(b, b.dataset.side === this._config.energy.wallbox_side));

    this._buildPvFaces();

    const showRidge = this._config.roof.type === 'gable' || this._config.roof.type === 'mono';
    this.querySelector('#ridge-row').style.display = showRidge ? 'block' : 'none';

    this._buildFloorTabs();

    const floor = this._config.floors[this._activeFloor];
    setField('#f-floor-name', floor.name || '');
    setField('#f-floor-h', floor.height);
    setField('#f-plan', floor.floorplan || '');

    this._buildCopyRow();
    this._paintHistBtns();
    this._paintToolBtns();
    this._loadPlanImage();
    this._buildRoomList();
    this._buildRoomEditor();
  }

  // Liegt der Fokus in diesem Feld? Auch innerhalb einer Schattenwurzel.
  _focused(el) {
    if (!el) return false;
    const root = typeof el.getRootNode === 'function' ? el.getRootNode() : document;
    return !!root && root.activeElement === el;
  }

  _loadPlanImage() {
    const floor = this._config.floors[this._activeFloor];
    const src = floor.floorplan;
    if (!src) {
      this._planImg = null;
      this._planImgSrc = '';
      this._drawPlan();
      return;
    }
    if (this._planImgSrc === src) {
      this._drawPlan();
      return;
    }
    const img = new Image();
    this._planImgSrc = src;
    this._planImg = null;
    img.onload = () => { if (this._planImgSrc === src) { this._planImg = img; this._drawPlan(); } };
    img.onerror = () => { if (this._planImgSrc === src) { this._planImg = null; this._drawPlan(); } };
    img.src = src;
    this._drawPlan();
  }

  // Zeichenbereich: Hauptbaukörper plus Rand für Anbauten. Liegt ein Raum
  // weiter außen, wächst der Bereich mit, damit er sichtbar und greifbar bleibt.
  _bounds() {
    if (this._dragBounds) return this._dragBounds;
    const W = this._config.house.width;
    const D = this._config.house.depth;
    const mx = round1(Math.max(2, W * 0.3));
    const mz = round1(Math.max(2, D * 0.3));
    let minX = -mx, maxX = W + mx, minZ = -mz, maxZ = D + mz;
    this._config.floors.forEach((f) => (f.rooms || []).forEach((r) => {
      minX = Math.min(minX, r.x - 1);
      maxX = Math.max(maxX, r.x + r.w + 1);
      minZ = Math.min(minZ, r.z - 1);
      maxZ = Math.max(maxZ, r.z + r.d + 1);
    }));
    return { W: W, D: D, mx: mx, mz: mz, minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, totalW: maxX - minX, totalD: maxZ - minZ };
  }

  // Abbildung von Metern auf Pixel. Oben ein Band für Hinweis und Nordpfeil.
  // Im Vollbild passt sich der Plan der Fläche an, sonst der Breite.
  _view(cv) {
    const b = this._bounds();
    const full = !!this._full;
    const cssW = Math.max(200, (cv && cv.clientWidth) || 400);
    const R = full ? 40 : 28;
    const band = 2 * R + 16;
    let cssH, s, ox, oy;
    if (full) {
      cssH = Math.max(260, (cv && cv.clientHeight) || 500);
      const availH = Math.max(80, cssH - band - 10);
      s = Math.min((cssW - 20) / b.totalW, availH / b.totalD);
      ox = (cssW - b.totalW * s) / 2;
      oy = band + (availH - b.totalD * s) / 2;
    } else {
      s = cssW / b.totalW;
      cssH = Math.round(Math.max(160, b.totalD * s) + band);
      ox = 0;
      oy = band;
    }
    return { b: b, s: s, ox: ox, oy: oy, cssW: cssW, cssH: cssH, R: R, cx: cssW - R - 10, cy: R + 8, full: full };
  }

  _drawPlan() {
    const cv = this.querySelector('#plan-canvas');
    if (!cv) return;
    const v = this._view(cv);
    cv.style.height = v.full ? '' : v.cssH + 'px';
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(v.cssW * dpr), ph = Math.round(v.cssH * dpr);
    if (cv.width !== pw) cv.width = pw;
    if (cv.height !== ph) cv.height = ph;
    this._lastView = v;

    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, v.cssW, v.cssH);

    const b = v.b, s = v.s;
    const px = (x) => v.ox + (x - b.minX) * s;
    const pz = (z) => v.oy + (z - b.minZ) * s;
    const fm = this._fmt();

    ctx.fillStyle = '#15181f';
    ctx.fillRect(0, 0, v.cssW, v.cssH);
    // Fläche für Anbauten
    ctx.fillStyle = '#191d25';
    ctx.fillRect(px(b.minX), pz(b.minZ), b.totalW * s, b.totalD * s);

    // Hausfläche
    const hx = px(0), hy = pz(0), hw = b.W * s, hh = b.D * s;
    if (this._planImg) {
      ctx.drawImage(this._planImg, hx, hy, hw, hh);
    } else {
      ctx.fillStyle = '#1e232c';
      ctx.fillRect(hx, hy, hw, hh);
      ctx.strokeStyle = '#2a303c';
      ctx.lineWidth = 1;
      for (let m = 1; m < b.W; m++) {
        ctx.beginPath(); ctx.moveTo(px(m), hy); ctx.lineTo(px(m), hy + hh); ctx.stroke();
      }
      for (let m = 1; m < b.D; m++) {
        ctx.beginPath(); ctx.moveTo(hx, pz(m)); ctx.lineTo(hx + hw, pz(m)); ctx.stroke();
      }
    }

    // Umriss des Hauptbaukörpers
    ctx.strokeStyle = '#4a5568';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(hx, hy, hw, hh);
    ctx.setLineDash([]);

    // Hinweise im Kopfband
    const set = hasValue((this._config.orientation || {}).north_arrow);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#7c8595';
    ctx.fillText(T('Gestrichelt: Hauptbaukörper, außerhalb Anbauten'), 8, v.cy - 8);
    ctx.fillStyle = set ? '#7c8595' : '#f1c40f';
    ctx.fillText(set ? T('Nordpfeil rechts: ziehen zum Ändern') : T('Norden festlegen: Pfeil rechts nach Norden ziehen'), 8, v.cy + 9);

    const floor = this._config.floors[this._activeFloor];
    floor.rooms.forEach((r, i) => {
      const sel = i === this._selRoom;
      const x = px(r.x), y = pz(r.z), w = r.w * s, h = r.d * s;
      const col = toCss(roomColor(r));

      ctx.globalAlpha = sel ? 0.55 : 0.35;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = sel ? '#2f6bff' : col;
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(x, y, w, h);

      // Beschriftung mittig im Raum
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));
      ctx.clip();
      const cx = x + w / 2;
      const cy = y + h / 2;
      const nm = (r.name || '').trim();
      const showSize = h > 34;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (nm !== '') {
        ctx.fillStyle = '#fff';
        ctx.font = '600 ' + (v.full ? 13 : 11) + 'px sans-serif';
        ctx.fillText(nm, cx, showSize ? cy - 7 : cy);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = 'italic ' + (v.full ? 12 : 10) + 'px sans-serif';
        ctx.fillText(T('ohne Namen'), cx, showSize ? cy - 7 : cy);
      }
      if (showSize) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = (v.full ? 11 : 9) + 'px sans-serif';
        ctx.fillText(fm.dim(r.w) + ' × ' + fm.dim(r.d) + ' m', cx, cy + 7);
      }
      ctx.restore();

      if (sel) {
        const small = Math.min(w, h) < 24;
        this._handlePoints(x, y, w, h).forEach((hp) => {
          if (small && hp[0] !== 'se') return;
          ctx.fillStyle = '#fff';
          ctx.strokeStyle = '#2f6bff';
          ctx.lineWidth = 1.5;
          ctx.fillRect(hp[1] - 4, hp[2] - 4, 8, 8);
          ctx.strokeRect(hp[1] - 4, hp[2] - 4, 8, 8);
        });
      }
    });

    // Hilfslinien des Magneten
    const g = this._guides;
    if (g) {
      ctx.strokeStyle = '#3ad1ff';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      g.x.forEach((gx) => { ctx.beginPath(); ctx.moveTo(px(gx), pz(b.minZ)); ctx.lineTo(px(gx), pz(b.maxZ)); ctx.stroke(); });
      g.z.forEach((gz) => { ctx.beginPath(); ctx.moveTo(px(b.minX), pz(gz)); ctx.lineTo(px(b.maxX), pz(gz)); ctx.stroke(); });
      ctx.setLineDash([]);
    }

    // Vorschau beim Aufziehen
    const dr = this._drawRect;
    if (dr) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(px(dr.x), pz(dr.z), dr.w * s, dr.d * s);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(px(dr.x), pz(dr.z), dr.w * s, dr.d * s);
    }

    // Maße beim Ziehen
    const live = dr || (this._dragging && this._selRoom !== null ? floor.rooms[this._selRoom] : null);
    if (live) {
      const text = fm.dim(live.w) + ' × ' + fm.dim(live.d) + ' m';
      const x = px(live.x) + live.w * s / 2;
      let y = pz(live.z) - 13;
      if (y < v.oy + 8) y = pz(live.z + live.d) + 13;
      ctx.font = '600 11px sans-serif';
      const m = ctx.measureText(text);
      const tw = (m && m.width) || text.length * 6;
      ctx.fillStyle = 'rgba(13,15,20,0.92)';
      ctx.fillRect(x - tw / 2 - 6, y - 9, tw + 12, 18);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
    }

    this._drawCompass(ctx, v);
  }

  // Anfasser eines Raumes in Pixeln: Ecken und Kantenmitten
  _handlePoints(x, y, w, h) {
    return [['nw', x, y], ['ne', x + w, y], ['se', x + w, y + h], ['sw', x, y + h],
      ['n', x + w / 2, y], ['e', x + w, y + h / 2], ['s', x + w / 2, y + h], ['w', x, y + h / 2]];
  }

  // Nordpfeil oben rechts. Die Nadel zeigt nach Norden, gedreht um den
  // eingestellten Winkel im Uhrzeigersinn ab oben.
  _drawCompass(ctx, v) {
    const o = this._config.orientation || {};
    const set = hasValue(o.north_arrow);
    const a = set ? parseFloat(o.north_arrow) * Math.PI / 180 : 0;
    const R = v.R;
    ctx.save();
    ctx.translate(v.cx, v.cy);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13,15,20,0.9)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = set ? '#5d6675' : '#f1c40f';
    if (!set) ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (set) {
      ctx.font = '600 ' + (v.full ? 12 : 10) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [['N', 0], ['O', 90], ['S', 180], ['W', 270]].forEach((l) => {
        const ang = a + l[1] * Math.PI / 180;
        const rr = R - (v.full ? 10 : 8);
        ctx.fillStyle = l[0] === 'N' ? '#ff6b5b' : '#9aa3b2';
        ctx.fillText(l[0], Math.sin(ang) * rr, -Math.cos(ang) * rr);
      });
    }
    ctx.rotate(a);
    const len = R * 0.62, wid = R * 0.17;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(wid, 0);
    ctx.lineTo(-wid, 0);
    ctx.closePath();
    ctx.fillStyle = set ? '#e74c3c' : '#8a93a3';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, len * 0.6);
    ctx.lineTo(wid, 0);
    ctx.lineTo(-wid, 0);
    ctx.closePath();
    ctx.fillStyle = '#5d6675';
    ctx.fill();
    ctx.restore();
    if (!set) {
      ctx.fillStyle = '#f1c40f';
      ctx.font = '600 ' + (v.full ? 14 : 12) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', v.cx + R * 0.45, v.cy + R * 0.45);
    }
  }

  // Was liegt unter dem Zeiger: Nordpfeil, Anfasser des gewählten Raumes, ein Raum oder nichts
  _hitTest(p, v, pointerType) {
    const touch = pointerType === 'touch' || pointerType === 'pen';
    const hr = touch ? 16 : 8;
    if (Math.hypot(p.x - v.cx, p.y - v.cy) <= v.R + 6) return { kind: 'north' };
    const rooms = this._config.floors[this._activeFloor].rooms;
    const X = (x) => v.ox + (x - v.b.minX) * v.s;
    const Z = (z) => v.oy + (z - v.b.minZ) * v.s;
    const si = this._selRoom;
    if (si !== null && rooms[si]) {
      const r = rooms[si];
      const x0 = X(r.x), x1 = X(r.x + r.w), y0 = Z(r.z), y1 = Z(r.z + r.d);
      const small = Math.min(x1 - x0, y1 - y0) < 24;
      for (const hp of this._handlePoints(x0, y0, x1 - x0, y1 - y0)) {
        // Kleiner Raum: nur die Ecke unten rechts, und nur von außen gegriffen,
        // damit er sich weiter verschieben lässt
        if (small && (hp[0] !== 'se' || p.x < x1 - 2 || p.y < y1 - 2)) continue;
        if (Math.abs(p.x - hp[1]) <= hr && Math.abs(p.y - hp[2]) <= hr) return { kind: 'handle', handle: hp[0], idx: si };
      }
      if (!small) {
        const near = touch ? 10 : 5;
        const inX = p.x >= x0 - near && p.x <= x1 + near;
        const inY = p.y >= y0 - near && p.y <= y1 + near;
        if (inY && Math.abs(p.x - x0) <= near) return { kind: 'handle', handle: 'w', idx: si };
        if (inY && Math.abs(p.x - x1) <= near) return { kind: 'handle', handle: 'e', idx: si };
        if (inX && Math.abs(p.y - y0) <= near) return { kind: 'handle', handle: 'n', idx: si };
        if (inX && Math.abs(p.y - y1) <= near) return { kind: 'handle', handle: 's', idx: si };
      }
    }
    for (let i = rooms.length - 1; i >= 0; i--) {
      const r = rooms[i];
      if (p.x >= X(r.x) && p.x <= X(r.x + r.w) && p.y >= Z(r.z) && p.y <= Z(r.z + r.d)) return { kind: 'room', idx: i };
    }
    return { kind: 'empty' };
  }

  // Linien, an denen Kanten einrasten: Hausrand und Kanten der anderen Räume dieser Etage
  _snapLines(skip) {
    const xs = [0, this._config.house.width];
    const zs = [0, this._config.house.depth];
    this._config.floors[this._activeFloor].rooms.forEach((r, i) => {
      if (i === skip) return;
      xs.push(r.x, r.x + r.w);
      zs.push(r.z, r.z + r.d);
    });
    return { xs: xs, zs: zs };
  }

  // Ein Wert rastet an der nächsten Linie ein, sonst auf das Raster von 10 cm
  _snapVal(val, lines, thr) {
    if (this._magnet) {
      let best = null;
      lines.forEach((t) => {
        if (Math.abs(t - val) <= thr && (best === null || Math.abs(t - val) < Math.abs(best - val))) best = t;
      });
      if (best !== null) return { v: round2(best), line: best };
    }
    return { v: round1(val), line: null };
  }

  // Beim Verschieben zählen beide Kanten, die nähere rastet ein
  _snapSpan(start, size, lines, thr) {
    if (this._magnet) {
      let best = null;
      lines.forEach((t) => {
        [t - start, t - start - size].forEach((d) => {
          if (Math.abs(d) <= thr && (best === null || Math.abs(d) < Math.abs(best.d))) best = { d: d, t: t };
        });
      });
      if (best) return { v: round2(start + best.d), line: best.t };
    }
    return { v: round1(start), line: null };
  }

  _setNorthFrom(p, v) {
    let a = Math.round(Math.atan2(p.x - v.cx, -(p.y - v.cy)) * 180 / Math.PI);
    a = ((a % 360) + 360) % 360;
    if (this._magnet) {
      const q = Math.round(a / 45) * 45;
      if (Math.abs(q - a) <= 4) a = q % 360;
    }
    this._config.orientation = { north_arrow: a };
    this._syncNorthField(true);
    this._buildPvFaces();
    this._drawPlan();
  }

  _syncNorthField(force) {
    const el = this.querySelector('#f-north');
    if (!el || (!force && this._focused(el))) return;
    const o = this._config.orientation || {};
    el.value = hasValue(o.north_arrow) ? String(o.north_arrow) : '';
  }

  _setupCanvas() {
    const cv = this.querySelector('#plan-canvas');
    if (!cv) return;
    let drag = null;
    const local = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const toPlan = (p, v) => ({
      x: clamp((p.x - v.ox) / v.s + v.b.minX, v.b.minX, v.b.maxX),
      z: clamp((p.y - v.oy) / v.s + v.b.minZ, v.b.minZ, v.b.maxZ)
    });
    const thrOf = (v) => Math.min(0.5, 10 / v.s);
    const CURSOR = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize' };
    const cursorFor = (h) => (h.kind === 'north' ? 'grab' : h.kind === 'handle' ? CURSOR[h.handle] : h.kind === 'room' ? 'move' : 'crosshair');

    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { cv.focus({ preventScroll: true }); } catch (err) { /* ältere Browser */ }
      this._dragBounds = null;
      const v = this._view(cv);
      this._lastView = v;
      const p = local(e);
      const hit = this._hitTest(p, v, e.pointerType);
      const floor = this._config.floors[this._activeFloor];
      const pt = toPlan(p, v);
      if (hit.kind === 'north') {
        drag = { mode: 'north' };
      } else if (hit.kind === 'handle' || hit.kind === 'room') {
        if (this._selRoom !== hit.idx) {
          this._selRoom = hit.idx;
          this._buildRoomList();
          this._buildRoomEditor(true);
        }
        drag = { mode: hit.kind === 'handle' ? 'resize' : 'move', handle: hit.handle, idx: hit.idx, start: pt,
          orig: Object.assign({}, floor.rooms[hit.idx]), moved: false };
        this._dragging = true;
      } else {
        drag = { mode: 'pending', startPx: p, start: pt };
      }
      this._dragBounds = v.b;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* nicht unterstützt */ }
      cv.style.cursor = drag.mode === 'north' ? 'grabbing' : cursorFor(hit);
      if (drag.mode === 'north') this._setNorthFrom(p, v);
      else this._drawPlan();
    });

    cv.addEventListener('pointermove', (e) => {
      const p = local(e);
      const v = this._lastView || this._view(cv);
      if (!drag) {
        cv.style.cursor = cursorFor(this._hitTest(p, v, e.pointerType));
        return;
      }
      if (drag.mode === 'north') {
        this._setNorthFrom(p, v);
        return;
      }
      const thr = thrOf(v);
      const pt = toPlan(p, v);
      if (drag.mode === 'pending') {
        if (Math.hypot(p.x - drag.startPx.x, p.y - drag.startPx.y) < 5) return;
        drag.mode = 'draw';
      }
      if (drag.mode === 'draw') {
        const L = this._snapLines(-1);
        const ax = this._snapVal(drag.start.x, L.xs, thr), az = this._snapVal(drag.start.z, L.zs, thr);
        const bx = this._snapVal(pt.x, L.xs, thr), bz = this._snapVal(pt.z, L.zs, thr);
        const x0 = Math.min(ax.v, bx.v), x1 = Math.max(ax.v, bx.v);
        const z0 = Math.min(az.v, bz.v), z1 = Math.max(az.v, bz.v);
        this._drawRect = { x: x0, z: z0, w: round2(x1 - x0), d: round2(z1 - z0) };
        this._guides = {
          x: [ax.line, bx.line].filter((l) => l !== null),
          z: [az.line, bz.line].filter((l) => l !== null)
        };
        this._drawPlan();
        return;
      }
      const r = this._config.floors[this._activeFloor].rooms[drag.idx];
      if (!r) return;
      const o = drag.orig, b = v.b;
      const dx = pt.x - drag.start.x, dz = pt.z - drag.start.z;
      const L = this._snapLines(drag.idx);
      const gx = [], gz = [];
      if (drag.mode === 'move') {
        const sx = this._snapSpan(o.x + dx, o.w, L.xs, thr);
        const sz = this._snapSpan(o.z + dz, o.d, L.zs, thr);
        r.x = round2(clamp(sx.v, Math.max(-60, b.minX), Math.min(60, b.maxX) - o.w));
        r.z = round2(clamp(sz.v, Math.max(-60, b.minZ), Math.min(60, b.maxZ) - o.d));
        if (sx.line !== null) gx.push(sx.line);
        if (sz.line !== null) gz.push(sz.line);
      } else {
        const h = drag.handle;
        let x0 = o.x, x1 = o.x + o.w, z0 = o.z, z1 = o.z + o.d;
        if (h.indexOf('w') >= 0) {
          const q = this._snapVal(o.x + dx, L.xs, thr);
          x0 = Math.max(b.minX, Math.min(q.v, x1 - 0.5));
          if (q.line !== null) gx.push(q.line);
        }
        if (h.indexOf('e') >= 0) {
          const q = this._snapVal(o.x + o.w + dx, L.xs, thr);
          x1 = Math.min(b.maxX, Math.max(q.v, x0 + 0.5));
          if (q.line !== null) gx.push(q.line);
        }
        if (h.indexOf('n') >= 0) {
          const q = this._snapVal(o.z + dz, L.zs, thr);
          z0 = Math.max(b.minZ, Math.min(q.v, z1 - 0.5));
          if (q.line !== null) gz.push(q.line);
        }
        if (h.indexOf('s') >= 0) {
          const q = this._snapVal(o.z + o.d + dz, L.zs, thr);
          z1 = Math.min(b.maxZ, Math.max(q.v, z0 + 0.5));
          if (q.line !== null) gz.push(q.line);
        }
        r.x = round2(x0);
        r.z = round2(z0);
        r.w = round2(x1 - x0);
        r.d = round2(z1 - z0);
      }
      this._guides = { x: gx, z: gz };
      drag.moved = drag.moved || r.x !== o.x || r.z !== o.z || r.w !== o.w || r.d !== o.d;
      this._drawPlan();
      this._syncRoomFields();
    });

    const finish = (e, cancel) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      this._dragging = false;
      try { cv.releasePointerCapture(e.pointerId); } catch (err) { /* nicht gefangen */ }
      this._dragBounds = null;
      this._guides = null;
      const rect = this._drawRect;
      this._drawRect = null;
      if (d.mode === 'north') {
        this._commit();
        this._fire();
      } else if (d.mode === 'pending') {
        if (!cancel && this._selRoom !== null) {
          this._selRoom = null;
          this._buildRoomList();
          this._buildRoomEditor(true);
        }
      } else if (d.mode === 'draw') {
        if (!cancel && rect && rect.w >= 0.5 && rect.d >= 0.5) {
          this._addRoomAt(rect);
          return;
        }
      } else if (cancel) {
        const r = this._config.floors[this._activeFloor].rooms[d.idx];
        if (r) Object.assign(r, d.orig);
        this._syncRoomFields();
      } else if (d.moved) {
        this._afterRoomChange(false);
        return;
      }
      cv.style.cursor = 'crosshair';
      this._drawPlan();
    };
    cv.addEventListener('pointerup', (e) => finish(e, false));
    cv.addEventListener('pointercancel', (e) => finish(e, true));
    // Verlässt der Fokus den Plan, etwa beim Klick auf Speichern, sofort übergeben
    cv.addEventListener('blur', () => this._flushFire());

    if (window.ResizeObserver) {
      this._cvRo = new ResizeObserver(() => this._drawPlan());
      this._cvRo.observe(cv);
    }
  }

  // Tastatur im Arbeitsbereich. In Textfeldern bleibt das Rückgängig des Browsers.
  _onKey(e) {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const t = path[0] || e.target;
    const tag = (t && t.tagName ? t.tagName : '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!(t && t.isContentEditable);
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (mod && !typing && (k === 'z' || k === 'Z')) {
      if (e.shiftKey) this._redoStep(); else this._undoStep();
      stop();
      return;
    }
    if (mod && !typing && (k === 'y' || k === 'Y')) {
      this._redoStep();
      stop();
      return;
    }
    if (k === 'Escape' && this._full && !this._isFs()) {
      this._setFull(false);
      stop();
      return;
    }
    if (t !== this.querySelector('#plan-canvas') || mod) return;
    const step = e.shiftKey ? 1 : 0.1;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[k]) {
      if (this._nudge(moves[k][0], moves[k][1])) stop();
      return;
    }
    if ((k === 'Delete' || k === 'Backspace') && this._selRoom !== null) {
      this._deleteRoom(this._selRoom);
      stop();
    }
  }

  _nudge(dx, dz) {
    const f = this._config.floors[this._activeFloor];
    const r = this._selRoom !== null ? f.rooms[this._selRoom] : null;
    if (!r) return false;
    r.x = round2(clamp(r.x + dx, -60, 60 - r.w));
    r.z = round2(clamp(r.z + dz, -60, 60 - r.d));
    this._drawPlan();
    this._syncRoomFields();
    this._buildRoomList();
    this._commit('nudge:' + this._activeFloor + ':' + this._selRoom);
    this._fireSoon();
    return true;
  }

  // Bei schnellen Folgen, etwa gehaltener Pfeiltaste, erst kurz danach übergeben
  _fireSoon() {
    if (this._fireTimer) clearTimeout(this._fireTimer);
    this._fireTimer = setTimeout(() => {
      this._fireTimer = null;
      this._fire();
    }, 250);
  }

  _flushFire() {
    if (!this._fireTimer) return;
    clearTimeout(this._fireTimer);
    this._fireTimer = null;
    this._fire();
  }

  /* ---------- Rückgängig und Wiederholen ---------- */

  _snapState() {
    return {
      data: JSON.stringify({ floors: this._config.floors, orientation: this._config.orientation || {} }),
      floor: this._activeFloor,
      room: this._selRoom
    };
  }

  _histReset() {
    this._undo = [];
    this._redo = [];
    this._histCur = this._config ? this._snapState() : null;
    this._histTag = null;
    this._paintHistBtns();
  }

  // Nach jeder abgeschlossenen Änderung. Gleiche Kennung kurz hintereinander,
  // etwa mehrere Pfeiltasten, ergibt einen einzigen Schritt.
  _commit(tag) {
    if (!this._config) return;
    if (!this._histCur) this._histReset();
    const now = this._snapState();
    if (now.data === this._histCur.data) {
      this._histCur = now;
      return;
    }
    const merge = !!tag && tag === this._histTag && Date.now() - (this._histTime || 0) < 1200;
    if (!merge) {
      this._undo.push(this._histCur);
      if (this._undo.length > 100) this._undo.shift();
    }
    this._redo = [];
    this._histCur = now;
    this._histTag = tag || null;
    this._histTime = Date.now();
    this._paintHistBtns();
  }

  _undoStep() {
    if (!this._undo) return;
    this._flushFire();
    this._commit();
    if (!this._undo.length) return;
    const prev = this._undo.pop();
    this._redo.push(this._histCur);
    this._restore(prev);
  }

  _redoStep() {
    if (!this._redo || !this._redo.length) return;
    const next = this._redo.pop();
    this._undo.push(this._histCur);
    this._restore(next);
  }

  _restore(st) {
    const d = JSON.parse(st.data);
    this._config.floors = d.floors;
    this._config.orientation = d.orientation || {};
    this._activeFloor = Math.max(0, Math.min(st.floor || 0, d.floors.length - 1));
    const rooms = d.floors[this._activeFloor].rooms;
    this._selRoom = (st.room !== null && st.room !== undefined && rooms[st.room]) ? st.room : null;
    this._histCur = st;
    this._histTag = null;
    this._editorKey = null;
    this._refresh();
    this._drawPlan();
    this._fire();
  }

  _paintHistBtns() {
    const u = this.querySelector('#undo-btn');
    const r = this.querySelector('#redo-btn');
    if (u) u.disabled = !(this._undo && this._undo.length);
    if (r) r.disabled = !(this._redo && this._redo.length);
  }

  _paintToolBtns() {
    const m = this.querySelector('#magnet-btn');
    if (m) m.classList.toggle('on', !!this._magnet);
    const f = this.querySelector('#full-btn');
    if (f) {
      f.classList.toggle('on', !!this._full);
      f.textContent = this._full ? T('Vollbild beenden') : T('Vollbild');
    }
  }

  /* ---------- Vollbild ---------- */

  _isFs() {
    const ws = this.querySelector('#ws');
    if (!ws) return false;
    try { return ws.matches(':fullscreen'); } catch (e) { /* älterer Browser */ }
    try { return ws.matches(':-webkit-full-screen'); } catch (e) { return false; }
  }

  // Der Arbeitsbereich füllt den Bildschirm. Erlaubt der Browser kein
  // Vollbild, füllt er wenigstens das ganze Editorfenster.
  _setFull(on) {
    const ws = this.querySelector('#ws');
    on = !!on;
    if (!ws || on === !!this._full) return;
    this._full = on;
    ws.classList.toggle('full', on);
    if (on) {
      const req = ws.requestFullscreen || ws.webkitRequestFullscreen;
      const allowed = document.fullscreenEnabled !== false || document.webkitFullscreenEnabled;
      if (req && allowed) {
        try {
          const r = req.call(ws);
          if (r && typeof r.catch === 'function') r.catch(() => { /* bleibt im Editorfenster */ });
        } catch (e) { /* bleibt im Editorfenster */ }
      }
    } else if (this._isFs()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        try {
          const r = exit.call(document);
          if (r && typeof r.catch === 'function') r.catch(() => { /* schon beendet */ });
        } catch (e) { /* schon beendet */ }
      }
    }
    this._paintToolBtns();
    this._drawPlan();
    const raf = window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
    raf(() => this._drawPlan());
    const cv = this.querySelector('#plan-canvas');
    if (on && cv) {
      try { cv.focus({ preventScroll: true }); } catch (e) { /* ältere Browser */ }
    }
  }

  // Mit Esc beendetes Vollbild auch im Editor beenden
  _fsChanged() {
    const on = this._isFs();
    if (this._fsOn && !on && this._full) this._setFull(false);
    this._fsOn = on;
    this._drawPlan();
  }

  /* ---------- Etage kopieren ---------- */

  _buildCopyRow() {
    const row = this.querySelector('#copy-row');
    const sel = this.querySelector('#copy-src');
    if (!row || !sel) return;
    const floors = this._config.floors;
    const others = floors.map((f, i) => i).filter((i) => i !== this._activeFloor);
    row.style.display = others.length ? '' : 'none';
    const hint = this.querySelector('#copy-hint');
    if (hint) hint.style.display = others.length ? '' : 'none';
    const keep = sel.value;
    sel.innerHTML = '';
    others.forEach((i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = floors[i].name || T('Etage {n}', { n: i + 1 });
      sel.appendChild(o);
    });
    if (others.some((i) => String(i) === keep)) sel.value = keep;
    const ask = this.querySelector('#copy-ask');
    if (ask) ask.style.display = 'none';
  }

  // Übernimmt Lage, Größe und Typ der Räume, ohne Namen, Farbe und Sensoren
  _copyFloor(mode) {
    const sel = this.querySelector('#copy-src');
    const src = this._config.floors[parseInt(sel && sel.value, 10)];
    const dst = this._config.floors[this._activeFloor];
    const ask = this.querySelector('#copy-ask');
    if (ask) ask.style.display = 'none';
    if (!src || !dst || src === dst) return;
    const copies = (src.rooms || []).map((r) => ({
      name: '', type: r.type || 'room', x: r.x, z: r.z, w: r.w, d: r.d,
      temp_entity: '', hum_entity: '', contacts: []
    }));
    dst.rooms = mode === 'append' ? dst.rooms.concat(copies) : copies;
    this._selRoom = null;
    this._afterRoomChange(true);
  }

  _buildRoomEditor(force) {
    const box = this.querySelector('#room-editor');
    if (!box) return;
    const floor = this._config.floors[this._activeFloor];

    if (this._selRoom === null || !floor.rooms[this._selRoom]) {
      box.innerHTML = '<div class="h3e-head">' + T('Ausgewählter Raum') + '</div>' +
        '<div class="h3e-hint">' + T('Kein Raum ausgewählt. Im Plan auf einen Raum klicken oder einen neuen aufziehen.') + '</div>';
      this._editorKey = null;
      return;
    }

    // Felder nur neu aufbauen, wenn ein anderer Raum gewählt wurde.
    // Sonst verliert das Namensfeld beim Tippen den Fokus.
    const key = this._activeFloor + ':' + this._selRoom;
    if (!force && this._editorKey === key) {
      this._syncRoomFields();
      return;
    }
    this._editorKey = key;

    const room = floor.rooms[this._selRoom];
    box.innerHTML = '<div class="h3e-head">' + T('Ausgewählter Raum') + '</div>';
    const commit = () => this._commit();

    const nameWrap = makeField(T('Raumname (optional)'), 'text');
    const nameF = nameWrap.input;
    nameF.id = 'room-name-field';
    nameF.value = room.name || '';
    nameF.addEventListener('input', (e) => {
      room.name = e.target.value;
      this._drawPlan();
      this._buildRoomList();
      this._fire();
    });
    nameF.addEventListener('change', commit);
    box.appendChild(nameWrap);

    // Raumtyp frei eingebbar, die bekannten Typen dienen als Vorschlag
    const typeWrap = makeField(T('Raumtyp (frei wählbar)'), 'text');
    const typeF = typeWrap.input;
    typeF.id = 'room-type-field';
    typeF.setAttribute('list', 'house3d-roomtypes');
    typeF.setAttribute('placeholder', T('z.B. Hobbyraum'));
    typeF.value = typeFieldValue(room.type);
    typeF.addEventListener('input', (e) => {
      room.type = e.target.value;
      this._drawPlan();
      this._buildRoomList();
      this._syncColorField();
      this._fire();
    });
    typeF.addEventListener('change', commit);
    if (!this.querySelector('#house3d-roomtypes')) {
      const dl = document.createElement('datalist');
      dl.id = 'house3d-roomtypes';
      ROOM_TYPES.forEach((rt) => {
        const o = document.createElement('option');
        o.value = T(rt.label);
        dl.appendChild(o);
      });
      this.appendChild(dl);
    }
    box.appendChild(typeWrap);

    // Eigene Farbe, greift wenn kein Sensor hinterlegt ist
    const colorRow = document.createElement('div');
    colorRow.style.cssText = 'display:flex;align-items:flex-end;gap:10px;';
    const colorWrap = makeField(T('Farbe ohne Sensor'), 'color');
    const colorF = colorWrap.input;
    colorF.id = 'room-color-field';
    colorF.style.cssText = INPUT_CSS + 'padding:4px;height:42px;cursor:pointer;';
    colorF.value = room.color || toCss(roomTypeColor(room.type));
    colorF.addEventListener('input', (e) => {
      room.color = e.target.value;
      this._drawPlan();
      this._buildRoomList();
      this._fire();
    });
    colorF.addEventListener('change', commit);
    colorWrap.style.flex = '1';
    colorRow.appendChild(colorWrap);
    const resetColor = document.createElement('button');
    resetColor.type = 'button';
    resetColor.textContent = T('Farbe des Typs');
    resetColor.className = 'h3e-b';
    resetColor.style.cssText = 'padding:10px;white-space:nowrap;';
    resetColor.addEventListener('click', () => {
      delete room.color;
      this._syncColorField();
      this._drawPlan();
      this._buildRoomList();
      this._commit();
      this._fire();
    });
    colorRow.appendChild(resetColor);
    box.appendChild(colorRow);

    this._sensorField(box, T('Temperatur-Sensor (optional)'), 'temp',
      () => room.temp_entity, (v) => { room.temp_entity = v; }, 'room-entity-field');
    this._sensorField(box, T('Feuchte-Sensor (optional)'), 'hum',
      () => room.hum_entity, (v) => { room.hum_entity = v; }, 'room-hum-field');
    this._contactsField(box, room);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:10px;';
    const fields = [
      { key: 'x', label: T('Position X in m'), min: -60 },
      { key: 'z', label: T('Position Z in m'), min: -60 },
      { key: 'w', label: T('Breite in m'),      min: 0.5 },
      { key: 'd', label: T('Tiefe in m'),       min: 0.5 }
    ];
    fields.forEach((f) => {
      const wrap = makeField(f.label, 'number');
      const tf = wrap.input;
      tf.step = '0.1';
      tf.className = 'room-num';
      tf.dataset.key = f.key;
      tf.value = room[f.key];
      tf.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        if (isNaN(v)) return;
        room[f.key] = Math.min(60, Math.max(-60, v));
        this._drawPlan();
        this._fire();
      });
      tf.addEventListener('change', (e) => {
        const v = clampNum(e.target.value, f.min, 60, room[f.key]);
        room[f.key] = v;
        e.target.value = v;
        this._drawPlan();
        this._buildRoomList();
        this._commit();
        this._fire();
      });
      grid.appendChild(wrap);
    });
    box.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = 'h3e-row';
    const dup = document.createElement('button');
    dup.type = 'button';
    dup.id = 'room-dup';
    dup.className = 'h3e-b';
    dup.textContent = T('Raum duplizieren');
    dup.addEventListener('click', () => this._duplicateRoom(this._selRoom));
    const del = document.createElement('button');
    del.type = 'button';
    del.id = 'room-del';
    del.className = 'h3e-b h3e-danger';
    del.textContent = T('Raum löschen');
    del.addEventListener('click', () => this._deleteRoom(this._selRoom));
    actions.appendChild(dup);
    actions.appendChild(del);
    box.appendChild(actions);
  }

  _syncColorField() {
    const floor = this._config.floors[this._activeFloor];
    if (this._selRoom === null || !floor.rooms[this._selRoom]) return;
    const room = floor.rooms[this._selRoom];
    const cf = this.querySelector('#room-color-field');
    if (cf) cf.value = room.color || toCss(roomTypeColor(room.type));
  }

  _syncRoomFields() {
    const floor = this._config.floors[this._activeFloor];
    if (this._selRoom === null || !floor.rooms[this._selRoom]) return;
    const room = floor.rooms[this._selRoom];
    const set = (id, val) => {
      const el = this.querySelector(id);
      if (el && !this._focused(el)) el.value = val;
    };
    set('#room-name-field', room.name || '');
    set('#room-type-field', typeFieldValue(room.type));
    set('#room-color-field', room.color || toCss(roomTypeColor(room.type)));
    set('#room-entity-field', room.temp_entity || '');
    set('#room-hum-field', room.hum_entity || '');
    this.querySelectorAll('.room-num').forEach((tf) => {
      if (!this._focused(tf)) tf.value = room[tf.dataset.key];
    });
  }
}

/* ========================== Anmeldung ========================== */

// Wird die Datei zweimal eingebunden, etwa einmal manuell und einmal über HACS,
// bleibt die zuerst geladene Version aktiv. Ein Hinweis in der Konsole nennt beide.
(function register() {
  const existing = window.customElements.get(CARD_TAG);
  if (existing) {
    console.warn('3D Energy House by Lutarym ' + VERSION + ' wurde nicht geladen, weil bereits Version ' +
      (existing.VERSION || 'unbekannt') + ' aktiv ist. Bitte die doppelte Einbindung entfernen.');
    return;
  }
  window.customElements.define(CARD_TAG, House3DCard);
  if (!window.customElements.get(EDITOR_TAG)) window.customElements.define(EDITOR_TAG, House3DCardEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: '3D Energy House by Lutarym',
      get description() { return T('Drehbares 3D-Haus mit Etagen, Temperatur, Luftfeuchtigkeit, Außentemperatur und Schwankung'); },
      preview: false,
      documentationURL: 'https://github.com/Lutarym/3D-Energy-House-by-Lutarym'
    });
  }
  console.info('%c 3D-ENERGY-HOUSE %c ' + VERSION + ' ',
    'background:#2f6bff;color:#fff;border-radius:3px 0 0 3px',
    'background:#1c2029;color:#fff;border-radius:0 3px 3px 0');
})();
