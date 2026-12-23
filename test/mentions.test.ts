import { boot } from './helpers.js';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';

let t: Awaited<ReturnType<typeof boot>>;
before(async () => { t = await boot(); }); after(async () => { await t.close(); });

test('mentions légales : rien d’inventé, écriture réservée à l’administrateur, valeurs absentes du journal', async () => {
  const vide = (await t.call('GET', '/api/mentions', {})).body; assert.equal(vide.mentions.nom, ''); assert.deepEqual(vide.manque, ['nom et prénoms', 'adresse', 'email', 'téléphone']);
  const corps = { nom: 'Awa  Exemple', adresse: 'Quartier Test, Bouaké', email: 'contact@exemple.test', telephone: '+225 01 02 03 04 05', immatriculation: '' };
  const u = await t.user(); assert.equal((await t.call('PUT', '/api/admin/mentions', { body: corps, token: u.token, ip: u.ip })).status, 403);
  const a = await t.admin(); const put = (body: unknown) => t.call('PUT', '/api/admin/mentions', { body, token: a.token, device: a.device, ip: a.ip });
  assert.equal((await put({ ...corps, email: 'pas-un-email' })).status, 400); assert.equal((await put({ ...corps, telephone: '0102030405' })).status, 400); assert.equal((await put({ ...corps, nom: { x: 1 } })).status, 400);
  const ok = await put(corps); assert.equal(ok.status, 200, JSON.stringify(ok.body)); assert.deepEqual(ok.body.manque, []);
  assert.equal((await t.call('GET', '/api/mentions', {})).body.mentions.nom, 'Awa Exemple');
  const j = await t.db.get<any>(`SELECT * FROM audit_log WHERE action='mentions_legales'`); assert.ok(j); assert.doesNotMatch(JSON.stringify(j), /Exemple|01 02 03/);
});
