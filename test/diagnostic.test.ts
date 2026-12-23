import { boot } from './helpers.js';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { diagnostiquer, type Entree } from '../server/services/diagnostic.js';
import { PROGRAMMES } from '../server/data/monetisation.js';
import { COUNTRIES } from '../server/data/regions.js';

let t: Awaited<ReturnType<typeof boot>>;
let S: typeof import('../server/services/social.js');
let cfg: typeof import('../server/config.js').config;
before(async () => { t = await boot(); S = await import('../server/services/social.js'); cfg = (await import('../server/config.js')).config; });
after(async () => { S._setFetcher(null); await t.close(); });
const post = (u: any, p: string, body: unknown = {}, m = 'POST') => t.call(m, p, { body, token: u.token, ip: u.ip });
const get = (u: any, p: string) => t.call('GET', p, { token: u.token, ip: u.ip });
const OK = { accord: true, version: '2026-12-23', ia: false };
const NOW = new Date('2026-12-23T12:00:00Z');
const v = (views: number | null, j: number, o: object = {}) => ({ title: `Vidéo ${j}`, views, likes: 10, comments: 2, shares: 1, at: new Date(NOW.getTime() - j * 86_400_000).toISOString(), ...o });
const d = (o: Partial<Entree>) => diagnostiquer({ platform: 'youtube', metrics: { followers: 0, posts: null, views: null, likes: null, recent: [] }, pays: 'CI', declare: {}, releves: [], manuel: false, now: NOW, ...o });
const M = (followers: number | null, recent: any[] = []) => ({ followers, posts: null, views: null, likes: null, recent });
const prog = (x: ReturnType<typeof d>, id: string) => x.monetisation.programmes.find((p) => p.id === id)!;

test('listes officielles : codes de pays valides, sources et pays africains relevés sur les pages', () => {
  for (const p of PROGRAMMES) { assert.ok(p.sources.length && p.sources.every((s) => s.url.startsWith('https://'))); if (p.pays) { assert.equal(new Set(p.pays).size, p.pays.length, p.id); assert.ok(p.pays.every((c) => /^[A-Z]{2}$/.test(c))); } }
  const afrique = (id: string) => PROGRAMMES.find((p) => p.id === id)!.pays!.filter((c) => /africa/.test(COUNTRIES[c]?.region ?? '')).sort();
  assert.deepEqual(afrique('tiktok_recompenses'), []);
  assert.ok(!PROGRAMMES.some((p) => p.pays?.includes('CI')), 'la Côte d\'Ivoire ne figure sur aucune liste relevée');
  for (const c of ['SN', 'NG', 'KE', 'GH', 'ZA', 'MA', 'TN']) assert.ok(PROGRAMMES.find((p) => p.id === 'youtube_pub')!.pays!.includes(c), c);
  assert.ok(!PROGRAMMES.find((p) => p.id === 'youtube_fans')!.pays!.includes('GH'));
  for (const c of ['CD', 'GH', 'KE', 'NG', 'TZ', 'UG', 'ZA', 'MA', 'TN', 'DZ', 'EG']) assert.ok(PROGRAMMES.find((p) => p.id === 'facebook_contenu')!.pays!.includes(c), c);
});

test('YouTube : pays refusé, conditions manquantes chiffrées, donnée illisible à saisir, puis demande possible', () => {
  const ci = d({ metrics: M(5000) }); assert.equal(ci.monetisation.verdict, 'pays'); assert.match(ci.monetisation.resume, /partenariats/);
  const sn = d({ pays: 'SN', metrics: M(640, [v(100, 1), v(100, 5), v(100, 9)]) });
  assert.equal(prog(sn, 'youtube_pub').statut, 'manque'); assert.match(prog(sn, 'youtube_pub').conditions[1].detail, /il en manque 360/);
  const f = prog(sn, 'youtube_fans'); assert.equal(f.statut, 'verifier'); assert.equal(f.conditions[3].demande, 'heures12m'); assert.equal(sn.monetisation.verdict, 'verifier');
  const ok = d({ pays: 'SN', metrics: M(1200, [v(100, 1), v(100, 5), v(100, 9)]), declare: { heures12m: 4100, majeur: true } });
  assert.equal(prog(ok, 'youtube_pub').statut, 'pret'); assert.equal(ok.monetisation.verdict, 'possible'); assert.match(ok.monetisation.resume, /prend seule la décision/);
  // seuils doublés au 1er février 2027
  const apres = d({ now: new Date('2027-02-01T00:00:00Z'), pays: 'SN', metrics: M(1200), declare: { heures12m: 4100, shorts90j: 0, majeur: true } });
  assert.equal(prog(apres, 'youtube_pub').statut, 'manque'); assert.match(prog(apres, 'youtube_pub').conditions[2].texte, /8.000 heures/);
});

