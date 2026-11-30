// ═══════════════════════════════════════════════════════════════════
// VERSION D'ENTRAÎNEMENT (ajouté par outils/generer-demo.js — ne pas modifier dans demo/index.html)
// ═══════════════════════════════════════════════════════════════════
// Recale les dates des données fictives : la dernière journée de consultation devient « hier »,
// la mission en cours reste donc en cours quel que soit le jour de l'entraînement. Les dates de péremption ne bougent pas.
function recalerDatesDemo(data) {
  const derniere = data.consultations.map(c => c.date).filter(Boolean).sort().pop();
  const hier = new Date(); hier.setDate(hier.getDate() - 1);
  const jours = derniere ? Math.round((jourLocal(dateLocaleISO(hier)) - jourLocal(derniere)) / 86400000) : 0;
  const jour = s => { const d = jourLocal(s); d.setDate(d.getDate() + jours); return dateLocaleISO(d); };
  const instant = s => new Date(new Date(s).getTime() + jours * 86400000).toISOString();
  const CHAMPS_JOUR = ['date', 'debut', 'fin', 'echeance'], CHAMPS_INSTANT = ['createdAt', 'modifieLe'];
  const parcourir = o => {
    if (Array.isArray(o)) { o.forEach(parcourir); return; }
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && CHAMPS_JOUR.includes(k) && /^\d{4}-\d{2}-\d{2}$/.test(v)) o[k] = jour(v);
      else if (typeof v === 'string' && CHAMPS_INSTANT.includes(k) && !isNaN(new Date(v))) o[k] = instant(v);
      else if (v && typeof v === 'object') parcourir(v);
    }
  };
  parcourir(data);
  return data;
}

// Remplit la démo avec les données fictives (première ouverture, ou après « Remettre à zéro »)
async function installerDonneesDemo() {
  try { db && db.close(); } catch(e) {}
  await new Promise(res => {
    const r = indexedDB.deleteDatabase(DB_NAME);
    r.onsuccess = r.onerror = () => res();
    r.onblocked = () => setTimeout(res, 1500);
  });
  stockageDemo.clear();
  const rep = await fetch('demo_data.json', { cache: 'no-cache' });
  if (!rep.ok) throw new Error('Données d\'entraînement introuvables (demo_data.json) : ouvrez la démo une première fois avec une connexion');
  const data = recalerDatesDemo(await rep.json());
  await ouvrirDB();
  await chargerStockInitialPrecharge();   // même point de départ qu'une vraie tablette neuve : stock initial de la Mission 8
  for (const [cle, store] of [['consultations', 'consultations'], ['receptions', 'receptions'], ['sorties', 'sorties']])
    for (const r of data[cle] || []) { const c = { ...r }; delete c.id; await dbAdd(store, c); }
  for (const f of data.stockConfig || []) await dbPut('stock_config', f);
  for (const p of data.parametres || []) await setParam(p.cle, p.valeur);
  if (data.mission) stockageDemo.setItem('mission_active', JSON.stringify(data.mission));
  stockageDemo.setItem('role_appareil', 'tablette');
  if (data.dernierLieu) stockageDemo.setItem('dernier_lieu', data.dernierLieu);
  if (data.dernierMed1) stockageDemo.setItem('dernier_med1', data.dernierMed1);
  stockageDemo.setItem('nbConsultationsConnu', String((data.consultations || []).length));
  try { db.close(); } catch(e) {}
  db = null;
  stockageDemo.setItem('demo_installee', new Date().toISOString());
}

async function demarrerDemo() {
  if (!stockageDemo.getItem('demo_installee')) await installerDonneesDemo();
  await init();
}

// Exercice du lundi matin : un fichier « envoyé par la pharmacienne », construit à partir des données actuelles de la démo,
// avec deux réceptions et un seuil de stock modifié, comme si elle avait travaillé pendant le week-end
async function fichierPharmacieDemo() {
  const data = JSON.parse(await (await genererBlobJSON()).text());
  const t = Date.now(), iso = ms => new Date(t - ms).toISOString(), auj = dateAujourdhui();
  data.provenance = { role: 'pharmacie', libelle: libelleRole('pharmacie') };
  data.base = { role: 'tablette', exportedAt: stockageDemo.getItem('dernierExport') || iso(120000), le: iso(90000) };
  data.exportedAt = iso(0);
  data.receptions.push(
    { date: auj, fournisseur: 'Don privé', molecule: 'PARACETAMOL — 500 mg — cpr', datePeremption: '2028-09-01', lot: 'Exp. 09/2028', quantite: 500, nomCommercial: '', createdAt: iso(60000) },
    { date: auj, fournisseur: 'Don privé', molecule: 'AMOXICILLINE — 500 mg — gélule', datePeremption: '2028-06-01', lot: 'Exp. 06/2028', quantite: 300, nomCommercial: '', createdAt: iso(50000) });
  const fiche = data.stockConfig.find(f => f.molecule === 'AMOXICILLINE — 500 mg — gélule');
  if (fiche) { fiche.stockMinimal = 400; fiche.stockConfort = 800; }
  telechargerBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), `Pakbeng_DEMO_pharmacie_${horodatageFichier()}.json`);
  await confirmer('Le fichier « Pakbeng_DEMO_pharmacie_… » est dans vos téléchargements, comme s\'il venait du Drive partagé.\n\n' +
    'Exercice : accueil → « Stock · Stats · Config · Export » → « 🔁 Reprendre les données d\'une sauvegarde », puis choisissez ce fichier.\n\n' +
    'Ensuite, vérifiez dans le stock : +500 paracétamol 500 mg et +300 amoxicilline 500 mg (seuil minimal passé à 400).',
    { titre: '📥 Fichier de la pharmacienne reçu', ok: 'Compris', annuler: false });
}

