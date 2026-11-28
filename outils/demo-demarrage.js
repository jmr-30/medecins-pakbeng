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

async function menuEntrainement() {
  const r = await demanderChamps('🎓 Version d\'entraînement', [{ label: 'Que voulez-vous faire ?', valeur: 'pharmacie', options: [
    ['pharmacie', 'Fichier de la pharmacienne (lundi)'],
    ['zero', 'Remettre à zéro']] }],
    { ok: 'Continuer', annuler: 'Retour', message: 'Toutes les fonctions de l\'application sont disponibles, avec des patients et un stock fictifs. Rien de ce que vous faites ici ne touche la vraie application ni la tablette du dispensaire.' });
  if (r === null) return;
  if (r[0] === 'pharmacie') return fichierPharmacieDemo();
  if (!(await confirmer('Toutes vos saisies d\'entraînement seront effacées et les données fictives de départ remises en place.',
    { titre: 'Remettre l\'entraînement à zéro ?', ok: 'Remettre à zéro', danger: true }))) return;
  stockageDemo.removeItem('demo_installee');
  location.reload();
}
