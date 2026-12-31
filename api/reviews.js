// Avis de la fiche Google d'IRV'OHM, lus par /site-avis.js.
// Projet Google Cloud « irvohm », avec facturation active et « Places API (New) ».

// Provisoire, à la demande de Manu : cette clé est publique ici. Pour la remettre dans Vercel, créer une nouvelle clé,
// l'enregistrer dans GOOGLE_PLACES_KEY et remplacer cette ligne par process.env.GOOGLE_PLACES_KEY || ''.
const KEY = 'AIzaSyDQvFAD0zZi21paCt9tku7BHg0OTc77eQQ';

const PLACE_ID = 'ChIJQ_okxWpr5kcREKBv2MHYCd4';

// Google n'ouvre plus l'ancienne « Places API » aux nouveaux projets : on lit d'abord la nouvelle.
async function readNew(key) {
  const response = await fetch(`https://places.googleapis.com/v1/places/${PLACE_ID}?languageCode=fr`, {
    // La clé est limitée au site irvohm.fr : ce serveur s'annonce donc avec cette adresse.
    headers: { Referer: 'https://irvohm.fr/', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount,reviews' },
    signal: AbortSignal.timeout(4000),
  });
  const data = await response.json();
  if (!response.ok) {
    const detail = (data.error?.details || []).find(item => item.reason);
    throw new Error(detail?.reason || data.error?.status || `HTTP_${response.status}`);
  }
  return {
    rating: data.rating,
    total: data.userRatingCount,
    reviews: (data.reviews || [])
      .sort((a, b) => String(b.publishTime).localeCompare(String(a.publishTime)))
      .map(review => ({
        author: review.authorAttribution?.displayName,
        url: review.authorAttribution?.uri,
        rating: review.rating,
        when: review.relativePublishTimeDescription,
        text: review.text?.text || review.originalText?.text || '',
      })),
  };
}

async function readLegacy(key) {
  const response = await fetch('https://maps.googleapis.com/maps/api/place/details/json?' + new URLSearchParams({
    place_id: PLACE_ID,
    fields: 'rating,user_ratings_total,reviews',
    reviews_sort: 'newest',
    language: 'fr',
    key,
  }), { signal: AbortSignal.timeout(4000) });
  const data = await response.json();
  if (data.status !== 'OK') {
    const message = data.error_message || '';
    throw new Error(/billing/i.test(message) ? 'BILLING_DISABLED'
      : /legacy|not enabled|not activated/i.test(message) ? 'SERVICE_DISABLED'
      : /referer|IP address|not authorized/i.test(message) ? 'API_KEY_RESTRICTED'
      : /key is invalid|expired/i.test(message) ? 'API_KEY_INVALID'
      : data.status);
  }
  return {
    rating: data.result.rating,
    total: data.result.user_ratings_total,
    reviews: (data.result.reviews || []).map(review => ({
      author: review.author_name,
      url: review.author_url,
      rating: review.rating,
      when: review.relative_time_description,
      text: review.text || '',
    })),
  };
}

export default async function handler(req, res) {
  const reasons = {};
  for (const [name, read] of [['new', readNew], ['legacy', readLegacy]]) {
    try {
      const data = await read(KEY);
      if (!data.total) throw new Error('NO_REVIEWS');
      // Une lecture par jour suffit et reste dans le quota gratuit de Google.
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      // Tous les avis fournis par Google sont transmis, bons ou mauvais.
      return res.status(200).json({ available: true, ...data });
    } catch (error) {
      // Un code court seulement : les messages de Google peuvent citer le projet ou la clé.
      reasons[name] = /^[A-Z][A-Z0-9_]+$/.test(error.message) ? error.message : 'UNREACHABLE';
    }
  }
  console.error('Avis Google indisponibles :', reasons);
  // Courte attente : un refus ne doit pas rester en cache une journée.
  res.setHeader('Cache-Control', 'public, s-maxage=300');
  res.status(200).json({ available: false, reasons });
}
