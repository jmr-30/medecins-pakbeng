// Outils communs aux tutos vidéo : serveur local, cadre de tournage (cadre.html), point de toucher, cadres, sous-titres,
// tournage (images envoyées par Chromium) et montage (ffmpeg). Voir LISEZMOI.md.
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const DEPOT = process.env.DEPOT || path.resolve(__dirname, '..', '..');
// Les vidéos vont dans demo/tutos/ : la version d'entraînement les propose (menu « Entraînement » et boutons « ▶ Tuto vidéo »)
const TMP = path.join(__dirname, 'tmp'), VIDEOS = path.join(DEPOT, 'demo', 'tutos');
const { chromium } = require(DEPOT + '/tests/node_modules/playwright');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json', '.mp4': 'video/mp4' };
const E = 0.85, OX = 20, OY = 16, Z = 1.5;   // l'app (800 px) réduite à 85 % dans un cadre 720 × 1280 agrandi 1,5 fois → vidéo 1080 × 1920

// nomTuto : nom court, qui est aussi celui de la vidéo (demo/tutos/<nomTuto>.mp4, liste TUTOS_DEMO de outils/demo-demarrage.js)
async function demarrer(nomTuto) {
  const fichierVideo = nomTuto + '.mp4';
  const ESSAI = !!process.env.ESSAI;
  const SORTIE = path.join(TMP, 'images-' + nomTuto);
  fs.mkdirSync(TMP, { recursive: true });
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    let f = u === '/cadre.html' ? path.join(__dirname, 'cadre.html') : path.join(DEPOT, u);
    if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(d); } });
  }).listen(0);
  const URL = `http://localhost:${srv.address().port}/`;
  const chemin = process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const b = await chromium.launch({ executablePath: chemin,
    args: ['--lang=fr-FR'], env: { ...process.env, LANG: 'fr_FR.UTF-8', LANGUAGE: 'fr_FR:fr' } });
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, hasTouch: true });

  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto(URL + 'cadre.html');
  await pg.evaluate(u => { document.getElementById('ecran').src = u; }, URL + 'demo/');
  await pg.waitForTimeout(4500);
  const app = pg.frameLocator('#ecran');
  const cadreApp = () => pg.frames().find(f => f.url().includes('/demo/'));
  // Le plein écran du navigateur cacherait les sous-titres : l'écran « Montrer au patient » reste dans le cadre
  await cadreApp().evaluate(() => { Element.prototype.requestFullscreen = undefined; });

  const images = []; let cdp, n = 0, captures = 0;
  const attendre = ms => pg.waitForTimeout(ms);
  const o = {
    URL, ctx, pg, app, cadreApp, attendre, ESSAI,
    photo: async nom => { if (ESSAI) await pg.screenshot({ path: path.join(TMP, `essai-${nomTuto}-${String(++captures).padStart(2, '0')}-${nom}.jpg`), type: 'jpeg', quality: 85 }); },
    legende: html => pg.evaluate(h => legende(h), html),
    carton: html => pg.evaluate(h => carton(h), html),
    // Encadre un élément de l'app (id du cadre : 'cadre1' jaune, 'cadre2' rouge) ; null pour l'enlever
    cadre: async (loc, id = 'cadre1') => pg.evaluate(([r, id]) => cadre(id, r, !!r), [loc ? await loc.boundingBox() : null, id]),
    defiler: async (loc, bloc = 'center') => { await loc.evaluate((el, b) => el.scrollIntoView({ behavior: 'smooth', block: b }), bloc); await attendre(900); },
    // Toucher : défilement doux si besoin, point jaune, appui, clic
    toucher: async (loc, { avant = 700, apres = 500, defiler = true } = {}) => {
      if (defiler) {
        const visible = await loc.evaluate(el => { const r = el.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 40; });
        if (!visible) await o.defiler(loc);
      }
      const bb = await loc.boundingBox();
      await pg.evaluate(([x, y]) => doigt(x, y, 'on'), [bb.x + bb.width / 2, bb.y + bb.height / 2]); await attendre(avant);
      await pg.evaluate(() => doigt(null, null, 'on appui')); await attendre(150);
      await loc.click();
      await attendre(200); await pg.evaluate(() => doigt(null, null, '')); await attendre(apres);
    },
    taper: async (loc, texte, delai = 130) => { await o.toucher(loc, { avant: 500, apres: 150 }); await loc.pressSequentially(texte, { delay: delai }); },
    tourner: async () => {
      if (ESSAI) return;
      fs.rmSync(SORTIE, { recursive: true, force: true }); fs.mkdirSync(SORTIE);
      cdp = await ctx.newCDPSession(pg);
      cdp.on('Page.screencastFrame', async f => {
        const nom = `f${String(++n).padStart(5, '0')}.jpg`;
        fs.writeFileSync(path.join(SORTIE, nom), Buffer.from(f.data, 'base64'));
        images.push({ nom, t: f.metadata.timestamp });
        try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {}
      });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920 });
    },
    finir: async () => {
      if (!ESSAI) {
        const fin = Date.now() / 1000; await cdp.send('Page.stopScreencast');
        const tFin = Math.max(fin, images[images.length - 1].t + 0.5);
        const lignes = images.map((im, i) => `file '${im.nom}'\nduration ${((i + 1 < images.length ? images[i + 1].t : tFin) - im.t).toFixed(3)}`);
        lignes.push(`file '${images[images.length - 1].nom}'`);
        fs.writeFileSync(path.join(SORTIE, 'liste.txt'), lignes.join('\n') + '\n');
        // Montage : chaque image dure jusqu'à la suivante, puis 30 images/s en H.264
        fs.mkdirSync(VIDEOS, { recursive: true });
        const tmp = path.join(VIDEOS, 'en-cours-' + fichierVideo), mp4 = path.join(VIDEOS, fichierVideo);
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'liste.txt', '-vf', 'fps=30,format=yuv420p',
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-movflags', '+faststart', tmp], { cwd: SORTIE, stdio: 'inherit' });
        fs.renameSync(tmp, mp4);
        fs.rmSync(SORTIE, { recursive: true, force: true });
        console.log(`${fichierVideo} : ${(tFin - images[0].t).toFixed(0)} s, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} Mo → ${mp4}`);
      } else console.log(`${captures} captures d'essai dans ${TMP}`);
      await b.close(); srv.close();
    },
  };
  return o;
}
module.exports = { demarrer, E, OX, OY, Z };
