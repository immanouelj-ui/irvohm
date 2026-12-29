/* IRV'OHM — bandeau de consentement cookies (Google Consent Mode v2) */
(function () {
  'use strict';

  var STORAGE_KEY = 'irvohm_cookie_consent';

  function gtagUpdate(granted) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('consent', 'update', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
  }

  function getStoredChoice() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function storeChoice(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (e) {
      /* stockage indisponible (navigation privée...) : le bandeau réapparaîtra, sans casser le site */
    }
  }

  function injectStyles() {
    if (document.getElementById('irvohm-consent-style')) return;
    var style = document.createElement('style');
    style.id = 'irvohm-consent-style';
    style.textContent =
      '#irvohm-consent{position:fixed;left:16px;bottom:16px;z-index:89;display:flex;align-items:center;gap:6px 14px;' +
      'background:#fffdf9;border:1px solid #ddd3c1;border-radius:12px;box-shadow:0 6px 20px rgba(7,34,26,.12);' +
      'padding:6px 8px 6px 14px;font-family:Inter,Arial,sans-serif;opacity:0;transition:opacity .4s ease}' +
      '#irvohm-consent.irvohm-in{opacity:1}' +
      '#irvohm-consent p{margin:0;font-size:13px;line-height:1.4;color:#4a463b}' +
      '#irvohm-consent a{color:#4a463b;text-decoration:underline}' +
      '#irvohm-consent-actions{display:flex;gap:4px;flex:none}' +
      /* Accepter et Refuser ont exactement la même présentation. */
      '#irvohm-consent button{font:600 13px/1.3 Inter,Arial,sans-serif;min-height:44px;padding:8px 10px;border:0;' +
      'border-radius:8px;background:none;color:#006d37;cursor:pointer}' +
      '#irvohm-consent button:hover{background:#eef6f0}' +
      '#irvohm-consent-reopen{border:0;background:none;padding:8px 0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}' +
      '@media (max-width:768px){#irvohm-consent{left:8px;right:8px;bottom:8px;justify-content:space-between;padding-left:12px}' +
      /* Au-dessus de la barre fixe, quand la page en a une. */
      'body.devis-bar-on #irvohm-consent{bottom:calc(78px + env(safe-area-inset-bottom))}}' +
      /* Jamais par-dessus un formulaire en cours. */
      'body:has(.fz-started) #irvohm-consent{display:none}';
    document.head.appendChild(style);
  }

  function buildBanner() {
    var el = document.createElement('div');
    el.id = 'irvohm-consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Consentement aux cookies');
    el.innerHTML =
      '<p>Cookies de mesure d\'audience, sans publicité. <a href="/politique-confidentialite.html">Détails</a></p>' +
      '<div id="irvohm-consent-actions">' +
      '<button type="button" id="irvohm-refuse-cookies">Refuser</button>' +
      '<button type="button" id="irvohm-accept-cookies">Accepter</button>' +
      '</div>';
    return el;
  }

  function buildReopenButton() {
    var btn = document.createElement('button');
    btn.id = 'irvohm-consent-reopen';
    btn.type = 'button';
    btn.textContent = 'Gérer les cookies';
    return btn;
  }

  function init() {
 
    if (typeof window.gtag === 'function') {
      window.gtag('config', 'AW-18513056497');
    }
   injectStyles();
    var reopenBtn = buildReopenButton();
    // Le choix reste modifiable depuis le bas du pied de page, sans bouton flottant.
    (document.querySelector('.site-footer .sf-bottom') || document.body).appendChild(reopenBtn);

    var banner = null;

    function showBanner() {
      if (banner) return;
      banner = buildBanner();
      document.body.appendChild(banner);
      requestAnimationFrame(function () { banner.classList.add('irvohm-in'); });

      document.getElementById('irvohm-accept-cookies').addEventListener('click', function () {
        storeChoice('granted');
        gtagUpdate(true);
        hideBanner();
      });
      document.getElementById('irvohm-refuse-cookies').addEventListener('click', function () {
        storeChoice('denied');
        gtagUpdate(false);
        hideBanner();
      });
    }

    function hideBanner() {
      if (!banner) return;
      banner.classList.remove('irvohm-in');
      setTimeout(function () {
        if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
        banner = null;
      }, 350);
    }

    reopenBtn.addEventListener('click', function () {
      if (banner) { hideBanner(); } else { showBanner(); }
    });

    var stored = getStoredChoice();
    if (stored === 'granted') gtagUpdate(true);
    // Première visite : on laisse d'abord regarder la page.
    else if (stored !== 'denied') setTimeout(showBanner, 4000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
