/* IRV'OHM — avis Google de l'accueil.
   La fiche et le bouton « Laisser un avis » sont dans le HTML. Ce script ajoute la note et les avis
   quand Google les fournit, et la carte seulement quand le visiteur la demande. */
(function () {
  'use strict';
  var section = document.getElementById('avis');
  if (!section) return;

  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function stars(rating) {
    var el = make('span', 'avis-stars');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', String(rating).replace('.', ',') + ' sur 5');
    el.style.setProperty('--note', rating / 5 * 100 + '%');
    return el;
  }

  function show(data) {
    var note = section.querySelector('.avis-note');
    note.append(make('strong', '', Number(data.rating).toFixed(1).replace('.', ',')), stars(data.rating),
      make('span', '', data.total + ' avis Google'));
    note.hidden = false;

    var list = section.querySelector('.avis-list');
    data.reviews.forEach(function (review) {
      var item = make('li', 'avis-item');
      var head = make('p', 'avis-author');
      var name = make(/^https:\/\/www\.google\.com\//.test(review.url || '') ? 'a' : 'strong', '', review.author);
      if (name.tagName === 'A') { name.href = review.url; name.target = '_blank'; name.rel = 'noopener noreferrer'; }
      head.append(name, make('span', '', review.when));
      item.append(head, stars(review.rating));
      if (review.text) item.append(make('p', 'avis-text', review.text));
      list.append(item);
    });
    if (data.reviews.length) {
      list.hidden = false;
      section.querySelector('.avis-source').hidden = false;
    }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function load() {
    fetch('/api/reviews').then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) { if (data && data.available) show(data); })
      .catch(function () { /* La fiche et le bouton suffisent. */ });
  }
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (entry) { return entry.isIntersecting; })) { observer.disconnect(); load(); }
    }, { rootMargin: '800px' });
    observer.observe(section);
  } else load();

  // Google peut déposer des cookies avec sa carte : elle n'est chargée qu'au clic.
  var button = section.querySelector('.avis-map button');
  button.hidden = false;
  button.addEventListener('click', function () {
    var frame = make('iframe');
    frame.title = 'Fiche Google d’IRV’OHM sur la carte';
    frame.src = 'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s15999557478281879568!3m1!1sfr!5m1!1sfr';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    frame.tabIndex = 0;
    button.parentElement.replaceChildren(frame);
    frame.focus();
  });
})();
