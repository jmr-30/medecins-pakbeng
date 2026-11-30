// Prépare la publication de la version d'ENTRAÎNEMENT sur son propre site : https://pakbeng-entrainement.github.io/
// Usage (depuis la racine de ce dépôt) : node outils/publier-demo.js [dossier]
//   dossier : copie locale du dépôt pakbeng-entrainement/pakbeng-entrainement.github.io
//             (par défaut ../pakbeng-entrainement.github.io, à côté de ce dépôt)
//
// Le script recopie le dossier demo/ (déjà généré par node outils/generer-demo.js et testé par les scénarios 46 et 47)
// à la racine de ce dossier : il ajoute, remplace et SUPPRIME les fichiers pour que la copie soit identique à demo/.
// Il ne touche ni au dossier .git ni aux deux fichiers propres au dépôt de la démo (README.md, .nojekyll), qu'il crée.
// Il ne fait ni commit ni push : ensuite, dans ce dossier, « git add -A », « git commit », « git push ».
//
// Pourquoi un site à part : l'application et la démo doivent avoir des adresses de base différentes. Sur une même
// adresse de base, effacer les données de la démo (désinstallation avec « effacer les données », réglages du site
// dans Chrome) effacerait aussi celles de la vraie application.
const fs = require('fs'), path = require('path');
const RACINE = path.resolve(__dirname, '..');
const SOURCE = path.join(RACINE, 'demo');
const CIBLE = path.resolve(process.argv[2] || path.join(RACINE, '..', 'pakbeng-entrainement.github.io'));
const PROPRES = ['.git', 'README.md', '.nojekyll'];

if (!fs.existsSync(path.join(SOURCE, 'index.html'))) { console.error('✗ demo/index.html absent : lancer d\'abord node outils/generer-demo.js'); process.exit(1); }
if (!fs.existsSync(path.join(CIBLE, '.git'))) { console.error('✗ ' + CIBLE + ' n\'est pas une copie du dépôt de la démo (pas de dossier .git)'); process.exit(1); }
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest'])
  if (fs.readFileSync(path.join(SOURCE, f), 'utf8').includes('../')) { console.error('✗ demo/' + f + ' fait référence au dossier parent : relancer outils/generer-demo.js'); process.exit(1); }

const liste = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? liste(p, base) : [path.relative(base, p)];
});
const sources = new Set(liste(SOURCE));
let ajoutes = 0, modifies = 0, supprimes = 0;

// Fichiers en trop dans la cible (sauf ceux propres au dépôt de la démo)
for (const f of liste(CIBLE).filter(f => !PROPRES.includes(f.split(path.sep)[0])))
  if (!sources.has(f)) { fs.rmSync(path.join(CIBLE, f)); supprimes++; console.log('  − ' + f); }
// Dossiers restés vides
const viderDossiers = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && e.name !== '.git') {
  const p = path.join(d, e.name); viderDossiers(p); if (!fs.readdirSync(p).length) fs.rmdirSync(p); } };
viderDossiers(CIBLE);

for (const f of sources) {
  const de = path.join(SOURCE, f), vers = path.join(CIBLE, f);
  const existe = fs.existsSync(vers);
  if (existe && fs.readFileSync(de).equals(fs.readFileSync(vers))) continue;
  fs.mkdirSync(path.dirname(vers), { recursive: true });
  fs.copyFileSync(de, vers);
  existe ? modifies++ : ajoutes++;
  console.log((existe ? '  ~ ' : '  + ') + f);
}

fs.writeFileSync(path.join(CIBLE, '.nojekyll'), '');
fs.writeFileSync(path.join(CIBLE, 'README.md'),
`# Les Médecins de Pakbeng — version d'entraînement

Version d'entraînement (patients et stock fictifs) de l'application du dispensaire de Pakbeng : https://pakbeng-entrainement.github.io/

Tutos vidéo : \`https://pakbeng-entrainement.github.io/tutos/<nom>.mp4\` (\`consultation\`, \`sauvegarde\`, \`lundi\`).

**Ne pas modifier ce dépôt à la main.** Son contenu est produit dans le dépôt de l'application,
[medecins-pakbeng/medecins-pakbeng.github.io](https://github.com/medecins-pakbeng/medecins-pakbeng.github.io)
(\`node outils/generer-demo.js\`, puis \`node outils/publier-demo.js\`).

La démo est publiée sur une adresse à part pour que ses données ne partagent rien avec celles de la vraie application
(https://medecins-pakbeng.github.io/), même sur un appareil qui a les deux.
`);
console.log(`✓ Démo recopiée dans ${CIBLE} : ${ajoutes} ajouté(s), ${modifies} modifié(s), ${supprimes} supprimé(s).`);
console.log('  Ensuite, dans ce dossier : git add -A && git commit -m "…" && git push');
