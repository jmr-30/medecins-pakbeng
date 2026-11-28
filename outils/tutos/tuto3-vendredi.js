// Tuto vidéo n° 3 — « Le vendredi soir : envoyer la sauvegarde dans le Drive »
// La tablette Android est simulée : pas de dossier de sauvegarde automatique, menu de partage disponible.
// Usage (dans outils/tutos) : node tuto3-vendredi.js  (ESSAI=1 pour quelques captures seulement)
const { demarrer } = require('./commun');

(async () => {
  const t = await demarrer('vendredi', 'Tuto3_vendredi_envoyer_sauvegarde.mp4');
  const { app, cadreApp, attendre, photo, legende, carton, cadre, defiler, toucher } = t;

  // Comme sur une tablette Android : pas de dossier de sauvegarde, menu de partage ; le partage se termine quand le carton a été lu
  await cadreApp().evaluate(() => {
    for (const o of [window, Window.prototype]) { delete o.showDirectoryPicker; delete o.showSaveFilePicker; }
    navigator.canShare = () => true;
    navigator.share = () => new Promise(r => { window.__finPartage = r; });
  });

  await carton(`<div class="petit">🎓 Tuto · Le vendredi soir</div>
    <div class="grand">Envoyer la sauvegarde de la semaine</div>
    <div class="sous">Le vendredi soir, on envoie les données<br>de la tablette dans le Drive partagé.<br>La pharmacienne les reprend le week-end.</div>`);
  await t.tourner();
  await attendre(6000); await photo('carton');
  await carton(''); await attendre(500);

  // Accueil → Paramètres
  await legende('Depuis l\'accueil, touchez<br><b>« Stock · Stats · Config · Export »</b>…');
  await attendre(2500);
  await toucher(app.getByRole('button', { name: /Stock · Stats · Config/ }));
  await attendre(400);
  await legende('… puis <b>« Paramètres »</b>.');
  await attendre(1200);
  await toucher(app.locator('.nav-card-label', { hasText: 'Paramètres' }));
  await attendre(700);

  // Protection des données → Partager
  const carte = app.locator('.form-section', { has: app.locator('#etatProtection') });
  const bouton = app.getByRole('button', { name: /Partager une sauvegarde maintenant/ });
  await defiler(bouton, 'center');
  await cadre(carte);
  await legende('Dans la carte <b>« 🛡️ Protection des données »</b>…');
  await attendre(3000); await photo('protection');
  await cadre(bouton);
  await legende('… touchez<br><b>« 📤 Partager une sauvegarde maintenant »</b>.');
  await attendre(3000); await photo('bouton');
  await cadre(null);
  await toucher(bouton, { defiler: false });
  await attendre(600);

  // Menu de partage Android (non filmable ici)
  await carton(`<div class="petit">📤 Le menu de partage d'Android s'ouvre</div>
    <div class="liste" style="margin-top:30px">1. Choisissez <b>Drive</b><br>
    2. Choisissez le dossier partagé<br>&nbsp;&nbsp;&nbsp;&nbsp;<b>MedecinsPakbeng</b><br>
    3. Touchez <b>Enregistrer</b></div>
    <div class="sous" style="margin-top:30px">Le fichier s'appelle</div>
    <div class="fichier">Pakbeng_tablette_…json</div>
    <div class="sous" style="font-size:23px;opacity:.9;margin-top:10px">C'est lui que la pharmacienne reprendra.<br>Pas de réseau ? Drive l'enverra au retour du wifi.</div>`);
  await attendre(9000); await photo('partage');
  await cadreApp().evaluate(() => window.__finPartage && window.__finPartage());
  await carton(''); await attendre(700);

  // C'est fait
  await legende('✅ <b>« Sauvegarde partagée »</b> : c\'est fait.');
  await attendre(1200); await photo('partagee');
  const derniere = app.locator('#etatProtection > div').last();
  await defiler(derniere, 'center');
  await cadre(derniere);
  await legende('La date de la <b>dernière sauvegarde</b><br>est mise à jour.');
  await attendre(3500); await photo('derniere');
  await cadre(null);

  // Retour à l'accueil
  await legende('Sur l\'accueil aussi :<br><b>« Vous êtes à jour ✓ »</b>.');
  await toucher(app.getByRole('button', { name: /Accueil/ }), { defiler: false });
  await attendre(700);
  const rappel = app.locator('#exportReminder');
  await defiler(rappel, 'center');
  await cadre(rappel);
  await attendre(3500); await photo('accueil');
  await cadre(null);

  await carton(`<div class="petit">À retenir</div>
    <div class="liste">📅 Chaque <b>vendredi soir</b><br>
    ⚙️ Paramètres → <b>📤 Partager</b><br>
    ☁️ Drive → <b>MedecinsPakbeng</b> → Enregistrer<br>
    ✅ Vérifier « Sauvegarde partagée »</div>
    <div class="sous" style="margin-top:40px;font-size:24px">Lundi matin : reprendre le fichier<br>de la pharmacienne (tuto « Le lundi matin »).</div>`);
  await attendre(8000); await photo('fin');
  await t.finir();
})();
