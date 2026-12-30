// Apply the shared header and footer before publishing the static HTML.
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const template = fs.readFileSync(path.join(root, 'components/footer.html'), 'utf8').trim();
const stylesheet = '<link rel="stylesheet" href="/site-chrome.css"/>\n';

// Un seul menu pour toutes les pages (components/header.html). Le lien de la page en cours est marqué,
// et les boutons de devis mènent au formulaire de la page quand elle en a un.
const headerTemplate = fs.readFileSync(path.join(root, 'components/header.html'), 'utf8').trim();
function syncHeader(html, file) {
  const headers = html.match(/<header class="header"[\s\S]*?<\/header>/g);
  if (!headers) return html;
  if (headers.length !== 1) throw new Error(`En-tête invalide : ${file}`);
  const here = file === 'index.html' ? '/' : file.startsWith('blog/') ? '/blog/' : '/' + file;
  const current = file.startsWith('blog/') && file !== 'blog/index.html' ? 'true' : 'page';
  let header = headerTemplate.replace(/(<nav [\s\S]*?<\/nav>)/g, nav => nav.replace(`<a href="${here}">`, `<a href="${here}" aria-current="${current}">`));
  if (html.includes('id="mon-projet"')) header = header.replaceAll('href="/devis.html"', 'href="#mon-projet"');
  // Ancien menu des pages locales : son panneau et son script ne servent plus.
  return html
    .replace(headers[0], () => header)
    .replace(/<div class="mob-ov" id="mob-ov"[\s\S]*?class="mob-tel"[\s\S]*?<\/a>\s*<\/div>\s*<\/div>\s*/, '')
    .replace(/\(function\(\)\{\s*var ov=document\.getElementById\('mob-ov'\);[\s\S]*?if\(e\.key==='Escape'\) shut\(\); \}\);\s*\}\)\(\);\s*/, '');
}

// Le mot « devis » revenait sur presque tous les boutons : chaque bouton dit maintenant ce qu'il fait.
const articleLabels = ['Décrire mon projet', 'Étudier mon installation', 'Lancer mon projet'];
function varyButtons(html, name) {
  return html
    .replace(/(class="(?:cta-pill|mob-cta)">)Devis gratuit/g, '$1Étude gratuite')
    .replace(/(class="btn-emerald">)Mon devis personnalisé/g, '$1Parler de mon projet')
    .replace(/(class="btn-solid">)Demander un devis gratuit/g, '$1' + articleLabels[name.length % articleLabels.length]);
}