test('TikTok, Instagram, Facebook : aucun verdict positif sans preuve', () => {
  const tt = d({ platform: 'tiktok', metrics: M(50_000) }); assert.equal(prog(tt, 'tiktok_recompenses').statut, 'pays'); assert.equal(tt.monetisation.verdict, 'verifier');
  assert.equal(tt.monetisation.titre, 'À vérifier dans TikTok'); assert.match(tt.monetisation.resume, /Votre pays n'est pas accepté pour/);
  const fr = d({ platform: 'tiktok', pays: 'FR', metrics: M(12_000), declare: { vues30j: 150_000 } }); assert.equal(prog(fr, 'tiktok_recompenses').statut, 'pret');
  const ig = d({ platform: 'instagram', pays: 'GH', metrics: M(6000) }); assert.equal(ig.monetisation.verdict, 'proche'); assert.equal(d({ platform: 'instagram', pays: 'GH', metrics: M(900) }).monetisation.verdict, 'pas_encore');
  const fb = d({ platform: 'facebook', pays: 'CD', metrics: M(800) }); assert.equal(prog(fb, 'facebook_contenu').statut, 'invitation'); assert.equal(fb.monetisation.titre, 'Possible sur invitation');
  const rel = [{ day: '2026-11-20', followers: 510 }, { day: '2026-12-20', followers: 800 }];
  assert.equal(prog(d({ platform: 'facebook', pays: 'ZA', metrics: M(800), declare: { majeur: true }, releves: rel }), 'facebook_etoiles').statut, 'pret');
  assert.equal(prog(d({ platform: 'facebook', pays: 'ZA', metrics: M(800), declare: { majeur: true } }), 'facebook_etoiles').statut, 'verifier');
  assert.equal(prog(d({ platform: 'facebook', pays: 'ZA', metrics: M(800), declare: { majeur: false } }), 'facebook_etoiles').statut, 'manque');
  assert.equal(prog(d({ platform: 'instagram', pays: null, metrics: M(20_000) }), 'instagram_abonnements').conditions[0].etat, 'verifier');
  assert.equal(d({ platform: 'whatsapp' }).monetisation.verdict, 'sans_objet');
});

test('portée : ne conclut rien sous 5 publications, repère la meilleure, compare sans vues sur Instagram', () => {
  assert.equal(d({ metrics: M(100, [v(10, 1), v(9000, 2)]) }).portee.verdict, 'insuffisant');
  const p = d({ platform: 'tiktok', metrics: M(1000, [v(200, 1), v(220, 3), v(9000, 5, { title: 'La semelle' }), v(210, 8), v(190, 12), v(205, 15)]) });
  assert.equal(p.portee.verdict, 'prouve'); assert.equal(p.marche[0].titre, 'La semelle'); assert.ok(p.marche[0].fois! > 40); assert.match(p.actions[0].titre, /La semelle/);
  const plat = d({ platform: 'tiktok', metrics: M(10_000, [1, 3, 5, 8, 12].map((j) => v(200, j, { likes: 1, comments: 0, shares: 0 }))) });
  assert.equal(plat.portee.verdict, 'travail'); assert.ok(plat.marchePas.length >= 3); assert.ok(plat.actions.length <= 4);
  const ig = d({ platform: 'instagram', metrics: M(500, [1, 3, 5, 8, 12].map((j) => v(null, j))) }); assert.equal(ig.mesure, 'interactions'); assert.equal(ig.portee.signaux[0].etat, 'inconnu');
  assert.ok(!/garanti(?!e)/.test(JSON.stringify(plat)) && !/deviendra|sera viral/i.test(JSON.stringify([p, plat, ig])));
  for (const m of [M(null), null]) assert.equal(d({ metrics: m }).portee.verdict, 'insuffisant');
  assert.equal(d({ metrics: M(0, [1, 2, 3, 4, 5].map((j) => v(0, j, { likes: 0, comments: 0, shares: 0 }))) }).portee.verdict, 'travail');
});

test('parcours gratuit : saisie, diagnostic, réglages, limite de comptes, suppression', async () => {
  const u = await t.user({ country: 'SN' });
  const corps = { platform: 'tiktok', name: '@awa', followers: 1000, posts: [1, 2, 3, 4, 5, 6].map((j) => ({ title: `v${j}`, views: j === 3 ? 9000 : 200, likes: 5, comments: 1, shares: 1, at: new Date(Date.now() - j * 864e5).toISOString().slice(0, 10) })) };
  assert.equal((await post(u, '/api/social/manual', corps)).body.error.code, 'consent_required');
  const r = await post(u, '/api/social/manual', { ...OK, ...corps }); assert.equal(r.status, 200, JSON.stringify(r.body)); const id = r.body.id;
  let a = (await get(u, '/api/social/accounts')).body.accounts[0]; assert.equal(a.manual, true); assert.equal(a.aiUse, false); assert.equal(a.diagnostic.portee.verdict, 'prouve'); assert.equal((await get(u, '/api/me')).body.entitlements.trialsUsed, 0);
  assert.equal((await post(u, `/api/social/accounts/${id}/sync`)).body.error.code, 'manual_account');
  assert.equal((await post(u, `/api/social/accounts/${id}/settings`, { aiUse: true, declared: { pays: 'FR', vues30j: 5, majeur: true } }, 'PUT')).status, 200);
  a = (await get(u, '/api/social/accounts')).body.accounts[0]; assert.equal(a.aiUse, true); assert.equal(a.declared.pays, 'FR'); assert.equal(a.diagnostic.monetisation.programmes[0].statut, 'manque');
  assert.equal((await post(u, `/api/social/accounts/${id}/settings`, { declared: { pays: 'XX' } }, 'PUT')).status, 400);
  assert.equal((await post(u, `/api/social/accounts/${id}/settings`, { declared: { vues30j: -4 } }, 'PUT')).status, 400);
  assert.equal((await post(u, '/api/social/manual', { ...corps, id, followers: 1100 })).status, 200, 'une correction ne redemande pas l\'accord');
  const autre = await t.user(); assert.equal((await post(autre, `/api/social/accounts/${id}/settings`, { aiUse: false }, 'PUT')).status, 404); assert.equal((await post(autre, '/api/social/manual', { ...corps, id })).status, 404);
  for (const name of ['@b1', '@b2']) assert.equal((await post(u, '/api/social/manual', { ...OK, ...corps, name })).status, 200);
  const q = await post(u, '/api/social/manual', { ...OK, ...corps, name: '@b3' }); assert.equal(q.status, 402); assert.equal(q.body.error.code, 'social_required');
  assert.equal((await t.call('DELETE', `/api/social/accounts/${id}`, { token: u.token, ip: u.ip })).status, 200); assert.equal((await get(u, '/api/social/accounts')).body.accounts.length, 2);
  assert.equal((await t.db.query(`SELECT id FROM social_snapshots WHERE account_id=$1`, [id])).length, 0);
});

test('connexion YouTube gratuite : analyse immédiate avec vidéos, nouvelle analyse limitée, suppression du compte Velyra efface et révoque', async () => {
  cfg.social.youtube = { clientId: 'yt', clientSecret: 's' }; const appels: string[] = []; const J = (o: unknown) => new Response(JSON.stringify(o));
  S._setFetcher((async (url: any) => { const s = String(url); appels.push(s);
    if (s.endsWith('/token')) return J({ access_token: 'a', refresh_token: 'r', expires_in: 3599 });
    if (s.includes('part=snippet&mine')) return J({ items: [{ id: 'UC9', snippet: { title: 'Chaîne' } }] });
    if (s.includes('part=statistics')) return J({ items: [{ statistics: { subscriberCount: '640', videoCount: '6', viewCount: '9000' }, contentDetails: { relatedPlaylists: { uploads: 'UU9' } } }] });
    if (s.includes('/playlistItems?')) { assert.match(s, /playlistId=UU9/); return J({ items: [1, 2, 3, 4, 5].map((i) => ({ contentDetails: { videoId: `v${i}` } })) }); }
    if (s.includes('/videos?')) { assert.match(s, /id=v1%2Cv2/); return J({ items: [1, 2, 3, 4, 5].map((i) => ({ snippet: { title: `T${i}`, publishedAt: new Date(Date.now() - i * 864e5).toISOString() }, statistics: { viewCount: String(i * 100), likeCount: '4', commentCount: '1' } })) }); }
    if (s.includes('/revoke')) return J({}); throw new Error('inattendu ' + s); }) as any);
  try {
    const u = await t.user({ country: 'SN' }); const c = await post(u, '/api/social/youtube/connect', OK);
    const loc = (await t.call('GET', `/api/social/callback/youtube?code=C&state=${new URL(c.body.url).searchParams.get('state')}`, { ip: u.ip })).headers.get('location')!; assert.match(loc, /connected=youtube&n=1/);
    const a = (await get(u, '/api/social/accounts')).body.accounts[0]; assert.equal(a.metrics.recent.length, 5); assert.equal(a.diagnostic.monetisation.verdict, 'verifier'); assert.equal(a.aiUse, false); assert.ok(a.nextSyncAt);
    const r = await post(u, `/api/social/accounts/${a.id}/sync`); assert.equal(r.status, 402); assert.match(r.body.error.message, /tous les 7 jours/);
    await t.db.run(`UPDATE social_accounts SET synced_at=$2 WHERE id=$1`, [a.id, new Date(Date.now() - 8 * 864e5).toISOString()]); assert.equal((await post(u, `/api/social/accounts/${a.id}/sync`)).body.status, 'active');
    const x = await get(u, '/api/account/export'); assert.equal(x.body.reseaux.length, 1); assert.equal(x.body.accords.length, 1); assert.ok(!JSON.stringify(x.body).includes('access_enc'));
    const pw = (u as any).password ?? 'MotDePasse2026!'; const s = await post(u, '/api/account/delete', { password: pw }); assert.equal(s.status, 200, JSON.stringify(s.body));
    for (const tb of ['social_accounts', 'social_consents']) assert.equal((await t.db.query(`SELECT 1 AS x FROM ${tb} WHERE user_id=$1`, [u.id])).length, 0, tb);
    assert.ok(appels.some((y) => y.includes('/revoke')));
  } finally { S._setFetcher(null); cfg.social.youtube = { clientId: '', clientSecret: '' }; }
});
