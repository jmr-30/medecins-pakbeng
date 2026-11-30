// Tuto vidéo n° 3 — « Chaque soir (et le vendredi) : sauvegarder »
// La tablette Android est simulée : pas de dossier de sauvegarde automatique, menu de partage disponible.
// Usage (dans outils/tutos) : node tuto3-sauvegarde.js  (ESSAI=1 pour quelques captures seulement)
const { demarrer } = require('./commun');

(async () => {
  const t = await demarrer('sauvegarde');
  const { app, cadreApp, attendre, photo, legende, carton, cadre, defiler, toucher } = t;

  // Comme sur une tablette Android : pas de dossier de sauvegarde, menu de partage ; le partage se termine quand le carton a été lu.
  // Dernière sauvegarde : hier (le rappel de l'accueil demande de sauvegarder aujourd'hui)
  await cadreApp().evaluate(() => {
    for (const o of [window, Window.prototype]) { delete o.showDirectoryPicker; delete o.showSaveFilePicker; }
    navigator.canShare = () => true;
    navigator.share = () => new Promise(r => { window.__finPartage = r; });
    localStorage.setItem('demo_dernierExport', new Date(Date.now() - 86400000).toISOString());
    majRappelExport(); majBoutonDrive();
  });

  await carton(`<div class="petit">🎓 Tuto · Chaque soir</div>
    <div class="grand">Sauvegarder les données</div>
    <div class="sous">Chaque soir, on envoie les données<br>de la tablette dans le Drive partagé.<br>Le vendredi, c'est le même geste :<br>la pharmacienne reprend ce fichier le week-end.</div>`);
  await t.tourner();
  await attendre(7000); await photo('carton');
  await carton(''); await attendre(500);

  // Accueil : le rappel et le bouton
  const rappel = app.locator('#exportReminder');
  const bouton = rappel.getByRole('button', { name: 'Sauvegarder' });
  await defiler(rappel, 'center');
  await cadre(rappel);
  await legende('Sur l\'<b>accueil</b>, la carte<br><b>« Sauvegarder les données »</b> rappelle<br>la date de la dernière sauvegarde.');
  await attendre(4000); await photo('rappel');
  await cadre(bouton);
  await legende('Le soir, touchez <b>« Sauvegarder »</b>.');
  await attendre(2500); await photo('bouton');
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
    <div class="sous" style="font-size:23px;opacity:.9;margin-top:10px">Celui du vendredi soir, la pharmacienne le reprendra.<br>Pas de réseau ? Drive l'enverra au retour du wifi.</div>`);
  await attendre(9000); await photo('partage');
  await cadreApp().evaluate(() => window.__finPartage && window.__finPartage());
  await carton(''); await attendre(700);

  // C'est fait
  await legende('✅ <b>« Sauvegarde partagée »</b> : c\'est fait.');
  await attendre(1500); await photo('partagee');
  await cadre(rappel);
  await legende('Sur l\'accueil :<br><b>« Vous êtes à jour ✓ »</b>.');
  await attendre(3500); await photo('accueil');
  await cadre(null);

  await carton(`<div class="petit">À retenir</div>
    <div class="liste">🌙 <b>Chaque soir</b>, vendredi compris<br>
    🏠 Accueil → <b>💾 Sauvegarder</b><br>
    ☁️ Drive → <b>MedecinsPakbeng</b> → Enregistrer<br>
    ✅ Vérifier « Vous êtes à jour ✓ »</div>
    <div class="sous" style="margin-top:40px;font-size:24px">Lundi matin : reprendre le fichier<br>de la pharmacienne (tuto « Le lundi matin »).</div>`);
  await attendre(8000); await photo('fin');
  await t.finir();
})();
