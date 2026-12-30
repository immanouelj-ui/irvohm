/* IRV'OHM — effets communs à toutes les pages : menu, barre de lecture, cartes qui suivent la souris,
   exemples d'installation en grand. Les styles sont à la fin de site-chrome.css. */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Menu : panneau plein écran sur téléphone, pastille qui suit la souris sur ordinateur.
     Sans JavaScript, le panneau s'ouvre et se ferme quand même (élément <details>). */
  (function () {
    var root = document.documentElement, menu = document.querySelector('.mn-menu'), timer;
    if (!menu) return;
    var button = menu.querySelector('summary');
    function finish() { clearTimeout(timer); menu.classList.remove('ferme'); menu.open = false; }
    function close() {
      if (!menu.open || menu.classList.contains('ferme')) return;
      root.classList.remove('menu-ouvert');
      if (calm.matches) { finish(); return; }
      menu.classList.add('ferme');
      timer = setTimeout(finish, 210);
    }
    button.addEventListener('click', function (e) {
      if (!menu.open) return;
      e.preventDefault();
      if (menu.classList.contains('ferme')) { clearTimeout(timer); menu.classList.remove('ferme'); root.classList.add('menu-ouvert'); } else close();
    });
    menu.addEventListener('toggle', function () { root.classList.toggle('menu-ouvert', menu.open && !menu.classList.contains('ferme')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { close(); button.focus(); } });
    menu.addEventListener('focusout', function (e) { if (e.relatedTarget && !menu.contains(e.relatedTarget)) close(); });
    menu.addEventListener('click', function (e) {
      var link = e.target.closest('a');
      if (link && link.getAttribute('href').charAt(0) === '#') { root.classList.remove('menu-ouvert'); finish(); }
    });
    // Retour en arrière du navigateur : la page revient avec le menu fermé.
    addEventListener('pageshow', function (e) { if (e.persisted) { root.classList.remove('menu-ouvert'); finish(); } });
    matchMedia('(min-width: 1001px)').addEventListener('change', function (e) { if (e.matches) { root.classList.remove('menu-ouvert'); finish(); } });

    var nav = document.querySelector('.mn-nav');
    if (calm.matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var pill = document.createElement('span'), shown = false;
    pill.className = 'mn-glisse';
    nav.insertBefore(pill, nav.firstChild);
    nav.addEventListener('pointerover', function (e) {
      var link = e.target.closest('a');
      if (!link) return;
      if (link.hasAttribute('aria-current')) { pill.style.opacity = 0; shown = false; return; }
      if (!shown) pill.style.transition = 'opacity .2s';
      pill.style.width = link.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + link.offsetLeft + 'px)';
      if (!shown) { void pill.offsetWidth; pill.style.transition = ''; }
      pill.style.opacity = 1; shown = true;
    });
    nav.addEventListener('pointerleave', function () { pill.style.opacity = 0; shown = false; });
  })();

  /* Barre de lecture en haut de page. */
  (function () {
    var bar = document.createElement('div'), queued = false;
    bar.className = 'barre-lecture';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    function update() {
      queued = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    update();
  })();

  /* Souris : les photos s'inclinent un peu, une lueur suit le pointeur sur les cartes claires. */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm.matches) {
    document.querySelectorAll('.place, .service-card, .svc').forEach(function (card) {
      card.classList.add('penche');
      card.parentElement.classList.add('penche-cadre');
      var box;
      card.addEventListener('pointerenter', function () { box = card.getBoundingClientRect(); });
      card.addEventListener('pointermove', function (e) {
        // La position est relue après un défilement : la carte a bougé sous la souris.
        if (!box || !card.classList.contains('suit')) { box = card.getBoundingClientRect(); card.classList.add('suit'); }
        var x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
        var tilt = Math.min(1, Math.hypot(x, y) * 1.6) * (box.width > 480 ? 3 : 6);
        card.style.rotate = tilt < .05 ? '' : (-y).toFixed(3) + ' ' + x.toFixed(3) + ' 0 ' + tilt.toFixed(2) + 'deg';
      });
      card.addEventListener('pointerleave', function () { card.classList.remove('suit'); card.style.rotate = ''; });
      addEventListener('scroll', function () { card.classList.remove('suit'); }, { passive: true });
    });
    document.querySelectorAll('.adv-card, .city-feat-card, .home-guide-card, .bento-card:not(.dark):not(.blue)').forEach(function (card) {
      card.classList.add('halo');
      card.addEventListener('pointermove', function (e) {
        var box = card.getBoundingClientRect();
        card.style.setProperty('--hx', (e.clientX - box.left) + 'px');
        card.style.setProperty('--hy', (e.clientY - box.top) + 'px');
      });
    });
  }

  /* Exemples d'installation : un appui ouvre l'image en grand. */
  var places = Array.from(document.querySelectorAll('.place'));
  if (!places.length || !window.HTMLDialogElement) return;

  var arrow = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var view = document.createElement('dialog');
  view.className = 'vue';
  view.setAttribute('aria-label', 'Exemples d’installation');
  view.innerHTML = '<div class="vue-cadre"><figure><img alt="" width="1344" height="756"/><figcaption aria-live="polite"><strong></strong><span></span></figcaption></figure>'
    + '<div class="vue-nav"><button type="button" data-pas="-1" aria-label="Image précédente">' + arrow('M15 5l-7 7 7 7') + '</button><span class="vue-compte"></span>'
    + '<button type="button" data-pas="1" aria-label="Image suivante">' + arrow('M9 5l7 7-7 7') + '</button></div></div>'
    + '<button type="button" class="vue-fermer" aria-label="Fermer">' + arrow('M6 6l12 12M18 6L6 18') + '</button>';
  document.body.appendChild(view);
  var big = view.querySelector('img'), index = 0, closing = false;
  var EASE = 'cubic-bezier(.16,1,.3,1)';

  function show(i) {
    index = (i + places.length) % places.length;
    var img = places[index].querySelector('img');
    // La vignette est déjà chargée : elle s'affiche en attendant la grande image.
    big.style.background = '#06324c url("' + (img.currentSrc || img.src) + '") center/cover';
    big.src = img.getAttribute('src');
    big.alt = img.alt;
    view.querySelector('strong').textContent = places[index].querySelector('strong').textContent;
    view.querySelector('figcaption span').textContent = places[index].querySelector('span').textContent;
    view.querySelector('.vue-compte').textContent = (index + 1) + ' / ' + places.length;
  }

  // De la vignette vers la grande image : même cadrage au départ, sans déformation.
  function fromThumb() {
    var a = places[index].getBoundingClientRect(), b = big.getBoundingClientRect();
    if (!b.width || a.bottom < 0 || a.top > innerHeight || a.right < 0 || a.left > innerWidth) return { opacity: 0, transform: 'scale(.94)' };
    var s = Math.max(a.width / b.width, a.height / b.height);
    var x = (b.width - a.width / s) / 2, y = (b.height - a.height / s) / 2;
    return {
      transform: 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + s + ')',
      clipPath: 'inset(' + y + 'px ' + x + 'px round ' + 22 / s + 'px)'
    };
  }

  function open(i) {
    show(i);
    var gap = innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = 'hidden';
    if (gap) document.documentElement.style.paddingRight = gap + 'px';
    view.showModal();
    if (calm.matches || !big.animate) return;
    big.animate([fromThumb(), { transform: 'none', clipPath: 'inset(0 0 round 18px)', opacity: 1 }], { duration: 480, easing: EASE });
    view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, pseudoElement: '::backdrop' });
  }

  function close() {
    if (closing || !view.open) return;
    if (calm.matches || !big.animate) { view.close(); return; }
    closing = true;
    view.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards', pseudoElement: '::backdrop' });
    var out = big.animate([{ transform: 'none', clipPath: 'inset(0 0 round 18px)', opacity: 1 }, fromThumb()], { duration: 260, easing: 'ease-in-out', fill: 'forwards' });
    out.onfinish = out.oncancel = function () { view.close(); };
  }

  view.addEventListener('close', function () {
    closing = false;
    view.getAnimations({ subtree: true }).forEach(function (a) { a.oncancel = null; a.cancel(); });
    document.documentElement.style.overflow = '';
    document.documentElement.style.paddingRight = '';
  });
  view.addEventListener('cancel', function (e) { e.preventDefault(); close(); });

  function step(by) {
    show(index + by);
    if (!calm.matches && big.animate) big.animate([{ opacity: 0, transform: 'translateX(' + by * 40 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
  }
  view.addEventListener('click', function (e) {
    var by = e.target.closest('[data-pas]');
    if (by) step(Number(by.dataset.pas));
    else if (!e.target.closest('figure, .vue-nav') || e.target.closest('.vue-fermer')) close();
  });
  view.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  // Sur téléphone, on glisse l'image pour passer à la suivante.
  var startX = null, startY = 0;
  view.addEventListener('touchstart', function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; startY = e.touches[0].clientY; }, { passive: true });
  view.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });

  places.forEach(function (place, i) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'place-open';
    button.setAttribute('aria-label', 'Voir en grand : ' + place.querySelector('strong').textContent);
    button.addEventListener('click', function () { open(i); });
    place.appendChild(button);
  });
})();
