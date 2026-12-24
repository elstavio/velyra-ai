import type { Metrics, Platform } from '../providers/social.js';
import { COUNTRIES } from '../data/regions.js';
import { PROGRAMMES, VERIFIE, seuilsYoutubePub, type Programme, type Source } from '../data/monetisation.js';

/**
 * Diagnostic gratuit d'un compte : (1) monétisation, programme par programme, d'après les conditions officielles ;
 * (2) potentiel de portée, d'après les seuls chiffres du compte. Calcul déterministe, sans IA : même entrée, même résultat.
 * Aucune promesse : la plateforme décide seule de la monétisation, et personne ne peut garantir une vidéo virale.
 */
export interface Declare { pays?: string; majeur?: boolean; heures12m?: number; shorts90j?: number; vues30j?: number; pro?: boolean }
export type Etat = 'ok' | 'non' | 'verifier';
export interface Condition { texte: string; etat: Etat; detail: string; pct?: number; demande?: keyof Declare }
export interface ResultatProgramme { id: string; nom: string; gain: string; statut: 'pret' | 'manque' | 'verifier' | 'pays' | 'invitation'; conditions: Condition[]; note?: string; sources: Source[] }
export interface Signal { id: string; titre: string; etat: 'fort' | 'moyen' | 'faible' | 'inconnu'; valeur: string; explication: string }
export interface Diagnostic {
  monetisation: { verdict: 'possible' | 'proche' | 'pas_encore' | 'verifier' | 'pays' | 'sans_objet'; titre: string; resume: string; programmes: ResultatProgramme[]; verifie: string };
  portee: { verdict: 'prouve' | 'possible' | 'travail' | 'insuffisant'; titre: string; resume: string; signaux: Signal[] };
  marche: { titre: string; vues: number | null; interactions: number; fois: number | null; at: string | null }[]; marchePas: string[]; actions: { titre: string; pourquoi: string }[]; mesure: 'vues' | 'interactions';
  /** Niveau habituel (médiane) d'une publication ; null sous 5 publications. */ habituel: number | null;
}
export interface Entree { platform: Platform; metrics: Metrics | null; pays: string | null; declare: Declare; releves: { day: string; followers: number | null }[]; manuel: boolean; now?: Date }

