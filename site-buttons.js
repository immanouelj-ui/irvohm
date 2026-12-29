// Boutons « câble et vague », avec la prise T2S (Type 2 à obturateurs), et câble du haut de page.
// - La couleur se répand depuis la souris, et le bouton la suit un peu.
// - Une fiche Type 2 vient se brancher : les obturateurs s'ouvrent, les 7 contacts s'allument, le courant passe.
// - Le scénario change à chaque fois. Sans souris (téléphone), il se joue quand le bouton arrive à l'écran.
// Sans dépendance, chargé par le pied de page partagé. Rien ne bouge si « réduire les animations » est activé.
(function () {
  'use strict';
  if (!window.matchMedia || !window.CSS || !CSS.supports('translate', '1px') || !Element.prototype.animate) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var hasMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Câble du haut de page : le courant ne passe pas toujours de la même façon ---------- */
  document.querySelectorAll('.home-cable .cable-live').forEach(function (path) {
    if (reduced.matches) return;
    var length = path.getTotalLength(), previous = -1;
    var flows = [
      { dash: '90', time: 4400 },                       // une impulsion
      { dash: '30 46 30 46 30', time: 3800 },           // trois impulsions
      { dash: '260', time: 5200 },                      // une longue charge
      { dash: '60', time: 3000, back: true },           // retour, comme une voiture qui redonne du courant
      { dash: '14 26 14 26 14 26 14 26 14', time: 5000 }
    ];
    (function next() {
      var index;
      do { index = Math.floor(Math.random() * flows.length); } while (index === previous);
      previous = index;
      var flow = flows[index], size = flow.dash.split(' ').reduce(function (sum, n) { return sum + Number(n); }, 0);
      path.style.opacity = .95;
      path.style.strokeDasharray = flow.dash + ' ' + (length + size) + (flow.dash.split(' ').length % 2 ? '' : ' 0');
      var frames = [{ strokeDashoffset: size }, { strokeDashoffset: -length }];
      path.style.strokeDashoffset = flow.back ? size : -length;
      path.animate(flow.back ? frames.reverse() : frames, { duration: flow.time, easing: 'linear' }).onfinish = function () {
        path.style.opacity = 0;
        setTimeout(next, 500 + Math.random() * 900);
      };
    })();
  });

  /* ---------- Boutons ---------- */
  var selector = '.btn-hero-primary,.btn-solid,.btn-emerald,.btn-cta-main,.mob-cta,.cta-pill,.btn-primary.gradient-brand,.sf-cta';
  var small = '.mob-cta,.cta-pill,.btn-primary,.sf-cta';
  // Face de la prise : méplat en haut, deux petits contacts puis cinq grands, cachés par les obturateurs.
  var pins = [[12.4, 10.3, 1.5], [19.6, 10.3, 1.5], [8.4, 16, 2.3], [16, 16, 2.3], [23.6, 16, 2.3], [12, 22.3, 2.3], [20, 22.3, 2.3]];
  var orders = [[0, 1, 2, 3, 4, 5, 6], [3, 3, 2, 1, 2, 2, 2], [6, 5, 4, 3, 2, 1, 0], [0, 1, 6, 0, 2, 5, 3]];
  var scenes = [
    { side: 'right', bend: 34, flow: 'full', order: 0 },
    { side: 'bottom', bend: 26, flow: 'pulses', order: 1 },
    { side: 'right', loop: true, bend: 12, flow: 'pulses', order: 2 },
    { side: 'top', bend: -30, flow: 'full', order: 3 },
    { side: 'bottom', bend: -34, flow: 'full', order: 2 },
    { side: 'right', bend: -38, flow: 'pulses', order: 1 }
  ];
  var turn = Math.floor(Math.random() * scenes.length), count = 0;
  var PLUG = 38, AWAY = 46;

  function svg(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    for (var key in attrs) el.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(el);
    return el;
  }

  function socket() {
    var id = 'prise-' + (++count), shape = 'M6.6 5.4H25.4A14 14 0 1 1 6.6 5.4Z';
    var el = svg('svg', { viewBox: '0 0 32 32', 'class': 'prise', 'aria-hidden': 'true' });
    svg('path', { d: shape }, svg('clipPath', { id: id }, el));
    svg('path', { d: shape, 'class': 'prise-fond' }, el);
    pins.forEach(function (p) { svg('circle', { cx: p[0], cy: p[1], r: p[2], 'class': 'prise-pin' }, el); });
    var doors = svg('g', { 'clip-path': 'url(#' + id + ')' }, el);
    svg('path', { d: 'M0 0H16V32H0Z', 'class': 'prise-volet' }, doors);
    svg('path', { d: 'M16 0H32V32H16Z', 'class': 'prise-volet' }, doors);
    svg('path', { d: shape, 'class': 'prise-bord' }, el);
    return el;
  }

  var items = [].map.call(document.querySelectorAll(selector), function (el) {
    var mini = el.matches(small);
    el.classList.add('branche');
    var wave = document.createElement('span');
    wave.className = 'onde'; wave.setAttribute('aria-hidden', 'true');
    wave.appendChild(document.createElement('i'));
    el.insertBefore(wave, el.firstChild);
    var item = { el: el, mini: mini, max: mini ? 7 : 14, reach: mini ? 10 : 20, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, near: false,
      d: AWAY, vd: 0, on: false, linked: false };
    if (!mini) {
      item.face = socket();
      var icon = el.querySelector('.ic');
      if (icon) icon.replaceWith(item.face); else el.appendChild(item.face);
      // Dessin de la fiche et du câble : hors du bouton, sans jamais gêner le clic.
      item.svg = svg('svg', { 'class': 'fiche', 'aria-hidden': 'true' });
      item.cable = svg('path', { 'class': 'fiche-cable' }, item.svg);
      item.live = svg('path', { 'class': 'fiche-courant' }, item.svg);
      item.plug = svg('g', {}, item.svg);
      svg('path', { d: 'M0-6H9V6H0Z', 'class': 'fiche-nez' }, item.plug);
      svg('path', { d: 'M8-9.5H25C32-9.5 36-6 38-3V3C36 6 32 9.5 25 9.5H8Z', 'class': 'fiche-corps' }, item.plug);
      svg('path', { d: 'M13-9.5V9.5', 'class': 'fiche-bague' }, item.plug);
      el.appendChild(item.svg);
    }
    return item;
  });
  if (!items.length || reduced.matches) return;
  var mouse = null, frame = 0, last = 0;

  function clamp(value, max) { return Math.max(-max, Math.min(max, value)); }

  // Une place est libre si rien d'autre que le fond de la section ne s'y trouve (texte, bouton voisin…).
  function free(item, scene) {
    var side = scene.side;
    var r = item.el.getBoundingClientRect(), offsets = side === 'right' ? [12, 45, 80, 105] : [8, 34, 62, 76, 92];
    return offsets.every(function (o) {
      return [-13, 13].every(function (w) {
        if (o > 70) w += scene.bend * (o > 80 ? 1 : .7); // le câble s'écarte en s'éloignant
        var x = side === 'right' ? r.right + o : r.right - 36 + w;
        var y = side === 'right' ? r.top + r.height / 2 + w : side === 'bottom' ? r.bottom + o : r.top - o;
        if (y < 0 || y > innerHeight) return side !== 'top';
        var hit = document.elementFromPoint(x, y);
        return hit && hit !== item.el && hit.contains(item.el);
      });
    });
  }

  function setup(item) {
    for (var i = 0; i < scenes.length; i++) {
      var scene = scenes[(turn + i) % scenes.length];
      if (scene === item.scene || !free(item, scene)) continue;
      turn = (turn + i + 1) % scenes.length;
      return place(item, scene);
    }
    if (item.scene && free(item, item.scene)) return place(item, item.scene);
    item.scene = null; item.svg.style.display = 'none';
    order(item, Math.floor(Math.random() * orders.length));
  }

  function order(item, index) {
    item.face.querySelectorAll('.prise-pin').forEach(function (pin, i) { pin.style.transitionDelay = orders[index][i] * 70 + 'ms'; });
  }

  function place(item, scene) {
    var w = item.el.offsetWidth, h = item.el.offsetHeight, r = item.el.getBoundingClientRect();
    item.scene = scene; order(item, scene.order);
    var s = item.svg.style, right = scene.side === 'right';
    item.w = right ? Math.min(230, document.documentElement.clientWidth - r.right - 16) : 150;
    item.h = right ? 170 : 112;
    s.display = ''; s.width = item.w + 'px'; s.height = item.h + 'px';
    s.left = right ? w + 'px' : w - 36 - item.w / 2 + 'px';
    s.top = right ? (h - item.h) / 2 + 'px' : scene.side === 'bottom' ? h + 'px' : -item.h + 'px';
    var mask = 'linear-gradient(to ' + scene.side + ',#000 55%,transparent)';
    s.webkitMaskImage = mask; s.maskImage = mask;
    item.live.setAttribute('class', 'fiche-courant ' + scene.flow);
  }

  function draw(item) {
    var scene = item.scene;
    if (!scene) return;
    // Repère local : u s'éloigne du bouton, v est la perpendiculaire.
    var side = scene.side, angle = side === 'right' ? 0 : side === 'bottom' ? 90 : -90;
    function at(u, v) {
      return side === 'right' ? u.toFixed(1) + ' ' + (item.h / 2 + v).toFixed(1)
        : (item.w / 2 + v).toFixed(1) + ' ' + (side === 'bottom' ? u : item.h - u).toFixed(1);
    }
    var start = item.d + PLUG, far = side === 'right' ? Math.max(item.w, 120) + 20 : item.h + 16;
    // Le bout du câble reste à sa place : c'est le bouton qui tire dessus en suivant la souris.
    var pullU = side === 'right' ? item.x : side === 'bottom' ? item.y : -item.y, pullV = side === 'right' ? item.y : item.x;
    var path = 'M' + at(start - 3, 0);
    if (scene.loop) path += 'C' + at(start + 58, 2) + ',' + at(start + 66, -50) + ',' + at(start + 38, -50) + 'S' + at(start + 16, 6) + ',' + at(far + 40 - pullU, scene.bend - pullV);
    else path += 'C' + at(start + 26, 0) + ',' + at(far - 46, scene.bend - pullV) + ',' + at(far - pullU, scene.bend - pullV);
    item.cable.setAttribute('d', path); item.live.setAttribute('d', path);
    item.plug.setAttribute('transform', 'translate(' + at(item.d - 6, 0) + ') rotate(' + angle + ')');
    item.svg.style.opacity = Math.max(0, Math.min(1, (AWAY - item.d) / 18)).toFixed(2);
  }

  function plug(item, on) {
    if (item.mini || item.on === on) return;
    if (on && item.d > AWAY - 4) setup(item);
    item.on = on;
    item.el.classList.toggle('ouvert', on);
    if (!on) link(item, false);
    else if (!item.scene) setTimeout(function () { if (item.on) link(item, true); }, 300);
    run();
  }

  function link(item, on) {
    if (item.linked === on) return;
    item.linked = on;
    item.el.classList.toggle('charge', on);
    // Sans souris, la vague part de la prise au moment du branchement.
    if (on && item.auto) wave(item, item.face.getBoundingClientRect(), true);
  }

  function wave(item, from, on) {
    var r = item.el.getBoundingClientRect(), x = from.width ? from.left + from.width / 2 : from.x, y = from.width ? from.top + from.height / 2 : from.y;
    item.el.style.setProperty('--mx', (x - r.left).toFixed(1) + 'px');
    item.el.style.setProperty('--my', (y - r.top).toFixed(1) + 'px');
    item.el.style.setProperty('--rayon', (Math.hypot(r.width, r.height) * 1.05).toFixed(0) + 'px');
    if (on) item.el.getBoundingClientRect();
    item.el.classList.toggle('vague', on);
  }

  function aim(item) {
    item.near = false; item.tx = 0; item.ty = 0;
    if (!mouse) return;
    var r = item.el.getBoundingClientRect();
    if (!r.width) return;
    // Position au repos : le déplacement en cours est retiré, sinon le bouton tremble.
    var dx = mouse.x - (r.left + r.width / 2 - item.x), dy = mouse.y - (r.top + r.height / 2 - item.y);
    if (Math.abs(dx) > r.width / 2 + item.reach || Math.abs(dy) > r.height / 2 + item.reach) return;
    item.near = true;
    item.tx = clamp(dx * .2, item.max); item.ty = clamp(dy * .35, item.max * .7);
  }

  function tick(now) {
    var dt = Math.max(.001, Math.min((now - last) / 1000, .032)), moving = false;
    last = now;
    items.forEach(function (item) {
      // Ressort : suit doucement la souris, revient avec un léger rebond.
      var k = item.near ? 170 : 210, c = item.near ? 24 : 13, active = false;
      item.vx += ((item.tx - item.x) * k - item.vx * c) * dt;
      item.vy += ((item.ty - item.y) * k - item.vy * c) * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      if (Math.abs(item.tx - item.x) + Math.abs(item.ty - item.y) + (Math.abs(item.vx) + Math.abs(item.vy)) / 20 < .08) {
        item.x = item.tx; item.y = item.ty; item.vx = item.vy = 0;
      } else active = true;
      item.el.style.translate = item.x || item.y ? item.x.toFixed(2) + 'px ' + item.y.toFixed(2) + 'px' : '';
      if (item.scene) {
        var goal = item.on ? 0 : AWAY;
        item.vd += ((goal - item.d) * (item.on ? 90 : 120) - item.vd * (item.on ? 15 : 20)) * dt;
        item.d += item.vd * dt;
        if (item.on && item.d <= 0) { item.d = 0; item.vd = 0; link(item, true); }
        if (Math.abs(goal - item.d) + Math.abs(item.vd) / 20 < .1) { item.d = goal; item.vd = 0; if (item.on) link(item, true); } else active = true;
        if (active) draw(item);
      }
      moving = moving || active;
    });
    if (!moving) items.forEach(draw);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  function run() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function update() { items.forEach(aim); run(); }

  items.forEach(function (item) {
    var el = item.el;
    function enter(from) { item.auto = false; clearTimeout(item.timer); wave(item, from, true); plug(item, true); }
    function leave(from) { wave(item, from, false); plug(item, false); }
    el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') enter({ x: e.clientX, y: e.clientY }); });
    el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave({ x: e.clientX, y: e.clientY }); });
    el.addEventListener('focus', function () { if (el.matches(':focus-visible')) enter(el.getBoundingClientRect()); });
    el.addEventListener('blur', function () { if (!el.matches(':hover')) leave(el.getBoundingClientRect()); });
  });

  // Démonstration discrète quand le bouton arrive à l'écran, avec un autre scénario à chaque passage.
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var item = items.filter(function (i) { return i.el === entry.target; })[0];
        clearTimeout(item.timer);
        if (!entry.isIntersecting) { if (item.auto) { item.auto = false; plug(item, false); item.el.classList.remove('vague'); } return; }
        item.timer = setTimeout(function () {
          if (item.on) return;
          item.auto = true; plug(item, true);
          item.timer = setTimeout(function () {
            if (!item.auto) return;
            wave(item, item.face.getBoundingClientRect(), false); plug(item, false); item.auto = false;
          }, 4200);
        }, 700);
      });
    }, { rootMargin: '-18% 0px -18% 0px', threshold: 1 });
    items.forEach(function (item) { if (!item.mini) seen.observe(item.el); });
  }

  if (!hasMouse) return;
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    mouse = { x: e.clientX, y: e.clientY }; update();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { mouse = null; update(); });
  addEventListener('scroll', function () { if (mouse) update(); }, { passive: true });
})();
