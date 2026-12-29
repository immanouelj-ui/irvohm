/* IRV'OHM — formulaire de demande, utilisé par l'accueil, la page Devis et les pages locales.
   Une question par écran. Choisir une réponse passe à la suite tout seul ; l'envoi final demande un clic.
   Le HTML de la page contient déjà la première question (liens vers /devis.html) : il reste utile sans JavaScript. */
(function (global) {
  'use strict';

  var LEADS_ENDPOINT = '/api/leads';
  var UPLOADCARE_KEY = '482ddcbf9c71fdf5fd89';
  var UPLOADCARE_CDN = 'https://2cbbtu0mnx.ucarecd.net/';
  var PHONE = '06 51 07 88 28';
  var ADVANCE_DELAY = 320;

  var PHASES = ['Votre lieu', 'Votre besoin', 'Votre installation', 'Vos coordonnées'];

  function newState() {
    return {
      logement: '', role: '', codePostal: '', vehicule: '', marque: '', marqueAutre: '', puissance: '', nbBornes: null,
      compteur: '', distance: '', delai: '', photos: [],
      nom: '', prenom: '', entreprise: '', adresse: '', ville: '', telephone: '', email: '', rgpd: false
    };
  }

  function isPro(s) { return s.logement === 'entreprise' || s.role === 'syndic'; }

  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M10 21v-6h4v6"/>',
    apt: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-2.5h4V21"/>',
    work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/>',
    back: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    next: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    photo: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>'
  };
  function icon(name) { return '<svg class="fz-ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }

  /* Écrans. `when` : affiché seulement si utile. `options` : un choix fait avancer.
     `missing` : ce qui reste à remplir, [texte, champ à atteindre]. */
  var SCREENS = [
    { id: 'logement', phase: 0, tiles: true, title: 'Où installer votre borne ?',
      options: [['domicile', 'Maison', 'home'], ['copropriete', 'Copropriété', 'apt'], ['entreprise', 'Entreprise', 'work']] },
    { id: 'role', phase: 0, title: 'Vous êtes…', when: function (s) { return s.logement !== 'entreprise'; },
      options: function (s) {
        var list = [['proprietaire', 'Propriétaire'], ['locataire', 'Locataire']];
        return s.logement === 'copropriete' ? list.concat([['syndic', 'Syndic']]) : list;
      } },
    { id: 'adresse', phase: 0, render: renderAddress,
      title: function (s) { return s.logement === 'entreprise' ? 'Votre entreprise et l’adresse du site' : 'À quelle adresse ?'; },
      missing: function (s) {
        var m = [];
        if (s.logement === 'entreprise' && !s.entreprise.trim()) m.push(['le nom de l’entreprise', 'entreprise']);
        if (s.adresse.trim().length <= 3) m.push(['l’adresse', 'adresse']);
        if (!/^\d{5}$/.test(s.codePostal)) m.push(['le code postal', 'codePostal']);
        if (s.ville.trim().length <= 1) m.push(['la ville', 'ville']);
        return m;
      } },
    { id: 'vehicule', phase: 1, title: 'Avez-vous un véhicule électrique ?', when: function (s) { return !isPro(s); },
      options: [['oui', 'Oui, je l’ai déjà'], ['commande', 'Il est commandé'], ['projet', 'C’est un projet']] },
    { id: 'marque', phase: 1, title: 'Quelle marque ?', when: function (s) { return !isPro(s) && s.vehicule !== 'projet'; },
      options: ['Tesla', 'Renault', 'Peugeot', 'BMW', 'Hyundai', 'Kia', 'Autre'].map(function (m) { return [m, m]; }),
      after: function (s) {
        return s.marque === 'Autre' ? field('marqueAutre', 'Marque et modèle', s.marqueAutre, 'placeholder="Ex. Volkswagen ID.3"') : '';
      },
      missing: function (s) {
        if (!s.marque) return [['la marque', 'marque']];
        return s.marque === 'Autre' && !s.marqueAutre.trim() ? [['la marque et le modèle', 'marqueAutre']] : [];
      } },
    { id: 'puissance', phase: 1, title: 'Quelle puissance souhaitez-vous ?', hint: 'Pas sûr ? Nous vous conseillerons.',
      options: [['7.4', '7,4 kW'], ['11', '11 kW'], ['22', '22 kW'], ['unknown', 'Je ne sais pas']] },
    { id: 'nbBornes', phase: 1, title: 'Combien de bornes ?', when: isPro, dense: true,
      options: [1, 2, 3, 4, 5, 10, 15, 20, 21].map(function (n) { return [n, n === 21 ? '20+' : String(n)]; }) },
    { id: 'compteur', phase: 2, title: 'Quel est votre compteur ?', hint: 'C’est indiqué sur votre facture ou votre compteur.',
      options: [['mono', 'Monophasé'], ['tri', 'Triphasé'], ['unknown', 'Je ne sais pas']] },
    { id: 'distance', phase: 2, title: 'Distance entre le tableau électrique et la borne ?', when: function (s) { return !isPro(s); },
      options: [['<5', 'Moins de 5 m'], ['5-15', '5 à 15 m'], ['>15', 'Plus de 15 m']] },
    { id: 'delai', phase: 2, title: 'Pour quand ?',
      options: [['asap', 'Dès que possible'], ['1m', 'Sous 1 mois'], ['3m', 'Sous 3 mois'], ['compare', 'Je compare']] },
    { id: 'photos', phase: 2, title: 'Avez-vous des photos ?', hint: 'Facultatif : tableau électrique, compteur, place de parking, passage du câble.',
      render: renderPhotos, missing: function () { return []; } },
    { id: 'contact', phase: 3, title: 'Où envoyer votre étude ?', hint: 'Vos coordonnées restent confidentielles.', render: renderContact,
      missing: function (s) {
        var m = [];
        if (!s.nom.trim()) m.push(['votre nom', 'nom']);
        if (!s.prenom.trim()) m.push(['votre prénom', 'prenom']);
        if (!/^[0-9 +.]{8,}$/.test(s.telephone)) m.push(['un numéro de téléphone valide', 'telephone']);
        if (!/.+@.+\..+/.test(s.email)) m.push(['une adresse email valide', 'email']);
        if (!s.rgpd) m.push(['votre accord pour être contacté', 'rgpd']);
        return m;
      } }
  ];

  function visibleScreens(s) { return SCREENS.filter(function (screen) { return !screen.when || screen.when(s); }); }
  function value(prop, s) { return typeof prop === 'function' ? prop(s) : prop; }
  function missingFor(screen, s) {
    if (screen.missing) return screen.missing(s);
    return s[screen.id] ? [] : [['une réponse', screen.id]];
  }
  function allMissing(s) {
    return visibleScreens(s).reduce(function (list, screen) { return list.concat(missingFor(screen, s)); }, []);
  }

  /* Enregistre un choix et efface ce qui n'a plus de sens. */
  function choose(s, key, raw) {
    if (key === 'logement' && s.logement === raw) return;
    s[key] = key === 'nbBornes' ? Number(raw) : raw;
    if (key === 'logement') s.role = raw === 'entreprise' ? 'entreprise' : '';
  }

  function payload(s, photoUrls) {
    var pro = isPro(s);
    var marque = s.vehicule === 'projet' ? '' : s.marque === 'Autre' ? s.marqueAutre.trim() : s.marque;
    return {
      nom: s.nom.trim(), prenom: s.prenom.trim(), adresse: s.adresse.trim(), ville: s.ville.trim(),
      entreprise: s.logement === 'entreprise' ? s.entreprise.trim() : '', email: s.email.trim(), telephone: s.telephone.trim(),
      logement: s.logement, role: s.role, codePostal: s.codePostal,
      vehicule: pro ? '' : s.vehicule, marque: pro ? '' : marque,
      puissance: s.puissance, nbBornes: pro ? s.nbBornes : null,
      compteur: s.compteur, distance: pro ? '' : s.distance, delai: s.delai, photos: photoUrls
    };
  }

  /* ---------- HTML ---------- */
  function esc(v) { return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function field(key, label, val, attrs) {
    return '<div class="fz-field"><label for="fz-' + key + '">' + label + '</label><input id="fz-' + key + '" data-field="' + key + '" value="' + esc(val) + '" ' + (attrs || '') + '/></div>';
  }
  function renderOptions(screen, s) {
    return '<div class="fz-opts' + (screen.tiles ? ' fz-tiles' : '') + (screen.dense ? ' fz-dense' : '') + '">' + value(screen.options, s).map(function (o) {
      var on = String(s[screen.id]) === String(o[0]);
      return '<button type="button" class="fz-opt" aria-pressed="' + on + '" data-choice="' + screen.id + '" data-value="' + esc(o[0]) + '">' + (o[2] ? icon(o[2]) : '') + '<span>' + esc(o[1]) + '</span></button>';
    }).join('') + '</div>' + (screen.after ? screen.after(s) : '');
  }
  function renderAddress(s) {
    return (s.logement === 'entreprise' ? field('entreprise', 'Nom de l’entreprise', s.entreprise, 'autocomplete="organization"') : '')
      + '<div class="fz-field fz-search"><label for="fz-adresse">Adresse</label>'
      + '<input id="fz-adresse" data-field="adresse" value="' + esc(s.adresse) + '" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fz-suggestions" aria-describedby="fz-adresse-help" placeholder="Ex. 8 boulevard du Port"/>'
      + '<div id="fz-suggestions" role="listbox" aria-label="Adresses proposées" hidden></div>'
      + '<p id="fz-adresse-help" class="fz-help" role="status">Commencez à écrire, puis choisissez votre adresse.</p></div>'
      + '<div class="fz-row fz-row-cp">' + field('codePostal', 'Code postal', s.codePostal, 'autocomplete="postal-code" inputmode="numeric" maxlength="5"')
      + field('ville', 'Ville', s.ville, 'autocomplete="address-level2"') + '</div>';
  }
  function renderPhotos(s) {
    var n = s.photos.length;
    return '<label class="fz-photo">' + icon('photo') + '<span>' + (n ? n + ' photo' + (n > 1 ? 's' : '') + ' ajoutée' + (n > 1 ? 's' : '') + '. En ajouter' : 'Ajouter des photos') + '</span><input type="file" accept="image/*" multiple data-photos/></label>';
  }
  function renderContact(s) {
    return '<div class="fz-row">' + field('nom', 'Nom', s.nom, 'autocomplete="family-name"') + field('prenom', 'Prénom', s.prenom, 'autocomplete="given-name"') + '</div>'
      + '<div class="fz-row">' + field('telephone', 'Téléphone', s.telephone, 'type="tel" inputmode="tel" autocomplete="tel"') + field('email', 'Email', s.email, 'type="email" inputmode="email" autocomplete="email"') + '</div>'
      + '<label class="fz-check"><input type="checkbox" id="fz-rgpd" data-field="rgpd"' + (s.rgpd ? ' checked' : '') + '/><span>J’accepte d’être contacté au sujet de ma demande. <a href="/politique-confidentialite.html" target="_blank" rel="noopener">Confidentialité</a></span></label>'
      + '<p class="fz-help">Installation : ' + esc([s.adresse, s.codePostal + ' ' + s.ville].join(', ')) + '</p>';
  }

  // Prise T2S : un contact s'allume à mesure que la demande avance.
  function socket(progress) {
    var lit = Math.round(progress * 7);
    return '<svg class="fz-prise" viewBox="0 0 32 32" aria-hidden="true"><path d="M6.6 5.4H25.4A14 14 0 1 1 6.6 5.4Z"/>'
      + [[12.4, 10.3, 1.6], [19.6, 10.3, 1.6], [8.4, 16, 2.4], [16, 16, 2.4], [23.6, 16, 2.4], [12, 22.3, 2.4], [20, 22.3, 2.4]].map(function (p, i) {
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"' + (i < lit ? ' class="on"' : '') + '/>';
      }).join('') + '</svg>';
  }

  /* ---------- Page ---------- */
  function mount(root) {
    var s = newState(), index = 0, timer = 0, busy = false, cityHint = root.getAttribute('data-ville') || '';
    var suggestions = [], active = -1, request = 0, lookupTimer = 0, lookup = null;

    function current() { return visibleScreens(s)[index]; }
    function $(selector) { return root.querySelector(selector); }
    function stopTimer() { clearTimeout(timer); timer = 0; }

    function draw(direction) {
      stopTimer(); clearTimeout(lookupTimer); request++; suggestions = []; active = -1;
      var screens = visibleScreens(s), screen = screens[index], last = index === screens.length - 1;
      var done = !missingFor(screen, s).length;
      root.classList.toggle('fz-started', index > 0);
      root.innerHTML = '<div class="fz-head"><p class="fz-phase" role="status">' + (index ? 'Étape ' + (screen.phase + 1) + ' sur ' + PHASES.length + ' · ' + PHASES[screen.phase] : 'Gratuit, sans engagement') + '</p>'
        + '<div class="fz-track" aria-hidden="true"><span style="width:' + Math.round(index / screens.length * 100) + '%"></span></div>' + socket(index / screens.length) + '</div>'
        + '<div class="fz-body ' + (direction || '') + '"><h2 class="fz-title" tabindex="-1">' + value(screen.title, s) + '</h2>'
        + (screen.hint ? '<p class="fz-hint">' + screen.hint + '</p>' : '')
        + (screen.render ? screen.render(s) : renderOptions(screen, s)) + '</div>'
        + '<p class="fz-error" role="alert" tabindex="-1" hidden></p>'
        + '<div class="fz-foot">' + (index ? '<button type="button" class="fz-back">' + icon('back') + ' Retour</button>' : '')
        // Sur un simple choix, toucher la réponse suffit : le bouton n'apparaît que si la réponse est déjà donnée.
        + (screen.render || done || value(screen.after, s) ? '<button type="button" class="fz-next">' + nextLabel(screen, last) + '</button>' : '') + '</div>';
    }
    function nextLabel(screen, last) {
      if (busy) return 'Envoi en cours…';
      if (last) return 'Envoyer ma demande';
      return (screen.id === 'photos' && !s.photos.length ? 'Passer' : 'Continuer') + ' ' + icon('next');
    }

    function go(step) {
      index = Math.max(0, Math.min(visibleScreens(s).length - 1, index + step));
      draw(step < 0 ? 'fz-from-left' : 'fz-from-right');
      var title = $('.fz-title');
      title.focus({ preventScroll: true });
      var box = root.getBoundingClientRect();
      if (box.top < 70 || box.top > innerHeight * .45) root.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      root.dispatchEvent(new CustomEvent('devis:etape', { bubbles: true }));
    }
    function next() {
      if (busy) return;
      stopTimer();
      var missing = missingFor(current(), s);
      if (missing.length) { showMissing(missing); return; }
      if (index === visibleScreens(s).length - 1) send(); else go(1);
    }
    function advanceSoon() {
      stopTimer();
      // Le dernier écran n'est jamais envoyé automatiquement.
      if (index < visibleScreens(s).length - 1 && !missingFor(current(), s).length) timer = setTimeout(next, ADVANCE_DELAY);
    }
    function showError(text) { var box = $('.fz-error'); box.textContent = text; box.hidden = false; return box; }
    function showMissing(missing) {
      showError('Il manque : ' + missing.map(function (m) { return m[0]; }).join(', ') + '.');
      var target = $('[data-field="' + missing[0][1] + '"]') || $('[data-choice]');
      if (target) target.focus();
    }

    root.addEventListener('click', function (event) {
      var link = event.target.closest('a[data-projet]');
      if (link) { event.preventDefault(); start(link.getAttribute('data-projet')); return; }
      var choice = event.target.closest('[data-choice]');
      if (choice) {
        if (busy) return;
        var screen = current();
        choose(s, choice.getAttribute('data-choice'), choice.getAttribute('data-value'));
        root.querySelectorAll('[data-choice]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === choice)); });
        if (screen.after) {
          var extra = $('#fz-marqueAutre');
          if (s.marque === 'Autre' && !extra) { draw(); $('#fz-marqueAutre').focus(); return; }
          if (s.marque !== 'Autre' && extra) extra.closest('.fz-field').remove();
        }
        if (screen.id === 'marque' && s.marque === 'Autre') return;
        advanceSoon(); return;
      }
      var option = event.target.closest('[data-suggestion]');
      if (option) { pick(Number(option.getAttribute('data-suggestion'))); return; }
      if (event.target.closest('.fz-next')) next();
      if (event.target.closest('.fz-back') && !busy) go(-1);
    });

    root.addEventListener('input', function (event) {
      var key = event.target.getAttribute('data-field');
      if (!key) return;
      stopTimer();
      if (key === 'rgpd') s.rgpd = event.target.checked;
      else {
        if (key === 'codePostal') event.target.value = event.target.value.replace(/\D/g, '').slice(0, 5);
        s[key] = event.target.value;
      }
      if (key === 'adresse') search();
      if (!missingFor(current(), s).length) $('.fz-error').hidden = true;
    });
    // Champ quitté (ou rempli par le navigateur) : si tout est complet, on passe à la suite.
    root.addEventListener('change', function (event) {
      if (event.target.hasAttribute('data-photos')) {
        s.photos = s.photos.concat(Array.from(event.target.files || [])).slice(0, 8);
        draw(); return;
      }
      if (event.target.hasAttribute('data-field')) advanceSoon();
    });
    root.addEventListener('keydown', function (event) {
      if (event.target.id === 'fz-adresse' && addressKey(event)) return;
      if (event.key === 'Enter' && event.target.matches('input:not([type=checkbox]):not([type=file])')) { event.preventDefault(); next(); }
    });

    /* Adresse : service public de géocodage */
    function closeList() {
      var list = $('#fz-suggestions'), input = $('#fz-adresse');
      if (!list) return;
      list.hidden = true; active = -1;
      input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
    }
    function pick(i) {
      var match = suggestions[i];
      if (!match) return;
      clearTimeout(lookupTimer); request++;
      s.adresse = match.name; s.ville = match.city; s.codePostal = match.postcode;
      ['adresse', 'ville', 'codePostal'].forEach(function (key) { $('#fz-' + key).value = s[key]; });
      closeList(); $('.fz-error').hidden = true;
      $('#fz-adresse-help').textContent = 'Adresse sélectionnée.';
      advanceSoon();
      if (!timer) { var missing = missingFor(current(), s)[0]; if (missing) $('[data-field="' + missing[1] + '"]').focus(); }
    }
    function addressKey(event) {
      var list = $('#fz-suggestions');
      if (list.hidden) return false;
      if (event.key === 'Escape') { closeList(); return true; }
      if (event.key === 'Enter' && active >= 0) { event.preventDefault(); pick(active); return true; }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return false;
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + suggestions.length) % suggestions.length;
      Array.from(list.children).forEach(function (o, i) { o.setAttribute('aria-selected', String(i === active)); });
      event.target.setAttribute('aria-activedescendant', 'fz-suggestion-' + active);
      return true;
    }
    function search() {
      clearTimeout(lookupTimer);
      if (lookup) lookup.abort();
      suggestions = []; closeList();
      var id = ++request, text = s.adresse.trim();
      if (text.length < 4) return;
      lookupTimer = setTimeout(function () {
        var controller = lookup = new AbortController(), limit = setTimeout(function () { controller.abort(); }, 6000);
        // Sur une page de commune, la recherche favorise cette commune, sauf si une autre ville est écrite.
        var place = s.codePostal || s.ville ? s.codePostal + ' ' + s.ville : /,|\d{5}/.test(text) ? '' : cityHint;
        var params = new URLSearchParams({ q: (text + ' ' + place).trim(), index: 'address', limit: '5', autocomplete: '1' });
        fetch('https://data.geopf.fr/geocodage/search?' + params, { signal: controller.signal }).then(function (r) {
          if (!r.ok) throw new Error('recherche indisponible');
          return r.json();
        }).then(function (data) {
          var list = $('#fz-suggestions');
          if (id !== request || !list) return;
          var seen = {};
          suggestions = (data.features || []).map(function (f) { return f.properties || {}; }).filter(function (p) {
            var key = [p.name, p.postcode, p.city].join('|');
            if (seen[key] || !p.name || !p.city || !/^\d{5}$/.test(p.postcode) || ['housenumber', 'street'].indexOf(p.type) < 0) return false;
            return (seen[key] = true);
          });
          list.innerHTML = suggestions.map(function (p, i) {
            return '<div role="option" id="fz-suggestion-' + i + '" data-suggestion="' + i + '" aria-selected="false"><strong>' + esc(p.name) + '</strong> ' + esc(p.postcode + ' ' + p.city) + '</div>';
          }).join('');
          list.hidden = !suggestions.length;
          $('#fz-adresse').setAttribute('aria-expanded', String(!!suggestions.length));
          $('#fz-adresse-help').textContent = suggestions.length ? 'Choisissez votre adresse dans la liste.' : 'Adresse introuvable. Complétez les champs ci-dessous.';
        }).catch(function () {
          if (id === request && $('#fz-adresse-help')) $('#fz-adresse-help').textContent = 'Recherche indisponible. Complétez les champs ci-dessous.';
        }).finally(function () { clearTimeout(limit); });
      }, 280);
    }
    // Garde le champ actif pendant qu'on touche une proposition : sinon il est « quitté » avant le choix.
    root.addEventListener('mousedown', function (event) { if (event.target.closest('[data-suggestion]')) event.preventDefault(); });
    document.addEventListener('click', function (event) { if (!event.target.closest('.fz-search')) closeList(); });

    /* Envoi */
    async function send() {
      if (busy) return;
      var missing = allMissing(s);
      if (missing.length) { showMissing(missing); return; }
      busy = true;
      var button = $('.fz-next');
      button.disabled = true; button.textContent = 'Envoi en cours…'; $('.fz-error').hidden = true;
      try {
        var urls = [];
        for (var i = 0; i < s.photos.length; i++) {
          var form = new FormData();
          form.append('UPLOADCARE_PUB_KEY', UPLOADCARE_KEY); form.append('UPLOADCARE_STORE', '1'); form.append('file', s.photos[i]);
          var up = await (await fetch('https://upload.uploadcare.com/base/', { method: 'POST', body: form })).json();
          if (up.file) urls.push(UPLOADCARE_CDN + up.file + '/' + s.photos[i].name);
        }
        var res = await fetch(LEADS_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload(s, urls)) });
        if (!res.ok) throw new Error('Envoi du lead échoué');
        // La page de remerciement sert au suivi des conversions.
        try { sessionStorage.setItem('irvohm_lead_sent', '1'); } catch (e) {}
        location.href = '/demande-envoyee';
        return;
      } catch (error) { console.error('Erreur envoi:', error); }
      busy = false;
      button.disabled = false; button.textContent = 'Envoyer ma demande';
      showError('Votre demande n’a pas pu être envoyée. Vos réponses sont conservées. Réessayez ou appelez le ' + PHONE + '.').focus();
    }

    /* Départ avec un choix déjà fait : tuile, bouton d'une autre section ou /devis.html?projet=… */
    function start(projet) {
      if (busy || ['domicile', 'copropriete', 'entreprise'].indexOf(projet) < 0) return;
      if (s.logement !== projet) choose(s, 'logement', projet);
      index = 0; go(1);
    }
    document.addEventListener('click', function (event) {
      var link = event.target.closest('a[href="#mon-projet"][data-projet]');
      if (link && !root.contains(link)) { event.preventDefault(); start(link.getAttribute('data-projet')); }
    });

    var asked = new URLSearchParams(location.search).get('projet');
    if (['domicile', 'copropriete', 'entreprise'].indexOf(asked) >= 0) { choose(s, 'logement', asked); index = 1; }
    draw();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SCREENS: SCREENS, newState: newState, visibleScreens: visibleScreens, missingFor: missingFor, allMissing: allMissing, choose: choose, payload: payload, isPro: isPro, mount: mount };
    return;
  }
  document.querySelectorAll('[data-devis-funnel]').forEach(mount);
})(this);
