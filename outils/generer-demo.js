// Génère la version d'ENTRAÎNEMENT de l'application (dossier demo/) à partir de index.html.
// Usage (depuis la racine du dépôt) : node outils/generer-demo.js
//
// La démo contient TOUTES les fonctions de l'application. Seules différences :
//  – ses données sont rangées à part (base « sabaideo_demo », préférences préfixées « demo_ », cache à part) :
//    elle ne peut ni lire ni abîmer les données de la vraie application, même ouverte sur le même appareil ;
//  – à la première ouverture (et après « Remettre à zéro »), les données fictives de demo_data.json sont chargées
//    toutes seules, avec des dates recalées : la Mission 9 est toujours en cours, la dernière journée est « hier » ;
//  – le bandeau est orange et porte un bouton « 🎓 Entraînement » (fichier de la pharmacienne, remise à zéro) ;
//  – ses sauvegardes s'appellent « Pakbeng_DEMO_… » et sont marquées « demo » : la vraie application les refuse,
//    et la démo refuse les vraies sauvegardes.
//
// À relancer après CHAQUE modification de index.html, puis publier demo/ avec l'application.
// Si une des retouches ne trouve plus son repère dans index.html, le script s'arrête avec un message : il faut alors
// adapter ce script, jamais publier une démo incomplète.
const fs = require('fs'), path = require('path');
const RACINE = path.resolve(__dirname, '..');
const DEMO = path.join(RACINE, 'demo');

let html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
function remplacer(avant, apres, nb = 1) {
  const n = html.split(avant).length - 1;
  if (n !== nb) { console.error(`✗ Repère trouvé ${n} fois au lieu de ${nb} :\n  ${avant.slice(0, 120)}`); process.exit(1); }
  html = html.split(avant).join(apres);
}

// 1. Données rangées à part
remplacer("const DB_NAME = 'sabaideo', DB_VER = 4;", "const DB_NAME = 'sabaideo_demo', DB_VER = 4;");
const nbLs = (html.match(/\blocalStorage\./g) || []).length;
html = html.replace(/\blocalStorage\./g, 'stockageDemo.');
remplacer('</title>', '</title>\n<script>\n' +
`// Préférences de la démo : rangées sous « demo_… », jamais mêlées à celles de la vraie application
var stockageDemo = {
  getItem: k => window.localStorage.getItem('demo_' + k),
  setItem: (k, v) => window.localStorage.setItem('demo_' + k, v),
  removeItem: k => window.localStorage.removeItem('demo_' + k),
  clear: () => Object.keys(window.localStorage).filter(k => k.startsWith('demo_')).forEach(k => window.localStorage.removeItem(k)),
};
</script>`);

// 2. Apparence : titre, icônes, couleur, bouton « Entraînement »
remplacer('<title>Les Médecins de Pakbeng</title>', '<title>Les Médecins de Pakbeng — Entraînement</title>');
remplacer('<meta name="apple-mobile-web-app-title" content="Médecins Pakbeng">', '<meta name="apple-mobile-web-app-title" content="Pakbeng Démo">');
remplacer('<meta name="theme-color" content="#2E6B3E">', '<meta name="theme-color" content="#c96b2a">');
remplacer('<style>', '<style>\n/* ── ENTRAÎNEMENT : bandeau orange pour ne jamais confondre avec la vraie application ── */\n' +
  '.header { background: linear-gradient(135deg, #c96b2a 0%, #96251e 100%) !important; }\n' +
  '#btnEntrainement { display: inline-flex !important; background: #fff !important; color: #96251e !important; font-weight: 800; }\n' +
  '.header { flex-wrap: wrap; row-gap: 8px; }\n' +
  '.pastille-demo { display: inline-block; background: #fff; color: #96251e; font-weight: 800; font-size: .72rem; letter-spacing: .08em; padding: 2px 9px; border-radius: 999px; margin-bottom: 3px; }\n' +
  '.bandeau-demo { flex: 0 0 calc(100% + 40px); margin: 0 -20px -14px; padding: 6px 20px; background: #2c1a0e; color: #fdf3e8; font-size: .8rem; font-weight: 700; text-align: center; }\n' +
  '@media (max-width: 520px) { .lib-entrainement { display: none; } }\n');
