// Formulaire dans un vrai navigateur : avance automatique, envoi volontaire, échec puis nouvel essai. Réseau simulé.
// Nécessite playwright : node test_site_ux.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const file = path.join(__dirname, path.normalize(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(__dirname) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const name of ['/index.html', '/devis.html']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const leads = [];
      let failing = true;
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.request().url().includes('geopf.fr')
        ? route.fulfill({ json: { features: [{ properties: { name: '8 Boulevard du Port', city: 'Cergy', postcode: '95000', type: 'housenumber' } }] } })
        : route.abort());
      await page.route('**/api/leads', route => { leads.push(route.request().postDataJSON()); return route.fulfill({ status: failing ? 500 : 200, json: {} }); });
      await page.goto(base + name);
      const title = text => page.locator('.fz-title', { hasText: text }).waitFor({ timeout: 3000 });
      const tap = text => page.locator('.fz-opt', { hasText: text }).first().click();

      await tap('Maison'); await title('Vous êtes');
      await tap('Propriétaire'); await title('quelle adresse');
      await page.fill('#fz-adresse', '8 boulevard du port');
      await page.locator('[data-suggestion]').click(); await title('véhicule électrique');
      await tap('commandé'); await title('marque');
      await tap('Autre'); await page.waitForTimeout(600); await title('marque');
      await tap('Tesla'); await title('puissance');
      await tap('7,4'); await title('compteur');
      await page.click('.fz-back'); await title('puissance');
      assert.equal(await page.locator('.fz-opt[aria-pressed=true]').innerText(), '7,4 kW');
      await tap('11 kW'); await title('compteur');
      await tap('Monophasé'); await title('Distance');
      await tap('5 à 15'); await title('Pour quand');
      await tap('Dès que'); await title('photos');
      await page.click('.fz-next'); await title('envoyer');

      await page.click('.fz-next');
      assert.match(await page.locator('.fz-error').innerText(), /votre nom, votre prénom/);
      for (const [key, val] of [['nom', 'Test'], ['prenom', 'Jean'], ['telephone', '0600000000'], ['email', 'test@example.invalid']]) await page.fill('#fz-' + key, val);
      await page.check('#fz-rgpd');
      await page.waitForTimeout(700);
      assert.equal(leads.length, 0, 'aucun envoi automatique');
      await page.click('.fz-next');
      await page.locator('.fz-error', { hasText: 'pas pu être envoyée' }).waitFor();
      assert.equal(await page.inputValue('#fz-nom'), 'Test');
      failing = false;
      await page.click('.fz-next');
      await page.waitForURL('**/demande-envoyee');
      assert.equal(leads.length, 2);
      assert.deepEqual(leads[1], { nom: 'Test', prenom: 'Jean', adresse: '8 Boulevard du Port', ville: 'Cergy', entreprise: '', email: 'test@example.invalid', telephone: '0600000000', logement: 'domicile', role: 'proprietaire', codePostal: '95000', vehicule: 'commande', marque: 'Tesla', puissance: '11', nbBornes: null, compteur: 'mono', distance: '5-15', delai: 'asap', photos: [] });
      await page.close();
    }
    console.log('OK: accueil et devis, avance automatique, retour, champs manquants, aucun envoi automatique, échec puis nouvel essai.');
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; server.close(); });