const n = (x: number) => new Intl.NumberFormat('fr-FR').format(Math.round(x));
const mediane = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };
const jours = (a: Date, iso: string | null) => (iso ? (a.getTime() - Date.parse(iso)) / 86_400_000 : NaN);
const fois = (x: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(x);

function seuil(texte: string, valeur: number | null | undefined, cible: number, unite: string, demande?: keyof Declare): Condition {
  if (valeur == null) return { texte, etat: 'verifier', detail: demande ? "La plateforme ne transmet pas ce chiffre. Saisissez-le pour compléter l'analyse." : 'Chiffre non reçu.', demande };
  return valeur >= cible ? { texte, etat: 'ok', detail: `Vous en avez ${n(valeur)}.`, pct: 100, demande } : { texte, etat: 'non', detail: `Vous en avez ${n(valeur)}, il en manque ${n(cible - valeur)} ${unite}.`.trim(), pct: Math.floor((valeur / cible) * 100), demande };
}
/** « A ou B » : une seule des deux conditions suffit. */
function ou(texte: string, a: Condition, b: Condition): Condition {
  if (a.etat === 'ok' || b.etat === 'ok') return { texte, etat: 'ok', detail: a.etat === 'ok' ? a.detail : b.detail, pct: 100, demande: a.demande };
  if (a.etat === 'verifier' || b.etat === 'verifier') return { ...(a.etat === 'verifier' ? a : b), texte };
  const m = (a.pct ?? 0) >= (b.pct ?? 0) ? a : b; return { ...m, texte };
}

function conditions(p: Programme, e: Entree, pays: string | null, now: Date): Condition[] {
  const f = e.metrics?.followers ?? null, d = e.declare; const out: Condition[] = [];
  const nomPays = pays ? COUNTRIES[pays]?.name ?? pays : null;
  if (!p.pays) out.push({ texte: 'Pays éligible', etat: 'verifier', detail: 'Liste officielle non trouvée.' });
  else if (!pays || pays === 'OTHER') out.push({ texte: 'Pays éligible', etat: 'verifier', detail: 'Indiquez votre pays de résidence.', demande: 'pays' });
  else out.push(p.pays.includes(pays) ? { texte: 'Pays éligible', etat: 'ok', detail: `${nomPays} figure sur la liste officielle.` } : { texte: 'Pays éligible', etat: 'non', detail: `${nomPays} ne figure pas sur la liste officielle au ${VERIFIE.split('-').reverse().join('/')}.` });
  const age: Condition = { texte: 'Avoir 18 ans ou plus', etat: d.majeur == null ? 'verifier' : d.majeur ? 'ok' : 'non', detail: d.majeur == null ? 'À confirmer par vous.' : d.majeur ? 'Confirmé par vous.' : 'Vous avez indiqué être mineur.', demande: 'majeur' };
  const abonnes = (c: number) => seuil(`${n(c)} abonnés`, f, c, 'abonnés');
  switch (p.id) {
    case 'youtube_fans': {
      const datees = (e.metrics?.recent ?? []).filter((r) => r.at); const k = datees.filter((r) => jours(now, r.at) <= 90).length;
      out.push(abonnes(500), datees.length || e.metrics?.posts === 0 ? seuil('3 vidéos publiques en 90 jours', k, 3, 'vidéo(s)') : { texte: '3 vidéos publiques en 90 jours', etat: 'verifier', detail: 'Dates de publication non reçues.' });
      out.push(ou('3 000 heures vues en 12 mois, ou 3 millions de vues Shorts en 90 jours', seuil('', d.heures12m, 3000, 'heures', 'heures12m'), seuil('', d.shorts90j, 3_000_000, 'vues', 'shorts90j'))); break;
    }
    case 'youtube_pub': {
      const s = seuilsYoutubePub(now); out.push(abonnes(1000), ou(`${n(s.heures)} heures vues en 12 mois, ou ${n(s.shorts / 1e6)} millions de vues Shorts en 90 jours`, seuil('', d.heures12m, s.heures, 'heures', 'heures12m'), seuil('', d.shorts90j, s.shorts, 'vues', 'shorts90j')), age);
      if (out[3].etat === 'non') out[3] = { ...out[3], etat: 'verifier', detail: 'Pour un mineur, un parent ou tuteur doit gérer le compte AdSense.' }; break;
    }
    case 'tiktok_recompenses': out.push(abonnes(10_000), seuil('100 000 vues sur les 30 derniers jours', d.vues30j, 100_000, 'vues', 'vues30j')); break;
    case 'tiktok_live': out.push(age, { texte: "Nombre d'abonnés exigé", etat: 'verifier', detail: 'Non publié sur les pages officielles que nous avons pu lire.' }); break;
    case 'facebook_contenu': out.push({ texte: 'Invitation reçue de Meta', etat: 'verifier', detail: 'Elle arrive dans votre tableau de bord Facebook ou Meta Business Suite.' }, { texte: 'Respect des règles de monétisation de Meta', etat: 'verifier', detail: 'Meta les contrôle elle-même.' }); break;
    case 'facebook_etoiles': {
      const c = abonnes(500); const vieux = e.releves.some((r) => jours(now, r.day) >= 30); const tenu = e.releves.filter((r) => jours(now, r.day) <= 31).every((r) => (r.followers ?? 0) >= 500);
      out.push(c.etat !== 'ok' ? { ...c, texte: '500 abonnés pendant 30 jours de suite' } : vieux && tenu ? { ...c, texte: '500 abonnés pendant 30 jours de suite', detail: "Vérifié d'après nos relevés." } : { texte: '500 abonnés pendant 30 jours de suite', etat: 'verifier', detail: `Vous en avez ${n(f!)}. La durée de 30 jours reste à confirmer.`, pct: 100 }, age); break;
    }
    case 'instagram_abonnements': out.push(abonnes(10_000), e.manuel ? { texte: 'Compte professionnel', etat: d.pro == null ? 'verifier' : d.pro ? 'ok' : 'non', detail: d.pro == null ? 'À confirmer par vous.' : d.pro ? 'Confirmé par vous.' : 'Passez en compte professionnel dans les réglages Instagram : c’est gratuit.', demande: 'pro' } : { texte: 'Compte professionnel', etat: 'ok', detail: 'Oui, seuls ces comptes peuvent être reliés.' }, age); break;
  }
  return out;
}

function monetisation(e: Entree, now: Date): Diagnostic['monetisation'] {
  const pays = e.declare.pays ?? e.pays; const base = { verifie: VERIFIE };
  const programmes: ResultatProgramme[] = PROGRAMMES.filter((p) => p.platform === e.platform).map((p) => {
    const c = conditions(p, e, pays, now);
    const statut = c[0].etat === 'non' ? 'pays' : c.some((x) => x.etat === 'non') ? 'manque' : p.surInvitation && c[0].etat === 'ok' ? 'invitation' : c.some((x) => x.etat === 'verifier') ? 'verifier' : 'pret';
    const bascule = p.id === 'youtube_pub' && now < new Date('2027-02-01T00:00:00Z') ? "À partir du 1er février 2027, YouTube demandera aux nouveaux créateurs 8 000 heures ou 20 millions de vues Shorts." : undefined;
    return { id: p.id, nom: p.nom, gain: p.gain, statut, conditions: c, note: bascule ?? p.note, sources: p.sources };
  });
  if (!programmes.length) return { ...base, verdict: 'sans_objet', titre: 'Pas de programme de monétisation ici', resume: "Ce réseau sert à vendre et à répondre à vos clients. Il n'a pas de programme qui rémunère les vues.", programmes };
  const a = (s: ResultatProgramme['statut']) => programmes.filter((p) => p.statut === s);
  const noms = (l: ResultatProgramme[]) => l.map((p) => `« ${p.nom.replace(/^[^:]+: /, '')} »`).join(' et ');
  if (a('pret').length) return { ...base, verdict: 'possible', titre: 'Vous pouvez demander la monétisation', resume: `Les conditions chiffrées sont remplies pour ${noms(a('pret'))}. La plateforme examine ensuite votre compte et prend seule la décision.`, programmes };
  const m = a('manque'); const pcts = m.map((p) => Math.min(...p.conditions.filter((c) => c.etat === 'non').map((c) => c.pct ?? 0)));
  if (!a('invitation').length && a('verifier').length && a('verifier').every((x) => x.id === 'tiktok_live')) return { ...base, verdict: 'verifier', titre: 'À vérifier dans TikTok', resume: `Nous n'avons pas trouvé de règle officielle chiffrée pour les cadeaux pendant les LIVE. Ouvrez TikTok : si l'option LIVE apparaît, vous y avez accès.${a('pays').length ? ` Votre pays n'est pas accepté pour ${noms(a('pays'))}.` : m.length ? ` Pour ${noms(m)}, il manque des conditions : elles sont détaillées ci-dessous.` : ''}`, programmes };
  if (a('invitation').length || a('verifier').length) { const l = [...a('verifier'), ...a('invitation')]; return { ...base, verdict: 'verifier', titre: a('verifier').length ? 'Possible, à confirmer' : 'Possible sur invitation', resume: `Rien ne s'y oppose pour ${noms(l)}, mais il reste un point que nous ne pouvons pas lire à votre place.${a('pays').length ? ` En revanche, votre pays n'est pas accepté pour ${noms(a('pays'))}.` : ''}`, programmes }; }
  if (m.length) { const proche = Math.max(...pcts) >= 50; return { ...base, verdict: proche ? 'proche' : 'pas_encore', titre: proche ? 'Pas encore, mais vous approchez' : 'Pas encore possible', resume: `Votre pays est accepté. Il manque des conditions pour ${noms(m)} : elles sont détaillées ci-dessous.`, programmes }; }
  return { ...base, verdict: 'pays', titre: "Pas ouverte dans votre pays aujourd'hui", resume: `Aucun programme officiel de ce réseau n'accepte votre pays pour l'instant. Votre compte peut quand même vous rapporter : ventes, partenariats avec des marques, prestations.`, programmes };
}

function portee(e: Entree, now: Date) {
  const r = e.metrics?.recent ?? [], f = e.metrics?.followers ?? null; const inter = (x: Metrics['recent'][number]) => (x.likes ?? 0) + (x.comments ?? 0) + (x.shares ?? 0);
  const avecVues = r.filter((x) => x.views != null); const mesure: 'vues' | 'interactions' = avecVues.length >= Math.max(1, r.length / 2) ? 'vues' : 'interactions';
  const l = mesure === 'vues' ? avecVues : r; const val = (x: Metrics['recent'][number]) => (mesure === 'vues' ? x.views! : inter(x)); const med = mediane(l.map(val));
  const tri = [...l].sort((a, b) => val(b) - val(a)); const S: Signal[] = []; const mot = mesure === 'vues' ? 'vues' : 'interactions';
  const marche = tri.slice(0, 3).filter((x) => val(x) > 0).map((x) => ({ titre: x.title.trim() || 'Publication sans titre', vues: x.views, interactions: inter(x), fois: med ? val(x) / med : null, at: x.at }));
  if (l.length < 5) return { S, marche, mesure, verdict: 'insuffisant' as const, med, best: 0, l };
  const best = val(tri[0]), pic = med ? best / med : 0;
  if (mesure === 'vues' && f) { const q = med / f; S.push({ id: 'audience', titre: 'Au-delà de vos abonnés', etat: q >= 1 ? 'fort' : q >= 0.3 ? 'moyen' : 'faible', valeur: `${n(med)} vues en général pour ${n(f)} abonnés`, explication: q >= 1 ? 'Vos publications touchent régulièrement plus de monde que vos abonnés : la plateforme les montre à de nouvelles personnes.' : q >= 0.3 ? 'Une partie de vos abonnés vous voit, mais peu de nouvelles personnes.' : "La plupart de vos abonnés ne voient pas vos publications." }); }
  else S.push({ id: 'audience', titre: 'Au-delà de vos abonnés', etat: 'inconnu', valeur: 'Vues non transmises', explication: 'Ce réseau ne nous transmet pas vos vues. Nous comparons donc vos publications sur les réactions.' });
  S.push({ id: 'pic', titre: 'Votre meilleure publication', etat: pic >= 5 ? 'fort' : pic >= 2.5 ? 'moyen' : 'faible', valeur: med ? `${fois(pic)} fois votre niveau habituel` : 'Pas de niveau habituel mesurable', explication: pic >= 5 ? 'Une publication a déjà nettement dépassé les autres. C’est la piste à reprendre.' : pic >= 2.5 ? 'Une publication se détache. Refaites-la sous un autre angle pour vérifier que ce n’est pas un hasard.' : 'Vos publications se ressemblent dans leurs résultats : aucun sujet ne se détache encore.' });
  const base = mesure === 'vues' ? l.reduce((s, x) => s + x.views!, 0) : (f ?? 0) * l.length; const taux = base ? l.reduce((s, x) => s + inter(x), 0) / base : null;
  if (taux != null) S.push({ id: 'reaction', titre: 'Réactions', etat: taux >= 0.08 ? 'fort' : taux >= 0.03 ? 'moyen' : 'faible', valeur: `${fois(taux * 100)} réactions pour 100 ${mesure === 'vues' ? 'vues' : 'abonnés, par publication'}`, explication: "J'aime, commentaires et partages réunis." });
  const p = l.filter((x) => x.shares != null); const pv = p.reduce((s, x) => s + (x.views ?? 0), 0);
  if (mesure === 'vues' && p.length >= 5 && pv) { const q = (p.reduce((s, x) => s + x.shares!, 0) / pv) * 1000; S.push({ id: 'partage', titre: 'Partages', etat: q >= 10 ? 'fort' : q >= 3 ? 'moyen' : 'faible', valeur: `${fois(q)} partages pour 1 000 vues`, explication: 'Un partage amène une personne qui ne vous suit pas encore.' }); }
  const dates = l.filter((x) => x.at).map((x) => jours(now, x.at)); const mois = dates.filter((x) => x <= 30).length;
  if (dates.length >= 5) S.push({ id: 'rythme', titre: 'Régularité', etat: mois >= 12 ? 'fort' : mois >= 4 ? 'moyen' : 'faible', valeur: `${mois}${mois >= 20 ? ' ou plus' : ''} publications en 30 jours`, explication: mois >= 4 ? 'Vous publiez assez souvent pour comparer et progresser.' : 'Vous publiez trop rarement pour savoir ce qui plaît.' });
  const ord = l.filter((x) => x.at).sort((a, b) => Date.parse(b.at!) - Date.parse(a.at!)); const h = Math.floor(ord.length / 2);
  if (h >= 4) { const a = mediane(ord.slice(0, h).map(val)), b = mediane(ord.slice(-h).map(val)); if (b) { const q = a / b; S.push({ id: 'tendance', titre: 'Tendance', etat: q >= 1.2 ? 'fort' : q >= 0.8 ? 'moyen' : 'faible', valeur: `${q >= 1 ? '+' : '−'}${n(Math.abs(q - 1) * 100)} % de ${mot}`, explication: 'Vos publications récentes comparées aux précédentes.' }); } }
  const forts = S.filter((s) => s.etat === 'fort').length; const depasse = mesure === 'vues' && f != null && best > f && pic >= 5;
  return { S, marche, mesure, verdict: depasse ? 'prouve' as const : forts >= 2 || pic >= 2.5 ? 'possible' as const : 'travail' as const, med, best, l };
}

export function diagnostiquer(e: Entree): Diagnostic {
  const now = e.now ?? new Date(); const m = monetisation(e, now); const p = portee(e, now); const mot = p.mesure === 'vues' ? 'vues' : 'réactions';
  const textes = {
    prouve: ['Vos vidéos peuvent dépasser votre audience', `C'est déjà arrivé : ${n(p.best)} ${mot} pour votre meilleure publication, contre ${n(p.med)} d'habitude. Le travail consiste à le reproduire.`],
    possible: ['Il y a une piste sérieuse', 'Certaines publications se détachent. En les reprenant méthodiquement, vous augmentez vos chances, sans garantie.'],
    travail: ['Rien ne se détache encore', "Aucune publication ne sort du lot pour l'instant. Commencez par les actions ci-dessous, puis relancez l'analyse."],
    insuffisant: ['Pas assez de publications pour juger', `Il en faut au moins 5 avec des chiffres, nous en avons ${p.l.length}. Nous préférons ne rien conclure.`],
  }[p.verdict];
  const s = (id: string) => p.S.find((x) => x.id === id)?.etat; const marchePas: string[] = []; const actions: Diagnostic['actions'] = [];
  const faible = p.S.filter((x) => x.etat === 'faible'); for (const x of faible) marchePas.push(`${x.titre} : ${x.valeur}. ${x.explication}`);
  const top = p.marche[0];
  if (p.verdict === 'insuffisant') actions.push({ titre: 'Publiez 5 vidéos courtes sur 5 sujets différents', pourquoi: "Avec 5 résultats, l'analyse peut comparer et vous dire quel sujet garder." });
  else if (top && (top.fois ?? 0) >= 2.5) actions.push({ titre: `Refaites « ${top.titre.slice(0, 60)}${top.titre.length > 60 ? '…' : ''} » sous 3 angles`, pourquoi: `Elle a fait ${fois(top.fois!)} fois votre niveau habituel : c'est votre meilleure preuve.` });
  if (s('rythme') === 'faible') actions.push({ titre: 'Tenez 3 publications par semaine pendant un mois', pourquoi: 'Sans rythme, impossible de distinguer un bon sujet d’un coup de chance.' });
  if (s('partage') === 'faible') actions.push({ titre: 'Terminez par une raison de partager', pourquoi: 'Une astuce à envoyer à un ami, une question à se poser à deux : les partages amènent les nouveaux abonnés.' });
  if (s('audience') === 'faible' || s('pic') === 'faible') actions.push({ titre: 'Testez 3 accroches pour les 2 premières secondes', pourquoi: "Même sujet, trois débuts différents : gardez celui qui retient le mieux." });
  if (s('reaction') === 'faible') actions.push({ titre: 'Posez une question simple dans chaque publication', pourquoi: 'Vos vues ne se transforment pas encore en commentaires.' });
  if (m.verdict === 'pays') actions.push({ titre: 'Préparez une page de présentation pour les marques', pourquoi: "Les programmes officiels n'acceptent pas votre pays : les partenariats et vos propres ventes sont la voie disponible." });
  const manque = m.programmes.filter((x) => x.statut === 'manque').flatMap((x) => x.conditions.filter((c) => c.etat === 'non').map((c) => ({ c, x })))[0];
  if (manque) actions.push({ titre: `Visez : ${manque.c.texte}`, pourquoi: `${manque.c.detail} C'est la condition à atteindre pour ${manque.x.nom}.` });
  if (actions.length < 2) actions.push({ titre: 'Relancez l’analyse après 5 nouvelles publications', pourquoi: 'Vous verrez si la tendance se confirme.' });
  return { monetisation: m, portee: { verdict: p.verdict, titre: textes[0], resume: textes[1], signaux: p.S }, marche: p.marche, marchePas, actions: actions.slice(0, 4), mesure: p.mesure, habituel: p.l.length >= 5 ? p.med : null };
}

/** Résumé court pour l'agent de contenu (données calculées, pas d'instruction). */
export const resumer = (d: Diagnostic) => `  Diagnostic Velyra : ${d.portee.titre}. ${d.monetisation.titre}.${d.marchePas.length ? ` À corriger : ${d.marchePas.map((x) => x.split(' : ')[0]).join(', ')}.` : ''}`;
