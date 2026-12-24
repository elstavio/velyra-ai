import type { Db } from '../db/index.js';
import { bad } from '../lib/util.js';
import { audit } from './admin.js';

/**
 * Mentions légales saisies dans l'administration. Elles vivent en base, jamais dans le code : le dépôt est public et son historique
 * garderait à vie un numéro de téléphone ou une adresse.
 * Champs exigés : article 5 de la loi ivoirienne n° 2013-546 du 30 juillet 2013 sur les transactions électroniques.
 */
export interface Mentions { nom: string; adresse: string; email: string; telephone: string; immatriculation: string }
const LIMITES: Record<keyof Mentions, number> = { nom: 120, adresse: 240, email: 160, telephone: 30, immatriculation: 80 };
const CHAMPS = Object.keys(LIMITES) as (keyof Mentions)[];
const LIBELLES: Record<keyof Mentions, string> = { nom: 'nom et prénoms', adresse: 'adresse', email: 'email', telephone: 'téléphone', immatriculation: "numéro d'immatriculation" };
/** L'immatriculation n'est due que si l'activité y est assujettie : son absence est dite, pas bloquée. */
const EXIGES: (keyof Mentions)[] = ['nom', 'adresse', 'email', 'telephone'];

export async function lire(db: Db): Promise<{ mentions: Mentions; manque: string[] }> {
  const r = await db.get<{ value: string }>(`SELECT value FROM settings WHERE key='mentions_legales'`);
  let v: Partial<Mentions> = {}; try { v = r ? JSON.parse(r.value) : {}; } catch { v = {}; }
  const mentions = Object.fromEntries(CHAMPS.map((c) => [c, typeof v?.[c] === 'string' ? v[c] : ''])) as unknown as Mentions;
  return { mentions, manque: EXIGES.filter((c) => !mentions[c]).map((c) => LIBELLES[c]) };
}

export async function enregistrer(db: Db, adminId: string, corps: any) {
  const m = {} as Mentions;
  for (const c of CHAMPS) {
    const v = corps?.[c] ?? ''; if (typeof v !== 'string') throw bad('mentions', `Champ invalide : ${LIBELLES[c]}.`);
    m[c] = v.replace(/\s+/g, ' ').trim(); if (m[c].length > LIMITES[c]) throw bad('mentions', `Texte trop long : ${LIBELLES[c]}.`);
  }
  if (m.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.email)) throw bad('mentions', 'Adresse email invalide.');
  if (m.telephone && !/^\+\d{1,3}(?:[ .-]?\d){6,14}$/.test(m.telephone)) throw bad('mentions', "Numéro invalide. Écrivez-le avec l'indicatif, par exemple +225 01 02 03 04 05.");
  await db.run(`INSERT INTO settings (key,value) VALUES ('mentions_legales',$1) ON CONFLICT (key) DO UPDATE SET value=excluded.value`, [JSON.stringify(m)]);
  await audit(db, adminId, 'mentions_legales', undefined, { remplis: CHAMPS.filter((c) => m[c]) });
  return lire(db);
}
