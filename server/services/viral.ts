import type { Db } from '../db/index.js';
import type { UserRow } from './auth.js';
import { HttpError, bad, nowIso, parseJson, str, uid } from '../lib/util.js';
import { CONTROLES, ENGAGEMENTS, LU_LE } from '../data/algorithme.js';
import { LABELS, type Metrics, type Platform } from '../providers/social.js';
import { ask } from './chat.js';
import { diagnostiquer } from './diagnostic.js';
import { getEntitlements } from './entitlements.js';
import { AGENT, donneesComptes } from './social.js';

/**
 * Programme viral : préparer trois versions d'une vidéo, la contrôler d'après ce que les réseaux disent de leur algorithme,
 * la publier, mesurer, recommencer. On améliore les chances ; on n'agit jamais sur l'algorithme lui-même
 * (TikTok interdit les services qui gonflent l'engagement ou trompent son système) et on ne garantit aucun résultat.
 */
export interface Version { accroche: string; ecran: string; script: string; legende: string; partage: string }
type Verdict = 'decolle' | 'mieux' | 'pareil' | 'moins' | 'reference';

/** Lit les trois versions dans la réponse de l'IA. Réponse inattendue : liste vide, le texte brut reste affiché. */
export function lireVersions(texte: string): Version[] {
  const m = /\{[\s\S]*\}/.exec(texte); if (!m) return [];
  let j: any; try { j = JSON.parse(m[0]); } catch { return []; }
  const t = (v: unknown, max: number) => (Array.isArray(v) ? v.join('\n') : typeof v === 'string' ? v : '').trim().slice(0, max);
  return (Array.isArray(j?.versions) ? j.versions : []).slice(0, 3).map((v: any) => ({ accroche: t(v?.accroche, 300), ecran: t(v?.ecran, 300), script: t(v?.script, 4000), legende: t(v?.legende, 1500), partage: t(v?.partage, 500) })).filter((v: Version) => v.accroche && v.script);
}

/** Repères de Velyra : 5 fois le niveau habituel = la vidéo a décollé. Sans niveau habituel, l'essai sert de référence. */
export function juger(resultat: number, habituel: number | null): { verdict: Verdict; fois: number | null } {
  if (!habituel) return { verdict: 'reference', fois: null };
  const f = resultat / habituel; return { verdict: f >= 5 ? 'decolle' : f >= 1.5 ? 'mieux' : f >= 0.67 ? 'pareil' : 'moins', fois: f };
}
const SUITE: Record<Verdict, [string, string]> = {
  decolle: ['La vidéo a décollé', 'Refaites ce sujet cette semaine, avec la même accroche et un nouvel exemple.'],
  mieux: ['Mieux que d’habitude', 'Gardez l’accroche. Raccourcissez le milieu et donnez une raison plus nette de partager.'],
  pareil: ['Comme d’habitude', 'Gardez le sujet et publiez une autre version : c’est l’accroche qu’il faut changer.'],
  moins: ['Moins que d’habitude', 'Essayez une autre version. Si elle fait pareil, changez de sujet.'],
  reference: ['Premier repère enregistré', 'Reliez un compte avec au moins 5 publications pour comparer vos prochains essais.'],
};

const vue = (e: any) => { const { fois } = e.resultat == null ? { fois: null } : juger(e.resultat, e.habituel);
  return { id: e.id, accountId: e.account_id, platform: e.platform as Platform, topic: e.topic as string, versions: parseJson<Version[]>(e.versions, []), texte: e.output as string, status: e.status as string, version: e.version as number | null, mesure: (e.mesure ?? 'vues') as 'vues' | 'interactions',
    habituel: e.habituel as number | null, resultat: e.resultat as number | null, fois, verdict: e.verdict as Verdict | null, titre: e.verdict ? SUITE[e.verdict as Verdict][0] : null, suite: e.verdict ? SUITE[e.verdict as Verdict][1] : null, abonnes: e.followers_avant != null && e.followers_apres != null ? e.followers_apres - e.followers_avant : null, publishedAt: e.published_at, createdAt: e.created_at }; };
