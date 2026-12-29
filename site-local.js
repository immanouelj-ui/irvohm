/* IRV'OHM — animations des pages locales, sans GSAP pour rester légères sur téléphone :
   câble, chiffres et étapes qui s'allument au défilement. Sans JavaScript, tout est déjà visible. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  document.querySelectorAll('.home-cable .cable-live').forEach(function (path) {
    if (!path.animate) return;
    var length = path.getTotalLength();
    path.style.opacity = .95;
    path.style.strokeDasharray = '90 ' + length;
    path.animate([{ strokeDashoffset: 90 }, { strokeDashoffset: -length, offset: .88 }, { strokeDashoffset: -length }], { duration: 4800, iterations: Infinity });
  });

  var counters = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      counters.unobserve(entry.target);
      var el = entry.target, end = Number(el.dataset.count), start = performance.now();
      requestAnimationFrame(function step(now) {
        var p = Math.min(Math.max(now - start, 0) / 1400, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      });
    });
  });
  document.querySelectorAll('[data-count]').forEach(function (el) { counters.observe(el); });

  document.querySelectorAll('.charge-steps').forEach(function (list) {
    var steps = list.querySelectorAll('.charge-step'), queued = false;
    function update() {
      queued = false;
      var box = list.getBoundingClientRect();
      var progress = Math.max(0, Math.min(1, (innerHeight * .78 - box.top) / (box.height + innerHeight * .23)));
      list.style.setProperty('--charge', progress);
      steps.forEach(function (step, i) { step.classList.toggle('is-on', progress >= i / steps.length + .02); });
    }
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  });
})();
