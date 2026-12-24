import './helpers.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';

test('base injoignable : page d’attente en 503, puis reprise automatique sans écrire l’adresse de connexion', async () => {
  const { ouvrirAvecAttente } = await import('../server/maintenance.js');
  const port = await new Promise<number>((r) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
  let prete = false; const lignes: string[] = []; const o = console.error, l = console.log; console.error = (...a) => { lignes.push(a.join(' ')); }; console.log = () => undefined;
  try {
    const attendu = { get: async () => ({ ok: 1 }), close: async () => undefined } as any;
    const p = ouvrirAvecAttente(async () => { if (!prete) throw Object.assign(new Error('postgres://u:motdepasse@h'), { code: 'ENOTFOUND' }); return attendu; }, port, 150);
    await new Promise((r) => setTimeout(r, 60));
    const h = await fetch(`http://127.0.0.1:${port}/api/health`); assert.equal(h.status, 503); assert.equal((await h.json() as any).ok, false);
    const page = await fetch(`http://127.0.0.1:${port}/`); assert.equal(page.status, 503); assert.equal(page.headers.get('retry-after'), '30'); assert.match(await page.text(), /Nous revenons bientôt/);
    prete = true; assert.equal(await p, attendu); await assert.rejects(fetch(`http://127.0.0.1:${port}/`), 'le port est libéré pour l’application');
  } finally { console.error = o; console.log = l; }
  assert.match(lignes[0], /ENOTFOUND/); assert.doesNotMatch(lignes.join('\n'), /motdepasse/);
});
