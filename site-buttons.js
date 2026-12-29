// Boutons « Aimant lumineux » : les boutons de devis suivent la souris et une lumière la suit à l'intérieur.
// Sans dépendance. Chargé par le pied de page partagé. La propriété CSS `translate` reste indépendante
// des `transform` déjà utilisés au survol et par GSAP.
(function () {
  if (!window.matchMedia || !window.CSS || !CSS.supports('translate', '1px')) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var selector = '.btn-hero-primary,.btn-solid,.btn-emerald,.btn-cta-main,.mob-cta,.cta-pill,.btn-primary.gradient-brand,.sf-cta';
  var items = [].map.call(document.querySelectorAll(selector), function (el) {
    var small = el.matches('.cta-pill,.btn-primary');
    el.classList.add('aimant');
    return { el: el, max: small ? 7 : 14, reach: small ? 10 : 20, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, near: false };
  });
  if (!items.length) return;
  var mouse = null, frame = 0, last = 0;

  function clamp(value, max) { return Math.max(-max, Math.min(max, value)); }

  function aim(item) {
    item.near = false; item.tx = 0; item.ty = 0;
    if (!mouse || reduced.matches) return;
    var r = item.el.getBoundingClientRect();
    if (!r.width) return;
    // Position au repos : le déplacement en cours est retiré, sinon le bouton tremble.
    var dx = mouse.x - (r.left + r.width / 2 - item.x), dy = mouse.y - (r.top + r.height / 2 - item.y);
    if (Math.abs(dx) > r.width / 2 + item.reach || Math.abs(dy) > r.height / 2 + item.reach) return;
    item.near = true;
    item.tx = clamp(dx * .2, item.max); item.ty = clamp(dy * .35, item.max * .7);
    item.el.style.setProperty('--mx', (mouse.x - r.left).toFixed(1) + 'px');
    item.el.style.setProperty('--my', (mouse.y - r.top).toFixed(1) + 'px');
  }

  function tick(now) {
    var dt = Math.max(.001, Math.min((now - last) / 1000, .032)), moving = false;
    last = now;
    items.forEach(function (item) {
      // Ressort : suit doucement la souris, revient avec un léger rebond.
      var k = item.near ? 170 : 210, c = item.near ? 24 : 13;
      item.vx += ((item.tx - item.x) * k - item.vx * c) * dt;
      item.vy += ((item.ty - item.y) * k - item.vy * c) * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      if (Math.abs(item.tx - item.x) + Math.abs(item.ty - item.y) + (Math.abs(item.vx) + Math.abs(item.vy)) / 20 < .08) {
        item.x = item.tx; item.y = item.ty; item.vx = item.vy = 0;
      } else moving = true;
      item.el.style.translate = item.x || item.y ? item.x.toFixed(2) + 'px ' + item.y.toFixed(2) + 'px' : '';
    });
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  function update() {
    items.forEach(aim);
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    mouse = { x: e.clientX, y: e.clientY }; update();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { mouse = null; update(); });
  addEventListener('scroll', function () { if (mouse) update(); }, { passive: true });
})();
