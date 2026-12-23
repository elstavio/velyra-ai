process.env.PAYSTACK_SECRET_KEY = 'sk_test_faux';
import { boot } from './helpers.js';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';

let t: Awaited<ReturnType<typeof boot>>; let appels: { url: string; init: any }[] = []; let tx: any = {}; const vrai = globalThis.fetch;
before(async () => {
  process.env.PAYMENT_PROVIDER = 'auto'; process.env.PAYOUT_PROVIDER = 'mock'; // helpers.ts impose « mock » : « auto » doit choisir Paystack, et ignorer les virements simulés
  globalThis.fetch = (async (u: any, i: any) => {
    if (!String(u).startsWith('https://api.paystack.co')) return vrai(u, i);
    appels.push({ url: String(u), init: i });
    if (String(u).endsWith('/transaction/initialize')) return Response.json({ status: true, message: 'ok', data: { authorization_url: 'https://checkout.paystack.com/abc', access_code: 'abc', reference: JSON.parse(i.body).reference } });
    return Response.json({ status: true, message: 'ok', data: { id: 1, domain: 'test', channel: 'mobile_money', currency: 'XOF', reference: decodeURIComponent(String(u).split('/').at(-1)!), ...tx } });
  }) as typeof fetch;
  t = await boot();
});
after(async () => { globalThis.fetch = vrai; await t.close(); });
const payer = (u: any, country: string, method: string) => t.call('POST', '/api/payments/checkout', { body: { planCode: 'pro', country, method }, token: u.token, ip: u.ip });
const signe = (raw: string) => createHmac('sha512', 'sk_test_faux').update(raw).digest('hex');
const notifier = (ref: string, sig?: string) => { const body = { event: 'charge.success', data: { reference: ref } }; return t.call('POST', '/api/webhooks/paystack', { body, headers: { 'x-paystack-signature': sig ?? signe(JSON.stringify(body)) }, ip: '198.51.100.9' }); };
const etat = async (ref: string) => (await t.db.get<any>(`SELECT * FROM payments WHERE provider_ref=$1`, [ref]))!;

test('moyens : Wave, Orange et MTN en Côte d’Ivoire, carte ailleurs, débit toujours en XOF et annoncé', async () => {
  const cfg = (await t.call('GET', '/api/config', {})).body; assert.equal(cfg.paymentProvider, 'paystack'); assert.equal(cfg.demoMode, true, 'une clé de test est signalée');
  const m = async (c: string) => (await t.call('GET', `/api/plans?country=${c}`, {})).body;
  const ci = await m('CI'); assert.deepEqual(ci.methods.map((x: any) => x.id).sort(), ['card', 'mtn', 'orange', 'wave']); assert.ok(ci.methods.every((x: any) => x.currency === 'XOF' && !x.billing));
  assert.deepEqual((await m('SN')).methods.map((x: any) => x.id), ['card']);
  const fr = await m('FR'); assert.deepEqual(fr.methods.map((x: any) => [x.id, x.currency]), [['card', 'XOF']]); assert.ok(fr.plans.find((p: any) => p.code === 'pro').charges.XOF > 0);
});

test('paiement : montant × 100, activation unique, argent versé par Paystack et aucun virement lancé', async () => {
  const u = await t.user(); appels = []; const r = await payer(u, 'CI', 'wave'); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.paymentUrl, 'https://checkout.paystack.com/abc');
  const b = JSON.parse(appels[0].init.body); assert.equal(appels[0].init.headers.authorization, 'Bearer sk_test_faux'); assert.equal(b.amount, String(r.body.amount * 100)); assert.equal(b.currency, 'XOF'); assert.deepEqual(b.channels, ['mobile_money']); assert.equal(b.reference, r.body.ref); assert.match(JSON.parse(b.metadata).cancel_action, /#\/offres$/);
  for (const status of ['failed', 'abandoned', 'ongoing']) { tx = { status, amount: r.body.amount * 100 }; await notifier(r.body.ref); assert.equal((await etat(r.body.ref)).status, 'pending', status); }
  tx = { status: 'success', amount: r.body.amount * 100 };
  assert.equal((await notifier(r.body.ref, 'faux')).status, 401); assert.equal((await etat(r.body.ref)).status, 'pending');
  await Promise.all([1, 2, 3].map(() => notifier(r.body.ref))); const p = await etat(r.body.ref); assert.equal(p.status, 'succeeded');
  assert.equal((await t.db.query(`SELECT id FROM subscriptions WHERE payment_id=$1`, [p.id])).length, 1); assert.equal((await t.db.query(`SELECT id FROM payouts`)).length, 0);
  assert.deepEqual((await t.db.query<any>(`SELECT kind, amount FROM wallet_ledger WHERE payment_id=$1 ORDER BY kind`, [p.id])).map((x) => [x.kind, Number(x.amount)]), [['credit', p.amount], ['direct_payout', -p.amount]]);
  const a = await t.admin(); const w = await t.call('GET', '/api/admin/wallet', { token: a.token, device: a.device, ip: a.ip }); assert.deepEqual(w.body.paystack, { encaisse: Number(p.amount), plafond: 3_000_000 });
});

test('montant inférieur, devise ou référence incohérente : rien n’est activé', async () => {
  const u = await t.user(); const n = async (d: any) => { const r = await payer(u, 'CI', 'card'); assert.equal(r.status, 200); tx = { status: 'success', amount: r.body.amount * 100, ...d(r.body) }; await notifier(r.body.ref); return (await etat(r.body.ref)).status; };
  assert.equal(await n((x: any) => ({ amount: x.amount })), 'failed'); assert.equal(await n(() => ({ currency: 'NGN' })), 'failed'); assert.equal(await n(() => ({ reference: 'AUTRE' })), 'pending'); assert.equal(await n(() => ({ amount: undefined })), 'pending');
  assert.equal((await t.db.query(`SELECT id FROM subscriptions WHERE user_id=$1`, [u.id])).length, 0);
});

test('signature : en-tête horodaté, falsification, ancienneté, repli interdit quand un secret existe', async () => {
  const { paystackSignatureValid: ok } = await import('../server/providers/paystack.js'); const raw = '{"a":1}', s = 'whsec_x', now = Date.now(), ts = Math.floor(now / 1000);
  const h = (t0: number, k = s) => `t=${t0},v1=whk_1:${createHmac('sha512', k).update(`${t0}.${raw}`).digest('hex')}`; const S2 = { webhook: s, key: 'sk_test_faux' };
  assert.equal(ok(raw, { actuel: h(ts) }, S2, now), true); assert.equal(ok(raw, { actuel: `t=${ts},v1=whk_0:00,${h(ts).split(',')[1]}` }, S2, now), true, 'deux clés pendant une rotation');
  assert.equal(ok(raw + ' ', { actuel: h(ts) }, S2, now), false); assert.equal(ok(raw, { actuel: h(ts, 'autre') }, S2, now), false); assert.equal(ok(raw, { actuel: h(ts - 400) }, S2, now), false);
  assert.equal(ok(raw, { ancien: signe(raw) }, S2, now), false); assert.equal(ok(raw, { ancien: signe(raw) }, { webhook: '', key: 'sk_test_faux' }, now), true); assert.equal(ok(raw, {}, { webhook: '', key: '' }, now), false);
});