// Couleurs du site : bleu nuit pour les fonds sombres, vert pâle pour les fonds clairs.
// Les pages locales gardent les anciennes valeurs dans leur source, remplacées ici.
const colors = {
  '#faf6ef': '#f4fbf7',
  '#fffdf9': '#ffffff',
  '#f2ebdf': '#dff3e6',
  '#ede3d0': '#cfead9',
  '#e6ddce': '#cfe5d8',
  '#eee6d8': '#dcefe4',
  '#e0d6c3': '#c3dfd0',
  '#ddd3c1': '#c3dccf',
  '#cfc5b2': '#a9c7b8',
  '#ece4d5': '#d5eadf',
  '#efe8db': '#e2f1e8',
  '#f2f4f6': '#dff3e6',
  '#1b1a16': '#0a2233',
  '#4a463b': '#35505c',
  '#8a8172': '#55707a',
  '#756d5e': '#55707a',
  '#5d584b': '#4a626b',
  '#07221a': '#06324c',
  '#0c2c22': '#0a4263',
  '#0f3b2d': '#0b4a6e',
  '#10251e': '#0a2a3d',
  '#dfeee6': '#dcebf4',
};
const alphaColors = {
  '7,34,26': '6,50,76',
  '5,24,18': '4,30,47',
  '223,238,230': '220,235,244',
  '230,221,206': '195,223,208',
  '250,246,239': '244,251,247',
  '255,253,249': '255,255,255',
  '11,31,22': '6,40,60',
};
function recolor(html) {
  return html
    .replace(/#[0-9a-f]{6}\b/gi, hex => colors[hex.toLowerCase()] || hex)
    .replace(/rgba\((\d+), ?(\d+), ?(\d+)/g, (all, r, g, b) => { const to = alphaColors[`${r},${g},${b}`]; return to ? 'rgba(' + to : all; });
}

// Pages locales : même haut de page que l'accueil (formulaire, câble animé, preuves, étapes).
const formCard = fs.readFileSync(path.join(root, 'components/devis-card.html'), 'utf8').trim();
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const homePart = (pattern, label) => {
  const match = home.match(pattern);
  if (!match) throw new Error(`Accueil : ${label} introuvable`);
  return match[0];
};
const cable = homePart(/<svg class="home-cable"[\s\S]*?<\/svg>/, 'câble');
const proofBand = homePart(/<section class="proof-band"[\s\S]*?<\/section>/, 'bande de preuves').replace('max-w px-page', 'wrap');
const localAssets = '<link rel="stylesheet" href="/devis-funnel.css"/>\n<link rel="stylesheet" href="/site-design.css"/>\n'
  + '<script src="/devis-funnel.js" defer></script>\n<script src="/site-local.js" defer></script>\n';
const heroActions = /<div class="hero-cta load l4">\s*<a href="devis\.html" class="btn-solid">[\s\S]*?<\/a>\s*<a href="tel:[^>]*>[\s\S]*?<\/a>\s*<\/div>\s*<div class="proof load l5">([\s\S]*?)<\/p>\s*<\/div>\s*<\/div>/;
const stepList = /<div style="max-width:700px;[^"]*" class="stagger">\s*((?:<div style="display:flex;gap:20px[\s\S]*?<\/p>\s*<\/div>\s*<\/div>\s*){4})<\/div>/;

// Images des pages locales : elles varient d’une commune à l’autre (images-bornes/, chantiers d’IRV’OHM).
const visuals = {
  "borne-sur-pied-maison": [
    "Borne de recharge sur pied devant une maison",
    "40% 50%"
  ],
  "parking-copropriete": [
    "Borne de recharge sur un pilier dans un parking souterrain de copropriété",
    "48% 50%"
  ],
  "borne-facade-maison": [
    "Borne de recharge murale sur la façade d’une maison",
    "60% 55%"
  ],
  "wallbox-cable-enroule": [
    "Borne de recharge murale avec son câble enroulé",
    "35% 60%"
  ],
  "wallbox-garage-maison": [
    "Voiture électrique branchée à une borne dans le garage d’une maison",
    "62% 40%"
  ],
  "tableau-protection-borne": [
    "Tableau électrique avec les protections d’une borne de recharge",
    "35% 55%"
  ],
  "borne-carport-application": [
    "Suivi de la recharge sur téléphone, à côté d’une borne sous un carport",
    "35% 40%"
  ],
  "parking-entreprise-bornes": [
    "Bornes de recharge sur le parking d’une entreprise",
    "52% 60%"
  ],
  "wallbox-garage-atelier": [
    "Borne de recharge installée sur le mur d’un garage",
    "34% 65%"
  ],
  "wallbox-maison-moderne": [
    "Voiture électrique branchée à une borne murale devant une maison",
    "60% 50%"
  ]
};
const homeVisuals = ['wallbox-garage-maison', 'wallbox-garage-atelier', 'borne-carport-application', 'wallbox-maison-moderne', 'borne-facade-maison'];
const bannerVisuals = ['wallbox-cable-enroule', 'borne-sur-pied-maison', 'parking-copropriete', 'tableau-protection-borne'];
function swapImages(html, name) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  let banner = 0;
  return html.replace(/<img (class="svc-bg" )?src="(particuliers|entreprises|connecteur-recharge-detail|borne-sur-pied)\.webp"[^>]*>/g, (tag, card, old) => {
    const key = old === 'entreprises' ? 'parking-entreprise-bornes'
      : card ? homeVisuals[seed % homeVisuals.length]
      : bannerVisuals[(seed + banner++) % bannerVisuals.length];
    const [alt, position] = visuals[key];
    const attributes = card ? 'class="svc-bg" style="object-position:' + position + '" sizes="860px"'
      : 'style="width:100%;height:auto;max-height:460px;object-fit:cover;object-position:' + position + ';border-radius:24px;margin-bottom:34px" sizes="(min-width:1240px) 1144px, 100vw"';
    return `<img src="/images-bornes/${key}.webp" srcset="/images-bornes/${key}-720.webp 720w, /images-bornes/${key}.webp 1344w" ${attributes} alt="${alt}" width="1344" height="756" loading="lazy"/>`;
  });
}