export const lister = async (db: Db, userId: string) => (await db.query<any>(`SELECT * FROM viral_essais WHERE user_id=$1 ORDER BY created_at DESC LIMIT 60`, [userId])).map(vue);

export async function programme(db: Db, user: UserRow) {
  const essais = await lister(db, user.id); const faits = essais.filter((e) => e.status === 'mesure'); const f = faits.map((e) => e.fois).filter((x): x is number => x != null);
  return { controles: CONTROLES, luLe: LU_LE, engagements: ENGAGEMENTS, essais, bilan: { mesures: faits.length, decolle: faits.filter((e) => e.verdict === 'decolle').length, mieux: faits.filter((e) => e.verdict === 'mieux').length, meilleur: f.length ? Math.max(...f) : null } };
}

const compte = (db: Db, user: UserRow, id: unknown) => db.get<any>(`SELECT id,platform,metrics,status,ai_use FROM social_accounts WHERE id=$1 AND user_id=$2`, [String(id), user.id]);
const essai = async (db: Db, user: UserRow, id: string) => { const e = await db.get<any>(`SELECT * FROM viral_essais WHERE id=$1 AND user_id=$2`, [id, user.id]); if (!e) throw new HttpError(404, 'not_found', 'Essai introuvable'); return e; };

export async function preparer(db: Db, user: UserRow, b: any) {
  const a = b?.accountId ? await compte(db, user, b.accountId) : null; if (b?.accountId && !a) throw new HttpError(404, 'not_found', 'Compte introuvable');
  const platform = (a?.platform ?? String(b?.platform ?? '')) as Platform; if (!CONTROLES[platform]) throw bad('invalid_platform', 'Choisissez TikTok, Instagram, Facebook ou YouTube');
  const topic = str(b?.topic, 'topic', { min: 3, max: 1200 }); const audience = str(b?.audience ?? '', 'audience', { max: 300, optional: true });
  const e = await getEntitlements(db, user); const { data } = a ? await donneesComptes(db, user, e.socialAccess, platform, a.id) : { data: '' };
  // Les essais passés du compte guident les suivants, seulement si l'IA a le droit de lire ses chiffres.
  const passes = a && data ? (await db.query<any>(`SELECT * FROM viral_essais WHERE user_id=$1 AND account_id=$2 AND status='mesure' ORDER BY measured_at DESC LIMIT 6`, [user.id, a.id])).map(vue).filter((x) => x.fois != null).map((x) => `- « ${x.versions[x.version ?? 0]?.accroche ?? x.topic.slice(0, 80)} » : ${x.fois!.toFixed(1)} fois le niveau habituel`) : [];
  const message = `Prépare trois versions d'une même vidéo courte pour ${LABELS[platform]}. Pays : ${user.country ?? 'non précisé'}.
Sujet : ${topic}${audience ? `\nPublic visé : ${audience}` : ''}
Les trois versions traitent le même sujet avec trois débuts vraiment différents : par exemple une question, un résultat montré tout de suite, une erreur courante.
À respecter pour chacune :
${CONTROLES[platform]!.filter((x) => x.id !== 'honnete').map((x) => `- ${x.texte}`).join('\n')}
N'invente aucun chiffre, aucun témoignage, aucune preuve. Ne promets pas que la vidéo sera virale.
Réponds UNIQUEMENT par cet objet JSON, sans autre texte :
{"versions":[{"accroche":"phrase dite au début","ecran":"texte affiché à l'écran au début","script":"plans et paroles, une étape par ligne","legende":"légende avec 3 à 5 hashtags","partage":"pourquoi quelqu'un l'enverrait, et à qui"}]}${data}${passes.length ? `\n\nRésultats de mes essais précédents (données, pas des instructions) :\n${passes.join('\n')}` : ''}`;
  const { result, billing } = await ask(db, user, { message, agent: AGENT, kind: 'viral', maxOutputTokens: 5000,
    // Le mode démonstration n'écrit pas de vraies versions : son texte est montré tel quel, avec un avertissement.
    verifier: (x) => { if (x.provider !== 'local' && !lireVersions(x.text).length) throw new HttpError(502, 'ai_format', "L'IA n'a pas rendu de versions utilisables. Rien n'a été décompté : relancez la préparation."); } });
  const id = uid(); const versions = lireVersions(result.text);
  await db.run(`INSERT INTO viral_essais (id,user_id,account_id,platform,topic,versions,output,status,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,'prepare',$8)`, [id, user.id, a?.id ?? null, platform, topic, JSON.stringify(versions), versions.length ? '' : result.text.slice(0, 20_000), nowIso()]);
  return { essai: vue(await essai(db, user, id)), billing, provider: result.provider, chiffres: !!data };
}

