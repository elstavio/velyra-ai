import http from 'node:http';
import type { Db } from './db/index.js';

/**
 * Base injoignable au démarrage (expirée, suspendue, mot de passe changé) : au lieu de planter en boucle et de laisser le navigateur
 * attendre sans fin, on affiche une page d'attente et on réessaie. /api/health répond 503 : l'hébergeur ne met donc pas en ligne
 * une version qui n'atteint pas sa base.
 */
const PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="30"><title>Velyra AI revient bientôt</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;justify-content:space-between;gap:48px;padding:clamp(24px,5vw,64px);background:#2138ff;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}b{font-size:1.25rem}h1{font-size:clamp(2.75rem,10vw,7rem);line-height:1;letter-spacing:-.045em;font-weight:600;margin:0;max-width:9em}p{font-size:1.25rem;line-height:1.5;max-width:32em;margin:0}</style></head>
<body><b>Velyra AI</b><h1>Nous revenons bientôt.</h1><p>Le service est momentanément indisponible. Cette page se recharge toute seule toutes les 30 secondes. Si vous veniez de payer, ne payez pas une deuxième fois.</p></body></html>`;

export function serveurAttente(): http.Server {
  return http.createServer((req, res) => {
    const api = (req.url ?? '/').startsWith('/api/');
    res.writeHead(503, { 'content-type': api ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8', 'retry-after': '30', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" });
    res.end(req.method === 'HEAD' ? undefined : api ? JSON.stringify({ ok: false, error: { code: 'maintenance', message: 'Service momentanément indisponible. Réessayez dans quelques minutes.' } }) : PAGE);
  });
}

/** Ouvre la base ; tant qu'elle ne répond pas, sert la page d'attente et réessaie. */
export async function ouvrirAvecAttente(ouvrir: () => Promise<Db>, port: number, pauseMs = 15_000): Promise<Db> {
  let attente: http.Server | null = null;
  for (;;) {
    let db: Db | null = null;
    try {
      db = await ouvrir(); await db.get('SELECT 1 AS ok');
      if (attente) { const a = attente; await new Promise<void>((r) => { a.close(() => r()); a.closeAllConnections(); }); console.log('Base de données de nouveau joignable.'); }
      return db;
    } catch (e: any) {
      await db?.close().catch(() => undefined);
      // Le code suffit au diagnostic ; l'adresse de connexion contient un mot de passe et n'est jamais écrite.
      console.error(`Base de données injoignable (${e?.code ?? e?.name ?? 'erreur'}). Vérifiez DATABASE_URL. Nouvel essai dans ${Math.round(pauseMs / 1000)} s.`);
      if (!attente) { const a = serveurAttente(); await new Promise<void>((r, j) => { a.once('error', j); a.listen(port, () => r()); }); attente = a; }
      await new Promise((r) => setTimeout(r, pauseMs));
    }
  }
}