let localPages = 0;
function upgradeLocalPage(html, name) {
  if (!html.includes('<section class="hero has-photo"') || !html.includes('class="mob-cta"') || html.includes('data-devis-funnel')) return html;
  const fail = what => { throw new Error(`Page locale ${name} : ${what}`); };
  const actions = html.match(heroActions) || fail('boutons du haut de page introuvables');
  const area = /réalisées en [^<]+/.exec(actions[1]);
  // Trois éléments de fil d'Ariane ou plus : page de commune. Deux : département, sans ville à suggérer.
  const crumbs = html.match(/<ol class="breadcrumb">([\s\S]*?)<\/ol>/) || fail('fil d’Ariane introuvable');
  const city = (crumbs[1].match(/<li/g).length >= 5 && /breadcrumb-current">([^<]+)</.exec(crumbs[1]) || [])[1];
  const form = city ? formCard.replace('data-devis-funnel', () => `data-devis-funnel data-ville="${city.trim().replace(/"/g, '&quot;')}"`) : formCard;
  html = html
    .replace(actions[0], () => '</div>\n' + form)
    .replace('<section class="hero has-photo"', '<section class="hero has-photo hero-form"')
    .replace('<div class="hero-photo-overlay" aria-hidden="true"></div>', overlay => overlay + '\n    ' + cable);
  const heroEnd = html.indexOf('</section>', html.indexOf('hero-form')) + '</section>'.length;
  html = html.slice(0, heroEnd) + '\n\n  ' + (area ? proofBand.replace('installations réalisées', 'installations ' + area[0]) : proofBand) + html.slice(heroEnd);
  html = html.replace(stepList, (block, items) => {
    const steps = [...items.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)];
    if (steps.length !== 4) fail('étapes illisibles');
    return '<ol class="charge-steps">' + steps.map((step, i) =>
      `<li class="charge-step is-on"><span class="charge-dot" aria-hidden="true">${i + 1}</span><h3>${step[1]}</h3><p>${step[2]}</p></li>`).join('\n') + '</ol>';
  });
  // Les boutons ramènent au formulaire de la page. Les liens dans les textes ne changent pas.
  html = html.replace(/<a href="devis\.html" class="(cta-pill|btn-emerald)"/g, '<a href="#mon-projet" class="$1"');
  html = swapImages(html, name);
  localPages += 1;
  return html.replace('</head>', () => localAssets + '</head>');
}

function syncDirectory(directory) {
  let count = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'components' || entry.name === 'node_modules') continue;
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      count += syncDirectory(filename);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    const source = fs.readFileSync(filename, 'utf8');
    if (!/<footer\b/.test(source)) continue;
    const footers = source.match(/<footer\b[\s\S]*?<\/footer>/g);
    if (footers?.length !== 1) throw new Error(`Pied de page invalide : ${path.relative(root, filename)}`);

    let output = source.replace(footers[0], () => template);
    if (!output.includes('href="/site-chrome.css"')) {
      output = output.replace('</head>', stylesheet + '</head>');
    }
    output = varyButtons(upgradeLocalPage(output, entry.name), entry.name);
    output = recolor(syncHeader(output, path.relative(root, filename).split(path.sep).join('/')));
    if (output !== source) fs.writeFileSync(filename, output);
    count += 1;
  }
  return count;
}

const synced = syncDirectory(root);
console.log(`${synced} menus et pieds de page synchronisés, ${localPages} pages locales avec le formulaire.`);