remplacer('<div class="header-titles" style="flex:1;min-width:0">',
  '<div class="header-titles" style="flex:1;min-width:0">\n    <span class="pastille-demo">DÉMO</span>');
remplacer('  </div>\n</div>\n\n<div class="app">',
  '  </div>\n  <div class="bandeau-demo">🎓 Version d\'entraînement — patients et stock fictifs</div>\n</div>\n\n<div class="app">');
remplacer('<button class="btn-back" id="btnPlus"', '<button class="btn-back" id="btnEntrainement" onclick="menuEntrainement()" title="Entraînement">🎓<span class="lib-entrainement"> Entraînement</span></button>\n    <button class="btn-back" id="btnPlus"');
remplacer("const SOURCES_XLSX = ['lib/xlsx.full.min.js'", "const SOURCES_XLSX = ['../lib/xlsx.full.min.js'");

// 3. Sauvegardes : nommées et marquées « DEMO »
remplacer("function prefixeFichier() { return 'Pakbeng_' +", "function prefixeFichier() { return 'Pakbeng_DEMO_' +");
remplacer("    appName:      'MedecinsPakbeng',\n", "    appName:      'MedecinsPakbeng',\n    demo:         true,\n");
remplacer("  if (data.demo) return ['c\\'est une sauvegarde de la version d\\'ENTRAÎNEMENT (données fictives) : elle ne s\\'ouvre pas dans la vraie application'];",
  "  if (!data.demo) return ['c\\'est une sauvegarde de la VRAIE application : elle ne s\\'ouvre pas dans la version d\\'entraînement'];");
remplacer("    if (data.demo) {\n      toast('❌ Sauvegarde de la version d\\'ENTRAÎNEMENT (données fictives) : elle ne s\\'ouvre pas dans la vraie application', 'error');",
  "    if (data.appName === 'MedecinsPakbeng' && !data.demo) {\n      toast('❌ Sauvegarde de la VRAIE application : elle ne s\\'ouvre pas dans la version d\\'entraînement', 'error');");

// 4. Démarrage : données fictives chargées toutes seules, et menu « Entraînement »
remplacer('init().catch(afficherErreurBase);', fs.readFileSync(path.join(__dirname, 'demo-demarrage.js'), 'utf8') + '\ndemarrerDemo().catch(afficherErreurBase);');

fs.writeFileSync(path.join(DEMO, 'index.html'), html);

// 5. Manifeste et service worker propres à la démo
const manifeste = JSON.parse(fs.readFileSync(path.join(RACINE, 'manifest.webmanifest'), 'utf8'));
Object.assign(manifeste, {
  name: 'Les Médecins de Pakbeng — Entraînement', short_name: 'Pakbeng Démo', id: './',
  description: 'Version d\'entraînement (données fictives) de l\'application du dispensaire de Pakbeng.', theme_color: '#c96b2a',
});
fs.writeFileSync(path.join(DEMO, 'manifest.webmanifest'), JSON.stringify(manifeste, null, 2) + '\n');
let sw = fs.readFileSync(path.join(RACINE, 'sw.js'), 'utf8');
const swAvant = sw;
sw = sw.replace("const CACHE = 'medecins-pakbeng-v1';", "const CACHE = 'medecins-pakbeng-demo-v1';")
  .replace("'./lib/xlsx.full.min.js'", "'../lib/xlsx.full.min.js', './demo_data.json'")
  .replace("const MES_CACHES = 'medecins-pakbeng-v';", "const MES_CACHES = 'medecins-pakbeng-demo-v';")
  .replace(/^\/\/ Service worker — Les Médecins de Pakbeng$/m, '// Service worker — Les Médecins de Pakbeng, version d\'ENTRAÎNEMENT (fichier généré par outils/generer-demo.js)');
for (const repere of ['medecins-pakbeng-demo-v1', '../lib/xlsx', "MES_CACHES = 'medecins-pakbeng-demo-v'", 'ENTRAÎNEMENT'])
  if (!sw.includes(repere) || sw === swAvant) { console.error('✗ sw.js : repère absent après retouche : ' + repere); process.exit(1); }
fs.writeFileSync(path.join(DEMO, 'sw.js'), sw);

console.log(`✓ demo/index.html, demo/manifest.webmanifest et demo/sw.js générés (${nbLs} accès aux préférences redirigés).`);
