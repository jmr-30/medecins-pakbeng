// Villages (nov. 2026) : les 40 anciens villages sont remplacés par les 20 villages retenus par les médecins.
// Appareil déjà installé : liste remplacée une seule fois, anciens noms renommés dans les consultations, villages ajoutés à la main gardés.
// Ancienne sauvegarde : convertie à la reprise comme à la restauration.
const { chromium } = require('playwright');
const R = require('./_relais');
(async () => {
  const b = await chromium.launch(R.cr({}));
  // Un appareil « d'avant » : ancienne liste + un village ajouté à la main, consultations avec d'anciens noms
  const ancien = await R.appareil(b, 'tablette');
  console.log('Nouvelle liste :', await ancien.evaluate(() => REF.lieux.length + ' lieux, en tête : ' + REF.lieux[0]));
  await ancien.evaluate(async () => {
    await setParam('lieux', ['Dispensaire Pakbeng', ...LIEUX_V2, 'Ban Perso']);
    const c = (nom, lieu, habitation, i) => ({ date: dateAujourdhui(), nom, prenom: 'Test', lieu, habitation, medecin1: 'Dr. Martin', createdAt: '2026-11-0' + i + 'T08:00:00.000Z' });
    await dbAdd('consultations', c('UN', 'Dispensaire Pakbeng', 'Chomphou', 1));
    await dbAdd('consultations', c('DEUX', 'Donkham', 'Houy Por', 2));
    await dbAdd('consultations', c('TROIS', 'Houayka', 'Houayxaeng', 3));
    localStorage.setItem('dernier_lieu', 'Donkham');
    localStorage.removeItem('lieux_villages_v3');
  });
  await R.sauver(ancien, 'ancien.json');
  const etat = p => p.evaluate(async () => {
    const lieux = await getParam('lieux', REF.lieux);
    const cs = (await dbGetAll('consultations')).filter(c => ['UN', 'DEUX', 'TROIS'].includes(c.nom)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { nouveauxEnTete: REF.lieux.every((l, i) => lieux[i] === l), suite: lieux.slice(REF.lieux.length).join(', '),
      consultations: cs.map(c => `${c.nom} ${c.lieu} / ${c.habitation}`).join(' ; '), dernierLieu: localStorage.getItem('dernier_lieu') };
  });
  // Mise à jour au démarrage
  await ancien.reload(); await ancien.waitForTimeout(2500);
  console.log('Après mise à jour :', JSON.stringify(await etat(ancien)));
  await ancien.evaluate(async () => setParam('lieux', [...await getParam('lieux', []), 'Ban Ajouté Après']));
  await ancien.reload(); await ancien.waitForTimeout(2500);
  console.log('Redémarrage suivant, liste inchangée :', (await etat(ancien)).suite);
  // Ancienne sauvegarde reprise sur un appareil à jour
  const ph = await R.appareil(b, 'pharmacie');
  await R.reprendre(ph, 'ancien.json');
  console.log('Reprise d\'une ancienne sauvegarde :', JSON.stringify(await etat(ph)));
  // Ancienne sauvegarde restaurée sur un appareil vide
  const neuf = await R.appareil(b, 'autre');
  await (await neuf.$('#importJSONFile')).setInputFiles(R.chemin('ancien.json')); await neuf.waitForTimeout(3000);
  const r = await etat(neuf);
  console.log('Restauration d\'une ancienne sauvegarde :', r.consultations, '| liste :', r.nouveauxEnTete, r.suite);
  await b.close();
})().catch(e => { console.error('ECHEC', e); process.exit(1); });
