import { loadIosLatest } from './_ios-release.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      return res.status(405).json({ error: 'Metodo nao permitido' });
    }

    // IPA publicado pelo Dashboard (public/latest-ios.json). Nunca usa dados do Android.
    const latest = await loadIosLatest();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    if (!latest?.ipaUrl) {
      return res.status(404).json({ error: 'Nenhuma versão iOS publicada' });
    }

    // O GitHub registra o download no asset .ipa da Release; o site não conta cliques.
    res.setHeader('X-XTOYBOX-Platform', 'ios');
    res.setHeader('X-XTOYBOX-Version', latest.latestVersionName);
    return res.redirect(302, latest.ipaUrl);
  } catch (err) {
    console.error('Falha no download iOS:', err?.message || err);
    return res.status(500).json({ error: 'Falha no download' });
  }
}