// ── Tutos vidéo (fichiers demo/tutos/*.mp4, produits par outils/tutos/) ──
// Ils ne sont pas gardés pour le hors ligne : on s'entraîne avant le départ, avec une connexion.
const TUTOS_DEMO = [
  { id: 'consultation', titre: 'Une consultation complète', duree: '2 min' },
  { id: 'sauvegarde', titre: 'Chaque soir (et le vendredi) : sauvegarder', duree: '1 min' },
  { id: 'lundi', titre: 'Le lundi matin : reprendre le fichier de la pharmacienne', duree: '1 min' },
];

function fenetreTuto() {
  let f = document.getElementById('tutoFenetre');
  if (!f) {
    f = document.createElement('div');
    f.id = 'tutoFenetre';
    f.innerHTML = '<div class="tuto-boite"><div class="tuto-entete"><span id="tutoTitre"></span>' +
      '<button class="tuto-fermer" onclick="fermerTuto()">✕ Fermer</button></div><div id="tutoCorps"></div></div>';
    f.addEventListener('click', e => { if (e.target === f) fermerTuto(); });
    document.body.appendChild(f);
  }
  f.style.display = 'flex';
  return f;
}

function fermerTuto() {
  const f = document.getElementById('tutoFenetre');
  if (!f) return;
  const v = f.querySelector('video'); if (v) v.pause();
  f.style.display = 'none';
  document.getElementById('tutoCorps').innerHTML = '';
}

function listeTutos() {
  fenetreTuto();
  document.getElementById('tutoTitre').textContent = '🎬 Tutos vidéo';
  document.getElementById('tutoCorps').innerHTML =
    '<p class="tuto-texte">De courtes vidéos, sans son, qui montrent les gestes de chaque semaine sur cette version d\'entraînement.</p>' +
    TUTOS_DEMO.map(t => `<button class="tuto-choix" onclick="ouvrirTuto('${t.id}')">▶ ${esc(t.titre)} <span>${t.duree}</span></button>`).join('');
}

function ouvrirTuto(id) {
  const t = TUTOS_DEMO.find(x => x.id === id);
  if (!t) return;
  fenetreTuto();
  document.getElementById('tutoTitre').textContent = '🎬 ' + t.titre;
  const corps = document.getElementById('tutoCorps');
  const retour = '<button class="tuto-choix" onclick="listeTutos()">← Tous les tutos</button>';
  if (navigator.onLine === false) {
    corps.innerHTML = '<p class="tuto-texte">📶 Pas de connexion : les tutos vidéo ne sont disponibles qu\'avec internet.</p>' + retour;
    return;
  }
  corps.innerHTML = `<video class="tuto-video" controls autoplay playsinline preload="metadata" src="tutos/${id}.mp4"></video>` + retour;
  corps.querySelector('video').addEventListener('error', () => {
    corps.innerHTML = '<p class="tuto-texte">📶 La vidéo ne se charge pas. Vérifiez la connexion internet, ' +
      `ou <a href="tutos/${id}.mp4" target="_blank" rel="noopener">ouvrez-la à part</a>.</p>` + retour;
  });
}

async function menuEntrainement() {
  const r = await demanderChamps('🎓 Version d\'entraînement', [{ label: 'Que voulez-vous faire ?', valeur: 'pharmacie', options: [
    ['pharmacie', 'Fichier de la pharmacienne (lundi)'],
    ['tutos', 'Voir les tutos vidéo'],
    ['zero', 'Remettre à zéro']] }],
    { ok: 'Continuer', annuler: 'Retour', message: 'Toutes les fonctions de l\'application sont disponibles, avec des patients et un stock fictifs. Rien de ce que vous faites ici ne touche la vraie application ni la tablette du dispensaire.' });
  if (r === null) return;
  if (r[0] === 'pharmacie') return fichierPharmacieDemo();
  if (r[0] === 'tutos') return listeTutos();
  if (!(await confirmer('Toutes vos saisies d\'entraînement seront effacées et les données fictives de départ remises en place.',
    { titre: 'Remettre l\'entraînement à zéro ?', ok: 'Remettre à zéro', danger: true }))) return;
  stockageDemo.removeItem('demo_installee');
  location.reload();
}
