import { boot } from './helpers.js';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';

let t: Awaited<ReturnType<typeof boot>>; let V: typeof import('../server/services/viral.js'); let L: typeof import('../server/services/llm.js'); let vus: string[] = []; let limites: any[] = []; let brut: string | null = null;
const V3 = JSON.stringify({ versions: ['Tu perds tes clientes ?', 'Regarde cette semelle', 'L’erreur du lundi'].map((accroche) => ({ accroche, ecran: 'x', script: ['plan 1', 'plan 2'], legende: '#a', partage: 'une amie' })) });
before(async () => { t = await boot(); V = await import('../server/services/viral.js'); L = await import('../server/services/llm.js');
  L._setProvidersForTests([{ id: 'spy', configured: () => true, model: () => 's', call: async (m: any, o: any) => { vus.push(m.at(-1).content); limites.push(o?.maxOutputTokens); return { text: brut ?? 'Voici :\n```json\n' + V3 + '\n```', tokensIn: 1, tokensOut: 1 }; } } as any]); });
after(async () => { L._setProvidersForTests(null); await t.close(); });
const ap = (u: any, m: string, p: string, body?: unknown) => t.call(m as any, p, { body, token: u.token, ip: u.ip });
const posts = (v: number) => Array.from({ length: 6 }, (_, i) => ({ title: 'P' + i, views: v, likes: 5, comments: 0, shares: 0, at: '2026-12-0' + (i + 1) }));
const relier = async (u: any, ia: boolean) => (await ap(u, 'POST', '/api/social/manual', { platform: 'tiktok', name: 'Atelier', followers: 800, posts: posts(200), accord: true, version: '2026-12-23', ia })).body.id;
const TOUT = ['debut', 'fin', 'partage', 'legende', 'original', 'honnete'];

test('lecture des versions et jugement : rien n’est inventé quand la réponse ou le niveau habituel manque', () => {
  assert.equal(V.lireVersions(V3).length, 3); assert.equal(V.lireVersions(V3)[0].script, 'plan 1\nplan 2'); assert.deepEqual(V.lireVersions('Bonjour'), []); assert.deepEqual(V.lireVersions('{cassé}'), []);
  assert.deepEqual(V.juger(1000, 200), { verdict: 'decolle', fois: 5 }); assert.equal(V.juger(300, 200).verdict, 'mieux'); assert.equal(V.juger(200, 200).verdict, 'pareil'); assert.equal(V.juger(100, 200).verdict, 'moins'); assert.deepEqual(V.juger(9e6, null), { verdict: 'reference', fois: null });
});

