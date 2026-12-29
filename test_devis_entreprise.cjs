// Parcours du formulaire (questions posées, champs demandés) et contenu envoyé au CRM, sans réseau.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const form = require('./devis-funnel.js');

const ids = s => form.visibleScreens(s).map(screen => screen.id).join(' ');
const fill = (s, values) => { for (const [key, val] of Object.entries(values)) form.choose(s, key, val); return s; };
const contact = { adresse: '8 rue de Paris', codePostal: '95200', ville: 'Sarcelles', nom: ' Dupont ', prenom: 'Jean', telephone: '0600000000', email: 'test@example.invalid', rgpd: true };

const home = fill(form.newState(), { logement: 'domicile' });
assert.equal(ids(home), 'logement role adresse vehicule marque puissance compteur distance delai photos contact');
fill(home, { role: 'proprietaire', vehicule: 'oui', marque: 'Autre', puissance: '7.4', compteur: 'mono', distance: '<5', delai: 'asap', ...contact });
assert.deepEqual(form.allMissing(home).map(m => m[1]), ['marqueAutre']);
home.marqueAutre = 'Volkswagen ID.3';
assert.equal(form.allMissing(home).length, 0);
assert.equal(form.payload(home, []).marque, 'Volkswagen ID.3');
assert.equal(form.payload(home, []).nom, 'Dupont');
home.vehicule = 'projet';
assert.ok(!ids(home).includes('marque'), 'pas de marque pour un véhicule en projet');
assert.equal(form.payload(home, []).marque, '');

const pro = fill(form.newState(), { logement: 'entreprise' });
assert.equal(ids(pro), 'logement adresse puissance nbBornes compteur delai photos contact');
assert.equal(pro.role, 'entreprise');
fill(pro, { puissance: '22', nbBornes: '4', compteur: 'tri', delai: '1m', ...contact });
assert.deepEqual(form.allMissing(pro).map(m => m[1]), ['entreprise']);
pro.entreprise = 'Entreprise Exemple';
assert.equal(form.allMissing(pro).length, 0);
assert.equal(form.payload(pro, []).nbBornes, 4);

const syndic = fill(form.newState(), { logement: 'copropriete', role: 'syndic' });
assert.equal(ids(syndic), 'logement role adresse puissance nbBornes compteur delai photos contact');
form.choose(syndic, 'logement', 'copropriete');
assert.equal(syndic.role, 'syndic', 'retoucher le même choix garde le statut');
form.choose(syndic, 'logement', 'domicile');
assert.equal(syndic.role, '', 'changer de lieu redemande le statut');

for (const [key, bad] of [['codePostal', '9520'], ['telephone', '12'], ['email', 'jean'], ['rgpd', false]]) {
  const s = Object.assign(form.newState(), pro, { [key]: bad });
  assert.deepEqual(form.allMissing(s).map(m => m[1]), [key]);
}

(async () => {
  let captured;
  const api = vm.createContext({
    module: { exports: {} },
    require: name => { assert.equal(name, 'nodemailer'); return {}; },
    process: { env: { CRM_API_KEY: 'test-only' } },
    console, setTimeout, clearTimeout, AbortController,
    fetch: async (url, options) => { captured = JSON.parse(options.body); return { ok: true }; },
  });
  vm.runInContext(fs.readFileSync('api/leads.js', 'utf8'), api);
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await api.module.exports({ method: 'POST', body: {
    nom: 'Dupont', prenom: 'Jean', adresse: '8 Boulevard du Port', ville: 'Cergy', email: 'test@example.invalid', telephone: '0600000000',
    logement: 'entreprise', role: 'entreprise', codePostal: '95200',
    entreprise: 'Entreprise Exemple', nbBornes: 4, puissance: '22', compteur: 'tri', delai: '1m',
    vehicule: 'oui', marque: 'Tesla', distance: '<5',
  } }, res);
  assert.equal(res.code, 200);
  assert.equal(captured.notes, undefined);
  assert.equal(captured.nom, 'Dupont');
  assert.equal(captured.prenom, 'Jean');
  assert.equal(captured.adresse, '8 Boulevard du Port');
  assert.equal(captured.ville, 'Cergy');
  assert.equal(captured.cp, '95200');
  for (const field of ['vehicule', 'marque', 'distance', 'statut_du_bien', 'type_de_projet']) assert.equal(captured[field], undefined);
  assert.equal(captured.logement, 'Entreprise');
  assert.equal(captured.entreprise, 'Entreprise Exemple');
  assert.equal(captured.puissance, '22 KW');
  console.log('OK: entreprise, household and syndic paths; business CRM payload verified without network or email.');
})().catch(err => { console.error(err); process.exitCode = 1; });
