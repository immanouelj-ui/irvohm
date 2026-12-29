/* IRV'OHM — animations GSAP des pages principales.
   Le contenu reste visible sans JavaScript, sans GSAP ou avec « réduire les animations » :
   la classe .js-motion (posée dans <head>) est la seule à masquer un élément avant son entrée. */
(function () {
  'use strict';
  var root = document.documentElement;
  window.__irvMotion = true;

  if (!root.classList.contains('js-motion')) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('js-motion'); return; }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  try { init(); } catch (error) {
    root.classList.remove('js-motion');
    ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
    gsap.set('.reveal, .stagger > *, .reveal-stagger > *', { clearProps: 'all' });
  }

  function enter(targets, vars) {
    gsap.fromTo(targets, { autoAlpha: 0, y: vars.y || 28 }, {
      autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: vars.stagger || 0,
      scrollTrigger: { trigger: vars.trigger || targets, start: 'top 86%', once: true },
      // On rend la main au CSS : les effets de survol des cartes restent actifs.
      onComplete: function () {
        gsap.utils.toArray(targets).forEach(function (el) { el.classList.add('is-in'); });
        gsap.set(targets, { clearProps: 'all' });
      }
    });
  }

  function init() {
    gsap.utils.toArray('.reveal').forEach(function (el) { enter(el, {}); });
    gsap.utils.toArray('.stagger, .reveal-stagger').forEach(function (group) {
      enter(Array.from(group.children), { trigger: group, stagger: 0.1, y: 34 });
    });

    // Compteurs : la valeur finale est déjà écrite dans le HTML.
    gsap.utils.toArray('[data-count]').forEach(function (el) {
      var end = Number(el.dataset.count);
      var counter = { n: 0 };
      gsap.to(counter, {
        n: end, duration: 1.6, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        onUpdate: function () { el.textContent = Math.round(counter.n); }
      });
    });

    // Formulaire de l'accueil : entrée, puis courant qui circule dans le câble.
    var card = document.querySelector('.home-hero .fz');
    if (card) {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(card, { autoAlpha: 0, x: 48, duration: 0.9, clearProps: 'all' }, 0.15)
        .from(card.querySelectorAll('.fz-opt'), { autoAlpha: 0, y: 18, duration: 0.5, stagger: 0.09, clearProps: 'all' }, 0.5);
    }
    gsap.utils.toArray('.cable-live').forEach(function (path) {
      var length = path.getTotalLength();
      gsap.set(path, { strokeDasharray: '90 ' + length, strokeDashoffset: 90 });
      gsap.to(path, { strokeDashoffset: -length, duration: 4.2, ease: 'none', repeat: -1, repeatDelay: 0.6 });
    });

    // Léger effet de profondeur sur les photos.
    gsap.utils.toArray('[data-parallax]').forEach(function (el) {
      gsap.fromTo(el, { yPercent: -5 }, {
        yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // Étapes : la ligne se charge au défilement et allume chaque étape.
    gsap.utils.toArray('.charge-steps').forEach(function (list) {
      var steps = list.querySelectorAll('.charge-step');
      steps.forEach(function (step) { step.classList.remove('is-on'); });
      gsap.fromTo(list, { '--charge': 0 }, {
        '--charge': 1, ease: 'none',
        scrollTrigger: {
          trigger: list, start: 'top 78%', end: 'bottom 55%', scrub: 0.5,
          onUpdate: function (self) {
            steps.forEach(function (step, i) {
              step.classList.toggle('is-on', self.progress >= (i / steps.length) + 0.02);
            });
          }
        }
      });
    });

    // Barres de charge de la page Entreprises.
    gsap.utils.toArray('.charge-fill').forEach(function (bar, i) {
      gsap.from(bar, {
        scaleX: 0, transformOrigin: 'left center', duration: 1.2, delay: i * 0.15, ease: 'power2.out',
        scrollTrigger: { trigger: '.charge-viz', start: 'top 85%', once: true }
      });
    });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();

/* Vidéo de l'accueil : grands écrans seulement, en pause hors de l'écran. */
(function () {
  'use strict';
  var video = document.getElementById('hero-video');
  if (!video || !('IntersectionObserver' in window)) return;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (saveData || window.innerWidth < 768 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [['webm', 'video/webm'], ['mp4', 'video/mp4']].forEach(function (format) {
    var source = document.createElement('source');
    source.src = video.getAttribute('data-' + format[0]);
    source.type = format[1];
    video.appendChild(source);
  });
  video.addEventListener('playing', function () { video.classList.add('is-visible'); }, { once: true });
  video.load();
  new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) {
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function () {});
    } else { video.pause(); }
  }).observe(video);
})();
