# Room Climate & Heating Curve by Lutarym

[English](README.md) · [Deutsch](README.de.md) · **Français** · [日本語](README.ja.md)

Intégration (`room_climate`) et carte (`custom:room-climate-card`) pour Home Assistant dans un même dépôt. L’intégration analyse le climat de toutes les pièces et en déduit la courbe de chauffe dont une pompe à chaleur Panasonic (HeishaMon by Lutarym) a réellement besoin. La carte montre la maison en 3D, permet de modifier tous les réglages et affiche l’analyse.

L’intégration se contente de **lire** la courbe de chauffe. Elle n’écrit rien dans la pompe à chaleur. Vous appliquez vous-même la recommandation.

L’interface est disponible en allemand, anglais, français et japonais.

## Installation avec HACS

1. HACS, Dépôts personnalisés, ajouter ce dépôt comme **Intégration**.
2. Installer « Room Climate & Heating Curve by Lutarym » et redémarrer Home Assistant.
3. Paramètres, Appareils et services, Ajouter une intégration : **Room Climate & Heating Curve by Lutarym**.
4. Ajouter la carte à un tableau de bord :

```yaml
type: custom:room-climate-card
```

L’intégration fournit elle-même la carte. Aucune ressource de tableau de bord n’est nécessaire.

## Configuration dans la carte

Menu de la carte, **Paramètres** (administrateurs uniquement) :

| Onglet | Contenu |
|---|---|
| Installation | appareil HeishaMon, sondes extérieures (principale et de comparaison), PV, ballon tampon (seulement si présent), chauffages d’appoint, charge thermique calculée par le conseiller en énergie, évaluation |
| Pièces | fiche par pièce : usage, groupe, surface de chauffe, régulation, consigne, capteurs, thermostat avec position de vanne (Shelly TRV), réglage RTL, ventilateur, contacts de fenêtre, abaissement nocturne, chauffage d’appoint, côté ensoleillé, mur extérieur, charge thermique de la pièce, « Dans le calcul » |
| Portes | portes entre pièces voisines (proposées d’après le plan) : ouverte, entrouverte, fermée ou contact de porte |
| Plan | l’éditeur connu de la carte 3D : maison, toit, étages, pièces |
| Détection | propose automatiquement des entités (zone, nom, classe d’appareil) : HeishaMon, sondes extérieures, PV, capteurs des pièces, contacts de fenêtre, thermostats, position de vanne |

Tout est enregistré dans l’intégration, pas dans la configuration de la carte. Si vous avez déjà une carte 3D avec un plan, copiez une fois sa configuration YAML dans `type: custom:room-climate-card` : le plan est repris à la première ouverture des paramètres ; après l’enregistrement, il peut être retiré du YAML.

Pièces dans le calcul par défaut : séjour, cuisine, chambre, chambre d’enfant, bureau, salle de bain. Hors calcul : couloir, cage d’escalier, débarras, local technique, garage, carport, annexe. Chaque pièce possède aussi un interrupteur pour cela dans Home Assistant.

## Ce que fait l’analyse

1. **Température extérieure** : sonde principale ; elle est remplacée quand le soleil l’éclaire (PV au-dessus de 30 % de la crête et plus de 3 K au-dessus de la sonde de comparaison). L’inertie du bâtiment est prise en compte par un amortissement dont la constante de temps (3 à 48 h) est choisie automatiquement.
2. **Heures valables** par pièce : uniquement de vraies heures de chauffage, sans eau chaude ni dégivrage (plus de 15 min), sans période de stabilisation après une modification de la courbe (12 h pour les radiateurs, 48 h pour le chauffage au sol, +12 h avec ballon tampon), sans fenêtre ouverte (+1 h), sans aération détectée, sans abaissement, sans changement de consigne, sans chauffage d’appoint, sans soleil dans les pièces ensoleillées.
3. **Aération sans contact de fenêtre** : chute rapide de température, confirmée par une baisse de l’humidité absolue. Une aération permanente (fenêtre oscillante) est détectée quand une pièce reste plus froide que son modèle et plus sèche que ses voisines. Signalez les fausses détections dans l’analyse avec « pas une aération ».
4. **Modèle de pièce** : par pièce (ou zone de pièces à portes ouvertes) à partir de médianes journalières `(T_eau − T_pièce)^n = c · (T_pièce − T_ext)`, les valeurs aberrantes sont écartées. Les pièces à thermostat bridé ne comptent que si la vanne était ouverte.
5. **Courbe de chauffe** : pour chaque température extérieure, le départ nécessaire à la pièce la plus exigeante, plus 0,5 K de réserve. On en tire la droite la plus basse passant par TOP31/TOP32, donc de nouvelles valeurs pour TOP29/TOP30. Les modifications se font par pas de 2 K au plus.
6. **Comparaison des courbes** : chaque courbe ayant été active, avec confort, sous-chauffage, départ à 0 °C, démarrages et COP selon la température extérieure.
7. **Charge thermique** issue de la signature énergétique (valeurs journalières de la puissance thermique selon l’écart de température), comparée au calcul du conseiller en énergie (±15 % est jugé conforme), limite de chauffage et point de bivalence.
8. **Conseils** : pièce limitante, équilibrage hydraulique, écart de la sonde extérieure de la pompe à chaleur, aération fréquente.

État : *Collecte de données* → *Recommandation prête* → après une modification *Test en cours* → *Courbe adaptée*.

## Données

- Statistiques à long terme du Recorder (moyennes horaires) pour toutes les mesures, jusqu’à un an en arrière.
- Historique des états (Recorder, 10 derniers jours) pour le mode de fonctionnement (TOP4), l’eau chaude (TOP20), le dégivrage (TOP26), les contacts de fenêtre et de porte, les consignes des thermostats et les températures détaillées servant à détecter l’aération.
- L’intégration enregistre ses propres valeurs horaires afin que les informations de l’historique ne soient pas perdues quand le Recorder les supprime.

Les entités HeishaMon sont lues selon le modèle `sensor.heishamon_<appareil>_top29`. D’autres entités peuvent être saisies sous Installation.

## Entités

Maison : état, départ recommandé froid/doux (TOP29/TOP30), prochaine étape, limite de chauffage proposée (TOP77), pièce critique, confort, départ à 0 °C, fiabilité, charge thermique, déperdition par kelvin, charge thermique spécifique.
Par pièce : état, confort sur 7 jours, départ nécessaire à −10 °C, interrupteur « Pris en compte dans le calcul ».

## Développement

```bash
pip install -r requirements_test.txt
pytest
python3 card-src/build.py   # crée custom_components/room_climate/www/room-climate-card.js
```

`card-src/house-3d-card.js` est la carte 3D inchangée, `card-src/room-climate-ext.js` l’extension.

## Licence

GNU General Public License v3.0 (GPL-3.0), voir LICENSE. Copyright 2026 Lutarym
