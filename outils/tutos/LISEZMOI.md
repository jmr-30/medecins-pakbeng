# Tutos vidéo pour les médecins

Courtes vidéos en portrait (1080 × 1920, sous-titrées, sans son), filmées automatiquement sur la **version d'entraînement** (`demo/`). Un point jaune montre chaque toucher ; des cadres jaunes (ou rouges pour une mise en garde) désignent ce qu'il faut regarder.

| Script | Vidéo produite | Durée |
|---|---|---|
| `tuto1-lundi.js` | `demo/tutos/lundi.mp4` | ≈ 1 min 10 |
| `tuto2-consultation.js` | `demo/tutos/consultation.mp4` | ≈ 2 min 10 |
| `tuto3-sauvegarde.js` | `demo/tutos/sauvegarde.mp4` | ≈ 40 s |

Les vidéos sont publiées avec la version d'entraînement, qui les propose : menu « 🎓 Entraînement » → « Voir les tutos vidéo », et boutons « ▶ Tuto vidéo » (consultation, « Reprendre les données », carte « Protection des données »). La liste des tutos de la démo est `TUTOS_DEMO`, dans `outils/demo-demarrage.js` : un nouveau tuto s'y ajoute, avec le même nom court que sa vidéo. Les vidéos ne sont pas gardées pour le hors ligne (sans connexion, la démo affiche un message).

## Refaire une vidéo
Après une modification de l'app (ou de la démo) : régénérer d'abord la démo (`node outils/generer-demo.js`), puis, dans `outils/tutos/` :

```
node tuto1-lundi.js                 # tourne et monte la vidéo → demo/tutos/lundi.mp4
ESSAI=1 node tuto1-lundi.js         # seulement quelques captures des moments clés → tmp/
```

Prérequis : les dépendances des tests (`cd tests && npm install`, pour Playwright), Chromium (variable `CHROMIUM` si besoin) et `ffmpeg`. Le tournage se fait en temps réel (durée de la vidéo + quelques secondes). Ensuite : `node lancer-tout.js 47` dans `tests/`, et publier la vidéo avec `demo/`.

Le dossier `tmp/` (images de tournage, captures d'essai) n'est pas envoyé sur GitHub.

## Fonctionnement
- `cadre.html` : la page de tournage. L'app y tourne dans un cadre de 800 px de large (la tablette en portrait), réduit à 85 %, avec la bande de sous-titres dessous, le point de toucher, les cadres et les cartons (titre, explication, « À retenir »).
- `commun.js` : serveur local, lancement de Chromium en français, outils (`toucher`, `taper`, `defiler`, `cadre`, `legende`, `carton`, `photo`), tournage (images envoyées par Chromium à chaque changement d'écran) et montage avec ffmpeg.
- Les vidéos montrent la démo telle qu'elle est publiée, y compris ses boutons « ▶ Tuto vidéo » : régénérer la démo **avant** de tourner.
- Ce qui se passe hors de l'app (sélecteur de fichiers et menu de partage d'Android) n'est pas filmable : un carton l'explique. Pour « chaque soir » et le lundi, la tablette Android est simulée (pas de dossier de sauvegarde automatique, menu de partage disponible).
- Le plein écran du navigateur est désactivé pendant le tournage pour que « Montrer au patient » reste dans le cadre, avec les sous-titres.

## Si un script s'arrête
Un libellé de bouton ou un identifiant a changé dans l'app : adapter le script (les repères sont des libellés visibles ou des `id`), relancer avec `ESSAI=1` et regarder les captures, puis tourner. Penser aussi à mettre à jour les sous-titres qui citent ces libellés.