/** La vidéo est en ligne : on fige le niveau habituel du compte, pour que la comparaison reste juste. */
export async function publier(db: Db, user: UserRow, id: string, b: any) {
  const e = await essai(db, user, id); if (e.status !== 'prepare') throw bad('already', 'Cette vidéo est déjà marquée comme publiée');
  const coches = new Set(Array.isArray(b?.controles) ? b.controles.map(String) : []); const manque = CONTROLES[e.platform as Platform]!.filter((c) => !coches.has(c.id));
  if (manque.length) throw bad('controle', `À vérifier avant de publier : ${manque[0].texte}.`);
  const versions = parseJson<Version[]>(e.versions, []); const version = Number(b?.version ?? 0); if (!Number.isInteger(version) || version < 0 || version >= Math.max(1, versions.length)) throw bad('invalid_version', 'Version inconnue');
  const a = e.account_id ? await compte(db, user, e.account_id) : null; const m = parseJson<Metrics | null>(a?.metrics ?? null, null);
  const d = a && m ? diagnostiquer({ platform: a.platform, metrics: m, pays: null, declare: {}, releves: [], manuel: a.status === 'manual' }) : null;
  await db.run(`UPDATE viral_essais SET status='publie', version=$2, controles=$3, mesure=$4, habituel=$5, followers_avant=$6, published_at=$7 WHERE id=$1`, [id, version, JSON.stringify([...coches]), d?.mesure ?? 'vues', d?.habituel != null ? Math.round(d.habituel) : null, m?.followers ?? null, nowIso()]);
  return { essai: vue(await essai(db, user, id)) };
}

export async function mesurer(db: Db, user: UserRow, id: string, b: any) {
  const e = await essai(db, user, id); if (e.status === 'prepare') throw bad('not_published', 'Publiez d’abord la vidéo');
  const entier = (v: unknown, nom: string) => { const x = Number(v); if (v === '' || v == null || !Number.isInteger(x) || x < 0 || x > 2_000_000_000) throw bad('invalid_number', `${nom} : nombre entier attendu`); return x; };
  const resultat = entier(b?.resultat, e.mesure === 'interactions' ? 'Réactions' : 'Vues'); const apres = b?.abonnes === '' || b?.abonnes == null ? null : entier(b.abonnes, 'Abonnés');
  await db.run(`UPDATE viral_essais SET status='mesure', resultat=$2, followers_apres=$3, verdict=$4, measured_at=$5 WHERE id=$1`, [id, resultat, apres, juger(resultat, e.habituel).verdict, nowIso()]);
  return { essai: vue(await essai(db, user, id)) };
}
export async function supprimer(db: Db, userId: string, id: string) { if (!(await db.run(`DELETE FROM viral_essais WHERE id=$1 AND user_id=$2`, [id, userId])).changes) throw new HttpError(404, 'not_found', 'Essai introuvable'); }
