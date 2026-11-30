// Version d'entraînement (dossier demo/) : données chargées toutes seules, complètement séparée de la vraie application
// ouverte sur le même appareil, exercice de la pharmacienne, remise à zéro, refus croisés des sauvegardes, hors ligne.
const _path = require('path'), fs = require('fs'), http = require('http');
const RACINE = process.env.SITE || _path.resolve(__dirname, '..', '..');
const DEMO = process.env.DEMO || _path.resolve(__dirname, '..', '..', 'demo', 'demo_data.json');
const _cr = require('./_chromium');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json' };
(async () => {
  if (!fs.existsSync(_path.join(RACINE, 'demo', 'index.html'))) { console.log('Version d\'entraînement absente (lancer node outils/generer-demo.js)'); process.exit(1); }
  const srv = http.createServer((q, r) => {
    let f = _path.join(RACINE, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(_path.sep) || f.endsWith('/')) f = _path.join(f, 'index.html');
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': TYPES[_path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(d); } });
  }).listen(0);
  const URL = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(_cr({}));
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: { width: 800, height: 1280 } });
  const ouvrir = async (adresse, role) => {
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
    if (role) await _cr.role(p, role);
    await p.goto(adresse); await p.waitForTimeout(3000);
    await p.evaluate(() => { window.__autoValider = true; window.__fichiers = [];
      telechargerBlob = (blob, nom) => window.__fichiers.push({ nom, blob }); });
    return p;
  };
  const etat = p => p.evaluate(async () => {
    const m = (() => { try { return getMissionActive(); } catch(e) { return null; } })();
    return { c: (await dbGetAll('consultations')).length, r: (await dbGetAll('receptions')).length, s: (await dbGetAll('sorties')).length,
      m: m ? m.numero : '', enCours: m ? missionEstEnCours(m) : false, role: roleAppareil() };
  });

  // 1. Vraie application installée et remplie sur l'appareil (comme chez un médecin qui a aussi la vraie app)
  const app = await ouvrir(URL, 'pharmacie');
  await (await app.$('#importJSONFile')).setInputFiles(DEMO); await app.waitForTimeout(3000);
  await app.evaluate(async () => { const c = (await dbGetAll('consultations'))[0]; c.nom = 'VRAIPATIENT'; await dbPut('consultations', c); });
  const avantApp = await etat(app);
  console.log('Vraie app avant :', JSON.stringify(avantApp));

  // 2. Première ouverture de la démo : tout est prêt, sans question
  const demo = await ouvrir(URL + 'demo/');
  console.log('Démo, tout premier affichage :', JSON.stringify(await etat(demo)));
  await demo.reload(); await demo.waitForTimeout(3000);
  await demo.evaluate(() => { window.__autoValider = true; window.__fichiers = []; telechargerBlob = (blob, nom) => window.__fichiers.push({ nom, blob }); });
  const e1 = await etat(demo);
  console.log('Démo, première ouverture :', JSON.stringify(e1));
  console.log('Démo, apparence :', await demo.title(), '|', await demo.textContent('#btnEntrainement'),
    '| écran mission bloquant :', await demo.evaluate(() => document.getElementById('screen-mission').classList.contains('active')));
  console.log('Démo, dernière consultation hier :', await demo.evaluate(async () => {
    const h = new Date(); h.setDate(h.getDate() - 1);
    return (await dbGetAll('consultations')).map(c => c.date).sort().pop() === dateLocaleISO(h); }));
  console.log('Démo, VRAIPATIENT visible :', await demo.evaluate(async () => (await dbGetAll('consultations')).some(c => c.nom === 'VRAIPATIENT')));
  console.log('Démo, service worker :', await demo.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? new URL(r.scope).pathname : 'aucun'; }),
    '| manifeste :', await demo.evaluate(async () => { const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(); return m.short_name + ' / ' + m.icons[0].src; }));

  // 3. Saisies dans la démo : la vraie application n'en voit rien
  await demo.evaluate(async () => { const c = { ...(await dbGetAll('consultations'))[0], nom: 'ENTRAINEMENT', createdAt: new Date().toISOString() }; delete c.id; await dbAdd('consultations', c); });
  await app.reload(); await app.waitForTimeout(3000);
  const apresApp = await etat(app);
  console.log('Vraie app après saisie dans la démo : identique :', JSON.stringify(apresApp) === JSON.stringify(avantApp),
    '| ENTRAINEMENT visible :', await app.evaluate(async () => (await dbGetAll('consultations')).some(c => c.nom === 'ENTRAINEMENT')),
    '| rôles séparés :', await app.evaluate(() => localStorage.getItem('role_appareil') + ' / ' + localStorage.getItem('demo_role_appareil')));
  console.log('Caches :', JSON.stringify((await app.evaluate(async () => (await caches.keys()).sort()))));

  // 4. Sauvegarde de la démo : nommée DEMO, marquée, refusée par la vraie app ; une vraie sauvegarde est refusée par la démo
  await demo.evaluate(() => { window.__autoValider = true; window.__fichiers = []; telechargerBlob = (blob, nom) => window.__fichiers.push({ nom, blob }); });
  const sauvDemo = await demo.evaluate(async () => { const t = await (await genererBlobJSON()).text(); return { nom: nomFichierJSON(), texte: t }; });
  console.log('Sauvegarde démo :', sauvDemo.nom.replace(/_\d{4}-\d{2}-\d{2}_\d{2}h\d{2}/, '_DATE'), '| marquée :', JSON.parse(sauvDemo.texte).demo === true);
  const sauvApp = await app.evaluate(async () => (await genererBlobJSON()).text());
  console.log('Vraie app, fichier démo :', JSON.stringify(await app.evaluate(t => controlerSauvegarde(JSON.parse(t)), sauvDemo.texte)));
  console.log('Démo, vraie sauvegarde :', JSON.stringify(await demo.evaluate(t => controlerSauvegarde(JSON.parse(t)), sauvApp)));
  await app.evaluate(() => { window.__autoValider = true; });
  await (await app.$('#importJSONFile')).setInputFiles({ name: 'Pakbeng_DEMO_tablette.json', mimeType: 'application/json', buffer: Buffer.from(sauvDemo.texte) });
  await app.waitForTimeout(1500);
  console.log('Vraie app, restaurer un fichier démo : inchangée :', JSON.stringify(await etat(app)) === JSON.stringify(avantApp));

  // 5. Exercice du lundi : fichier de la pharmacienne, repris dans la démo
  await demo.evaluate(() => menuEntrainement()); await demo.waitForTimeout(1500);
  const fPharma = await demo.evaluate(async () => { const f = window.__fichiers.pop(); return { nom: f.nom, texte: await f.blob.text() }; });
  console.log('Fichier pharmacienne :', fPharma.nom.replace(/_\d{4}-\d{2}-\d{2}_\d{2}h\d{2}/, '_DATE'), '| provenance :', JSON.parse(fPharma.texte).provenance.libelle);
  await demo.evaluate(t => reprendreSauvegarde(null, new File([t], 'Pakbeng_DEMO_pharmacie.json')), fPharma.texte).catch(() => {});
  await demo.waitForTimeout(4000);
  await demo.evaluate(() => { window.__autoValider = true; window.__fichiers = []; telechargerBlob = (blob, nom) => window.__fichiers.push({ nom, blob }); });
  console.log('Démo après reprise :', JSON.stringify(await etat(demo)), '| seuil amoxicilline :',
    await demo.evaluate(async () => (await dbGetAll('stock_config')).find(f => f.molecule === 'AMOXICILLINE — 500 mg — gélule').stockMinimal),
    '| saisie d\'entraînement gardée :', await demo.evaluate(async () => (await dbGetAll('consultations')).some(c => c.nom === 'ENTRAINEMENT')));

  // 6. Remise à zéro de l'entraînement
  await demo.evaluate(() => { __autoValider = false; });
  demo.evaluate(() => menuEntrainement());
  await demo.waitForTimeout(500);
  await demo.selectOption('#dlgChamp0', 'zero'); await demo.click('#dlgOk'); await demo.waitForTimeout(500); await demo.click('#dlgOk');
  await demo.waitForTimeout(4000);
  console.log('Démo après remise à zéro :', JSON.stringify(await etat(demo)), '| ENTRAINEMENT effacé :', await demo.evaluate(async () => !(await dbGetAll('consultations')).some(c => c.nom === 'ENTRAINEMENT')));
  await app.reload(); await app.waitForTimeout(3000);
  console.log('Vraie app après remise à zéro de la démo : identique :', JSON.stringify(await etat(app)) === JSON.stringify(avantApp));

  // 7. Hors ligne
  await ctx.setOffline(true);
  await demo.reload(); await demo.waitForTimeout(3000);
  console.log('Démo hors ligne :', JSON.stringify(await etat(demo)), '| Excel :', await demo.evaluate(() => chargerXLSX()));
  await app.reload(); await app.waitForTimeout(3000);
  console.log('Vraie app hors ligne :', await app.title(), '|', (await etat(app)).c, 'consultations');
  await ctx.setOffline(false);

  // 8. Démo publiée seule, sur son propre site (https://pakbeng-entrainement.github.io/) : le dossier demo/ servi à la racine
  //    d'une autre adresse (autre port = autre origine) doit tout trouver chez lui, y compris hors ligne
  const cfg = fs.existsSync(_path.join(RACINE, '_config.yml')) ? fs.readFileSync(_path.join(RACINE, '_config.yml'), 'utf8') : '';
  console.log('Site de l\'application : demo/ exclu :', /^exclude:[\s\S]*^\s+-\s+demo\s*$/m.test(cfg),
    '| renvois vers ../ dans la démo :', ['index.html', 'sw.js', 'manifest.webmanifest'].filter(f => fs.readFileSync(_path.join(RACINE, 'demo', f), 'utf8').includes('../')).length);
  const RDEMO = _path.join(RACINE, 'demo');
  const srv2 = http.createServer((q, r) => {
    let f = _path.join(RDEMO, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(_path.sep) || f.endsWith('/')) f = _path.join(f, 'index.html');
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': TYPES[_path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(d); } });
  }).listen(0);
  const ctx2 = await b.newContext({ locale: 'fr-FR', viewport: { width: 800, height: 1280 } });
  const seule = await ctx2.newPage(); seule.on('pageerror', e => console.log('ERR', e.message));
  const absents = []; seule.on('response', r => { if (r.status() === 404) absents.push(new URL(r.url()).pathname); });
  await seule.goto(`http://127.0.0.1:${srv2.address().port}/`); await seule.waitForTimeout(3000);
  await seule.reload(); await seule.waitForTimeout(3000);
  console.log('Démo seule, à la racine :', JSON.stringify(await etat(seule)), '| fichiers introuvables :', absents.length ? absents.join(', ') : 'aucun',
    '| service worker :', await seule.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? new URL(r.scope).pathname : 'aucun'; }));
  await ctx2.setOffline(true);
  await seule.reload(); await seule.waitForTimeout(3000);
  console.log('Démo seule hors ligne :', JSON.stringify(await etat(seule)), '| Excel :', await seule.evaluate(() => chargerXLSX()));
  await ctx2.close(); srv2.close();

  console.log('Erreurs : aucune');
  await b.close(); srv.close();
})();