test('parcours : préparer, contrôler, publier, mesurer ; le niveau habituel est figé à la publication', async () => {
  const u = await t.user(); const c = await relier(u, true); vus = [];
  const p = await ap(u, 'POST', '/api/viral', { accountId: c, topic: 'Réparer une semelle' }); assert.equal(p.status, 200, JSON.stringify(p.body)); assert.equal(p.body.essai.versions.length, 3); assert.equal(p.body.billing, 'trial');
  assert.equal(p.body.chiffres, false); assert.doesNotMatch(vus[0], /<donnees>/, 'sans offre Social, aucun chiffre ne part à l’IA');
  const id = p.body.essai.id; assert.equal((await ap(u, 'POST', `/api/viral/${id}/resultat`, { resultat: 10 })).status, 400);
  const inc = await ap(u, 'POST', `/api/viral/${id}/publiee`, { version: 1, controles: TOUT.slice(1) }); assert.equal(inc.status, 400); assert.match(inc.body.error.message, /À vérifier/);
  const pub = await ap(u, 'POST', `/api/viral/${id}/publiee`, { version: 1, controles: TOUT }); assert.equal(pub.body.essai.habituel, 200); assert.equal((await ap(u, 'POST', `/api/viral/${id}/publiee`, { version: 1, controles: TOUT })).status, 400);
  await t.db.run(`UPDATE social_accounts SET metrics=$2 WHERE id=$1`, [c, JSON.stringify({ followers: 900, posts: 6, views: null, likes: null, recent: posts(5000) })]);
  assert.equal((await ap(u, 'POST', `/api/viral/${id}/resultat`, { resultat: -1 })).status, 400);
  const m = await ap(u, 'POST', `/api/viral/${id}/resultat`, { resultat: 1300, abonnes: 860 }); assert.equal(m.body.essai.verdict, 'decolle'); assert.equal(m.body.essai.fois, 6.5); assert.equal(m.body.essai.abonnes, 60);
  const g = (await ap(u, 'GET', '/api/viral')).body; assert.deepEqual(g.bilan, { mesures: 1, decolle: 1, mieux: 0, meilleur: 6.5 }); assert.ok(g.engagements.nonGaranti.some((x: string) => /virale/.test(x)));
  assert.match(JSON.stringify((await ap(u, 'GET', '/api/account/export')).body), /"essais":\[\{/);
  await ap(u, 'DELETE', `/api/social/accounts/${c}`); assert.equal((await t.db.query(`SELECT id FROM viral_essais WHERE user_id=$1`, [u.id])).length, 0);
});

test('offre Social : chiffres et essais passés guident l’IA, seulement si le compte l’autorise ; cloisonnement entre utilisateurs', async () => {
  const u = await t.user(), autre = await t.user(); await t.db.run(`INSERT INTO subscriptions (id,user_id,plan_code,payment_id,starts_at,ends_at,created_at) VALUES ($1,$2,'social_pro',$3,$4,$5,$4)`, [crypto.randomUUID(), u.id, crypto.randomUUID(), new Date(Date.now() - 1000).toISOString(), new Date(Date.now() + 864e5).toISOString()]);
  const c = await relier(u, true); const id = (await ap(u, 'POST', '/api/viral', { accountId: c, topic: 'Sujet un' })).body.essai.id; await ap(u, 'POST', `/api/viral/${id}/publiee`, { version: 0, controles: TOUT }); await ap(u, 'POST', `/api/viral/${id}/resultat`, { resultat: 400 });
  vus = []; assert.equal((await ap(u, 'POST', '/api/viral', { accountId: c, topic: 'Sujet deux' })).body.chiffres, true); assert.match(vus[0], /<donnees>/); assert.match(vus[0], /2\.0 fois le niveau habituel/);
  await ap(u, 'PUT', `/api/social/accounts/${c}/settings`, { aiUse: false }); vus = []; await ap(u, 'POST', '/api/viral', { accountId: c, topic: 'Sujet trois' }); assert.doesNotMatch(vus[0], /<donnees>|niveau habituel/);
  assert.equal((await ap(autre, 'POST', `/api/viral/${id}/resultat`, { resultat: 1 })).status, 404); assert.equal((await ap(autre, 'DELETE', `/api/viral/${id}`)).status, 404); assert.equal((await ap(autre, 'POST', '/api/viral', { accountId: c, topic: 'Vol' })).status, 404);
  assert.equal((await ap(u, 'POST', '/api/viral', { platform: 'whatsapp', topic: 'abc' })).status, 400);
  assert.equal((await ap(u, 'DELETE', `/api/viral/${id}`)).status, 200);
});

test('réponse coupée ou illisible : rien n’est enregistré ni décompté, et la longueur demandée suffit pour trois versions', async () => {
  const u = await t.user(); limites = []; brut = V3.slice(0, 90); const reste = async () => (await ap(u, 'GET', '/api/me')).body.entitlements.trialsRemaining; const avant = await reste();
  const x = await ap(u, 'POST', '/api/viral', { platform: 'tiktok', topic: 'Réparer une semelle' }); brut = null;
  assert.equal(x.status, 502); assert.equal(x.body.error.code, 'ai_format'); assert.equal(await reste(), avant); assert.equal((await ap(u, 'GET', '/api/viral')).body.essais.length, 0); assert.ok(limites[0] >= 5000);
  assert.equal((await ap(u, 'POST', '/api/viral', { platform: 'tiktok', topic: 'Réparer une semelle' })).status, 200);
});
