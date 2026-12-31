// Avis de la fiche Google d'IRV'OHM, lus par /site-avis.js.
// Variable Vercel : GOOGLE_PLACES_KEY (projet Google Cloud avec facturation active et « Places API »).

const PLACE_ID = 'ChIJQ_okxWpr5kcQoG_YwdgJ3g';

export default async function handler(req, res) {
  const unavailable = () => {
    // Courte attente : une panne ou une clé refusée ne doit pas rester en cache une journée.
    res.setHeader('Cache-Control', 'public, s-maxage=600');
    res.status(200).json({ available: false });
  };

  try {
    const response = await fetch('https://maps.googleapis.com/maps/api/place/details/json?' + new URLSearchParams({
      place_id: PLACE_ID,
      fields: 'rating,user_ratings_total,reviews',
      reviews_sort: 'newest',
      language: 'fr',
      key: process.env.GOOGLE_PLACES_KEY || '',
    }), { signal: AbortSignal.timeout(6000) });
    const data = await response.json();
    if (data.status !== 'OK' || !data.result?.user_ratings_total) {
      console.error('Avis Google indisponibles :', data.status, data.error_message || '');
      return unavailable();
    }
    // Une lecture par jour suffit et reste dans le quota gratuit de Google.
    res.setHeader('Cache-Control', 'public, s-maxage=86400');
    // Tous les avis fournis par Google sont transmis, bons ou mauvais.
    res.status(200).json({
      available: true,
      rating: data.result.rating,
      total: data.result.user_ratings_total,
      reviews: (data.result.reviews || []).map(review => ({
        author: review.author_name,
        url: review.author_url,
        rating: review.rating,
        when: review.relative_time_description,
        text: review.text || '',
      })),
    });
  } catch (error) {
    console.error('Avis Google indisponibles :', error.message);
    unavailable();
  }
}
