// Tuto vidéo n° 2 — « Une consultation complète »
// Usage (dans outils/tutos) : node tuto2-consultation.js  (ESSAI=1 pour quelques captures seulement)
const { demarrer } = require('./commun');

(async () => {
  const t = await demarrer('consultation', 'Tuto2_consultation_complete.mp4');
  const { app, attendre, photo, legende, carton, cadre, defiler, toucher, taper } = t;

  await carton(`<div class="petit">🎓 Tuto · Chaque jour</div>
    <div class="grand">Une consultation complète</div>
    <div class="sous">Retrouver le patient, examiner, prescrire,<br>montrer la consigne, enregistrer.</div>`);
  await t.tourner();
  await attendre(5000); await photo('carton');
  await carton(''); await attendre(500);

  // Accueil → nouvelle consultation
  await legende('Depuis l\'accueil, touchez<br><b>« Nouvelle consultation »</b>.');
  await attendre(2500);
  await toucher(app.locator('.accueil-btn-primary-label', { hasText: 'Nouvelle consultation' }));
  await attendre(600);

  // Contexte
  const contexte = app.locator('.form-section', { has: app.locator('#c_date') }).first();
  await cadre(contexte);
  await legende('<b>Date, lieu et médecin</b> sont repris<br>de la dernière saisie : vérifiez-les.');
  await attendre(4200); await photo('contexte');
  await cadre(null);

  // Retrouver le patient
  await legende('Tapez le <b>nom</b> comme vous l\'entendez,<br>même avec une autre orthographe.');
  await attendre(1800);
  await taper(app.locator('#c_nom'), 'Sook', 220);
  await attendre(900);
  await cadre(app.locator('#suggPatients'));
  await legende('L\'app retrouve les patients déjà vus :<br>« Sook » → <b>SOUK Kham</b>.');
  await attendre(4000); await photo('suggestions');
  await cadre(null);
  await legende('Touchez le bon patient : âge, village,<br>allergies et traitements sont repris.');
  await attendre(1500);
  await toucher(app.locator('#suggPatients').getByText('SOUK Kham'));
  await attendre(1500);
  await cadre(app.locator('#patientChoisiInfo'));
  await attendre(2200); await cadre(null);

  // Allergies et historique
  const allergies = app.locator('#c_allergies');
  await defiler(allergies, 'center');
  await attendre(300);
  await cadre(allergies, 'cadre3');
  await legende('<span class="attention">⚠ Vérifiez toujours les allergies</span><br>avec le patient.');
  await attendre(4000); await photo('allergies');
  await cadre(null, 'cadre3');
  await defiler(app.locator('#historiquePanel'), 'start');
  await legende('Les <b>consultations précédentes</b> s\'affichent,<br>avec l\'évolution de la tension et du poids.');
  await attendre(4500); await photo('historique');

  // Constantes
  await legende('Saisissez les <b>constantes</b>.');
  await taper(app.locator('#k_poids'), '69');
  await taper(app.locator('#k_tas'), '138');
  await taper(app.locator('#k_tad'), '85');
  await taper(app.locator('#k_pouls'), '72');
  await attendre(800); await photo('constantes');

  // Pathologie
  await legende('Choisissez la <b>spécialité</b>, puis la <b>pathologie</b> :<br>tapez les premières lettres.');
  await taper(app.locator('#spec_1'), 'card', 180);
  await attendre(600);
  await toucher(app.locator('#pathoBloc_1 .combo-dropdown').first().locator('*', { hasText: /^CARDIO-VASCULAIRE$/ }).last(), { defiler: false });
  await taper(app.locator('#patho_1'), 'HTA', 180);
  await attendre(600); await photo('pathologie');
  await toucher(app.locator('#pathoBloc_1 .combo-dropdown').nth(1).locator('*', { hasText: /^HTA$/ }).last(), { defiler: false });
  await attendre(600);

  // Prescription reprise
  const reprise = app.locator('#reprisePrescription');
  await defiler(reprise, 'end');
  await cadre(reprise);
  await legende('Même traitement que la dernière fois ?<br>Touchez <b>« Reprendre la prescription »</b>.');
  await attendre(3800); await photo('reprise');
  await cadre(null);
  await toucher(reprise, { defiler: false });
  await attendre(700);
  const ligne1 = app.locator('#prescBody tr').first();
  await defiler(ligne1, 'center');
  await cadre(app.locator('#prescBody'));
  await legende('Médicament, <b>posologie</b> et <b>quantité à délivrer</b><br>sont remplis : vérifiez-les.');
  await attendre(4500); await photo('prescription');
  await cadre(null);

  // Alerte allergie (exemple)
  await legende('Exemple : si vous choisissez un médicament<br>contre-indiqué, l\'app vous <b>alerte</b>.');
  await attendre(1500);
  await taper(app.locator('#presc_mol_2'), 'amoxi', 180);
  await attendre(600);
  await toucher(app.locator('#prescBody .combo-dropdown:visible *', { hasText: /^AMOXICILLINE — 500 mg — gélule/ }).last(), { defiler: false });
  await attendre(700);
  const alerte = app.locator('#prescBody').getByText(/Allergie signalée/).first();
  await cadre(alerte, 'cadre3');
  await legende('<span class="attention">⛔ Allergie signalée : pénicilline.</span><br>Supprimez la ligne avec la croix ✕.');
  await attendre(4200); await photo('alerte');
  await cadre(null, 'cadre3');
  await toucher(app.locator('#prescBody tr').nth(2).locator('.combo-clear'), { defiler: false });
  await attendre(700);

  // Consigne pour le patient
  await legende('Touchez <b>« Consigne pour le patient »</b>.');
  await attendre(1500);
  await toucher(app.getByText('Consigne pour le patient (pictogrammes)'));
  await attendre(900);
  await legende('La consigne s\'affiche en <b>pictogrammes</b>,<br>avec les mots en lao.');
  await attendre(3500); await photo('consigne');
  await legende('<b>« Montrer au patient »</b> : plein écran,<br>tournez la tablette vers lui.');
  await attendre(1200);
  await toucher(app.getByRole('button', { name: '📱 Montrer au patient' }), { defiler: false });
  await attendre(4500); await photo('plein-ecran');
  await toucher(app.getByRole('button', { name: '✕ Fermer' }), { defiler: false });
  const fermer = app.getByRole('button', { name: 'Fermer', exact: true });
  if (await fermer.isVisible()) await toucher(fermer, { defiler: false });
  await attendre(500);

  // Enregistrer
  await legende('Touchez <b>« Enregistrer »</b> :<br>un récapitulatif s\'affiche.');
  await attendre(1500);
  await toucher(app.getByRole('button', { name: '✅ Enregistrer' }));
  await attendre(900);
  await legende('<b>Relisez-le</b>, puis touchez <b>« Confirmer »</b>.<br>« Corriger » permet de revenir à la saisie.');
  await attendre(5000); await photo('recapitulatif');
  await toucher(app.getByRole('button', { name: /Confirmer/ }), { defiler: false });
  await attendre(1200);
  await legende('✅ La consultation est <b>enregistrée</b>.');
  await attendre(1000); await photo('enregistre'); await attendre(2500);

  await carton(`<div class="petit">À retenir</div>
    <div class="liste">🔍 Taper le nom : l'app retrouve<br>&nbsp;&nbsp;&nbsp;&nbsp;le patient, même mal orthographié<br>
    ⚠ Vérifier les <b>allergies</b><br>
    ↻ Reprendre la prescription, puis <b>vérifier</b><br>
    📱 Montrer la consigne au patient<br>
    ✅ Relire le récapitulatif avant de confirmer</div>
    <div class="sous" style="margin-top:40px;font-size:23px">Nouveau patient ? Dans la liste proposée, touchez<br><b>« ✚ Aucun de ces patients — continuer la saisie »</b></div>`);
  await attendre(9000); await photo('fin');
  await t.finir();
})();
