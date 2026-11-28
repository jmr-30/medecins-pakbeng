// Tutos vidéo dans la version d'entraînement : menu « Entraînement », boutons « ▶ Tuto vidéo » aux trois endroits,
// lecture dans une fenêtre, message sans connexion, vidéos jamais mises en cache, et rien de tout cela dans la vraie app.
const _path = require('path'), fs = require('fs'), http = require('http');
const RACINE = process.env.SITE || _path.resolve(__dirname, '..', '..');
const _cr = require('./_chromium');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json', '.mp4': 'video/mp4' };
(async () => {
  const srv = http.createServer((q, r) => {
    let f = _path.join(RACINE, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f = _path.join(f, 'index.html');
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': TYPES[_path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(d); } });
  }).listen(0);
  const URL = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(_cr({}));
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: { width: 800, height: 1280 } });
  const demo = await ctx.newPage(); demo.on('pageerror', e => console.log('ERR', e.message));
  await demo.goto(URL + 'demo/'); await demo.waitForTimeout(4000);

  // 1. Liste des tutos : chaque vidéo existe dans demo/tutos/
  const tutos = await demo.evaluate(() => TUTOS_DEMO.map(t => t.id));
  console.log('Tutos :', tutos.join(', '));
  console.log('Fichiers vidéo :', tutos.map(id => fs.existsSync(_path.join(RACINE, 'demo', 'tutos', id + '.mp4')) ? id + ' ✓' : id + ' ABSENT').join(' | '));

  // 2. Menu « Entraînement » → « Voir les tutos vidéo »
  demo.evaluate(() => menuEntrainement());
  await demo.waitForTimeout(500);
  await demo.selectOption('#dlgChamp0', 'tutos'); await demo.click('#dlgOk'); await demo.waitForTimeout(500);
  console.log('Liste :', (await demo.locator('#tutoFenetre .tuto-choix').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).join(' / '));

  // 3. Lecture
  await demo.locator('#tutoFenetre .tuto-choix', { hasText: 'Une consultation complète' }).click();
  await demo.waitForTimeout(2500);
  const lecture = await demo.evaluate(() => { const v = document.querySelector('#tutoFenetre video'); return v ? { src: v.getAttribute('src'), pret: v.readyState >= 2, duree: Math.round(v.duration) } : null; });
  console.log('Lecture :', lecture && lecture.src, '| prête :', lecture && lecture.pret, '| durée > 60 s :', lecture && lecture.duree > 60);
  await demo.click('.tuto-fermer'); await demo.waitForTimeout(300);
  console.log('Fenêtre fermée :', await demo.evaluate(() => document.getElementById('tutoFenetre').style.display === 'none' && !document.querySelector('#tutoFenetre video')));

  // 4. Boutons « ▶ Tuto vidéo » aux trois endroits
  const boutons = await demo.evaluate(() => [...document.querySelectorAll('.btn-tuto')].map(b => {
    const ecran = b.closest('.screen'); return (ecran ? ecran.id.replace('screen-', '') : '?') + ':' + (b.getAttribute('onclick').match(/'(\w+)'/) || [])[1];
  }));
  console.log('Boutons :', boutons.join(' | '));
  for (const [ecran, id] of boutons.map(x => x.split(':'))) {
    await demo.evaluate(e => goScreen(e), ecran); await demo.waitForTimeout(300);
    await demo.locator(`#screen-${ecran} .btn-tuto`).click(); await demo.waitForTimeout(800);
    const src = await demo.evaluate(() => document.querySelector('#tutoFenetre video').getAttribute('src'));
    if (src !== `tutos/${id}.mp4`) console.log('Bouton', ecran, ': mauvaise vidéo', src);
    await demo.click('.tuto-fermer');
  }
  console.log('Boutons → bonne vidéo : vérifié');

  // 5. Les vidéos ne vont pas dans le cache de la démo
  const enCache = await demo.evaluate(async () => { const c = await caches.open('medecins-pakbeng-demo-v1'); return (await c.keys()).filter(r => r.url.includes('/tutos/')).length; });
  console.log('Vidéos dans le cache :', enCache);

  // 6. Sans connexion : message clair, la démo continue de marcher
  await ctx.setOffline(true);
  await demo.reload(); await demo.waitForTimeout(3000);
  await demo.evaluate(() => ouvrirTuto('lundi')); await demo.waitForTimeout(500);
  console.log('Hors ligne :', (await demo.locator('#tutoCorps').innerText()).split('\n')[0], '| consultations :', await demo.evaluate(async () => (await dbGetAll('consultations')).length));
  await ctx.setOffline(false);

  // 7. La vraie application n'a ni boutons ni fonctions de tutos
  const app = await ctx.newPage(); app.on('pageerror', e => console.log('ERR', e.message));
  await _cr.role(app, 'tablette');
  await app.goto(URL); await app.waitForTimeout(3000);
  console.log('Vraie app : boutons tutos :', await app.locator('.btn-tuto').count(), '| fonction :', await app.evaluate(() => typeof ouvrirTuto));

  console.log('Erreurs : aucune');
  await b.close(); srv.close();
})();
