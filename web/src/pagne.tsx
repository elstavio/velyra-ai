import { useId, useMemo, type ReactNode } from 'react';

/**
 * Le pagne : signature visuelle du site public.
 * Les wax représentent des objets du quotidien ; ici le motif est composé à partir du métier du visiteur.
 * Tout est dessiné en SVG par le code (aucune image externe) et déterministe : même métier, même pagne.
 * Deux détails viennent du vrai tissu : la couleur légèrement décalée du trait, et les craquelures de la cire.
 */
export const INK = '#15133f';
const C = { cobalt: '#2340d8', jaune: '#ffc51f', garance: '#e4352b', rose: '#ff9fb8', lagon: '#12a594', orange: '#ff7a1a', blanc: '#ffffff' };

/** Chaque forme : tracé, et couleur de remplissage ('a' = objet, 'b' = secondaire, null = trait seul). */
type Forme = [d: string, fill: 'a' | 'b' | null];
const rond = (x: number, y: number, r: number) => `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;

const OBJETS: Record<string, Forme[]> = {
  bobine: [
    ['M-30,-26H14V26H-30Z', 'a'], ['M-30,-14L14,-22M-30,-2L14,-10M-30,10L14,2M-30,22L14,14', null],
    ['M-38,-38H22V-26H-38Z', 'b'], ['M-38,26H22V38H-38Z', 'b'],
    ['M14,18C30,24 24,-6 35,-28', null], ['M34,-40C39,-40 40,-34 39,-28L33,38L30,-28C29,-35 30,-40 34,-40Z', 'b'], ['M34.5,-34V-27', null],
  ],
  peigne: [
    ['M-28,-6V34a4,4 0 0,0 8,0V-6M-16,-6V38a4,4 0 0,0 8,0V-6M-4,-6V40a4,4 0 0,0 8,0V-6M8,-6V38a4,4 0 0,0 8,0V-6M20,-6V34a4,4 0 0,0 8,0V-6', 'a'],
    ['M-34,-4C-34,-22 -14,-20 -12,-30C-11,-46 11,-46 12,-30C14,-20 34,-22 34,-4Z', 'a'], [rond(0, -30, 5), 'b'], ['M-22,-11H22', null],
  ],
  poisson: [
    ['M24,0L46,-22C42,-8 42,8 46,22Z', 'b'], ['M-6,-22C2,-38 16,-34 20,-16Z', 'b'],
    ['M-44,2C-28,-28 12,-30 30,0C12,30 -28,28 -44,2Z', 'a'], ['M-22,-17C-14,-6 -14,8 -22,19', null],
    ['M-8,-12q8,6 0,12q8,6 0,12M5,-14q8,7 0,14q8,7 0,14M17,-8q6,8 0,16', null], [rond(-30, -3, 3.4), 'b'],
  ],
  cabosse: [
    ['M-6,-34C-22,-50 -44,-40 -46,-26C-30,-18 -14,-22 -6,-34Z', 'b'], ['M-6,-34C-20,-36 -32,-32 -46,-26', null],
    ['M-8,-36C24,-40 38,-8 30,40C-8,40 -32,8 -8,-36Z', 'a'], ['M-8,-36C6,-16 18,10 30,40M-8,-36C-8,-4 6,26 30,40M-8,-36C18,-26 32,4 30,40', null],
  ],
  livre: [
    ['M0,-22C-14,-34 -34,-32 -44,-26V28C-34,22 -14,22 0,34Z', 'b'], ['M0,-22C14,-34 34,-32 44,-26V28C34,22 14,22 0,34Z', 'b'],
    ['M18,-31V-4L25,-10L32,-4V-30Z', 'a'], ['M-35,-14C-26,-18 -16,-16 -9,-11M-35,-1C-26,-5 -16,-3 -9,2M-35,12C-26,8 -16,10 -9,15M10,10C18,6 28,6 35,10', null],
  ],
  telephone: [
    ['M-20,-42H14a7,7 0 0,1 7,7V35a7,7 0 0,1 -7,7H-20a7,7 0 0,1 -7,-7V-35a7,7 0 0,1 7,-7Z', 'b'], ['M-21,-31H15V27H-21Z', 'a'],
    ['M-11,-14L8,-2L-11,10Z', 'b'], ['M-7,34.5H1', null], ['M32,-26C24,-34 20,-22 32,-12C44,-22 40,-34 32,-26Z', 'a'], ['M36,2C31,-3 28,5 36,11C44,5 41,-3 36,2Z', 'a'],
  ],
  taxi: [
    ['M-10,-32H10V-22H-10Z', 'b'], ['M-46,14V-2C-46,-6 -40,-6 -30,-7L-20,-22H16L30,-7C42,-6 46,-4 46,4V14Z', 'a'],
    ['M-22,-7L-15,-16H-3V-7ZM3,-7V-16H13L21,-7Z', 'b'], ['M-46,4H46M0,-7V14', null], [rond(-24, 16, 11), 'b'], [rond(24, 16, 11), 'b'], [rond(-24, 16, 3), null], [rond(24, 16, 3), null],
  ],
  parasol: [
    ['M-3,-8H3V44H-3Z', 'b'], ['M-30,22H30L24,42H-24Z', 'b'], ['M-24,22a8,8 0 0,1 16,0M-8,22a8,8 0 0,1 16,0M8,22a8,8 0 0,1 16,0Z', 'a'],
    ['M-44,-4C-40,-48 40,-48 44,-4C38,-11 28,-11 22,-4C15,-11 7,-11 0,-4C-7,-11 -15,-11 -22,-4C-28,-11 -38,-11 -44,-4Z', 'a'],
    ['M0,-37C-16,-32 -22,-18 -22,-4C-15,-11 -7,-11 0,-4C7,-11 15,-11 22,-4C22,-18 16,-32 0,-37Z', 'b'], ['M0,-44V-37M0,-37V-4M-30,32H30', null],
  ],
};

export interface Metier {
  id: string; nom: string; objet: string; fond: string; medaillon: string; petales: string; coeur: string; a: string; b: string; mots: RegExp;
  /** Souvenirs d'exemple, et réponse en deux morceaux selon que chaque souvenir est présent ou non. */
  souvenirs: [string, string]; demande: string; avec: [string, string]; sans: [string, string];
}
export const METIERS: Metier[] = [
  { id: 'commerce', nom: 'Commerce', objet: 'parasol', fond: C.jaune, medaillon: C.cobalt, petales: C.rose, coeur: C.blanc, a: C.garance, b: C.jaune, mots: /commer|vend|bouti|march|pagne|magasin/,
    souvenirs: ['Je vends des pagnes à Cocody', 'Mes clientes ont 25 à 40 ans, je les tutoie'], demande: 'Annonce ma nouvelle collection.',
    avec: ['Les nouveaux pagnes sont arrivés à la boutique de Cocody.', 'Passe les voir avant tes copines, tu auras le premier choix.'], sans: ['Notre nouvelle collection est disponible.', 'Nous vous attendons en magasin.'] },
  { id: 'couture', nom: 'Couture', objet: 'bobine', fond: C.rose, medaillon: C.garance, petales: C.jaune, coeur: C.blanc, a: C.cobalt, b: C.jaune, mots: /cout|styl|mode|tailleu|brod/,
    souvenirs: ['Il me faut 10 jours pour une tenue de mariage', 'Je demande la moitié à la commande'], demande: 'Réponds à une cliente qui veut une robe pour samedi.',
    avec: ['Une tenue de mariage me demande 10 jours, samedi est donc trop proche. Je peux vous proposer la semaine suivante.', 'La moitié du prix réserve votre place.'], sans: ['Merci pour votre message. Je vais voir si samedi est possible.', 'Dites-moi quel est votre budget.'] },
  { id: 'coiffure', nom: 'Coiffure', objet: 'peigne', fond: C.lagon, medaillon: C.jaune, petales: C.garance, coeur: C.blanc, a: C.orange, b: C.jaune, mots: /coif|tress|barb|beaut|salon|esth/,
    souvenirs: ['Le salon est fermé le lundi', 'Les nattes collées prennent 3 heures'], demande: 'Une cliente veut des nattes lundi à 16 h.',
    avec: ['Le salon est fermé le lundi. Je vous propose mardi à la même heure.', 'Prévoyez 3 heures pour des nattes collées.'], sans: ['Lundi à 16 h, c’est noté.', 'À bientôt au salon.'] },
  { id: 'maquis', nom: 'Restaurant', objet: 'poisson', fond: C.cobalt, medaillon: C.orange, petales: C.jaune, coeur: C.blanc, a: C.lagon, b: C.jaune, mots: /restau|maquis|cuisin|traiteu|alloco|bouff|chef/,
    souvenirs: ['Le vendredi, c’est poisson braisé et attiéké', 'Je livre à Yopougon à partir de deux plats'], demande: 'Écris le message de vendredi pour mes clients.',
    avec: ['Vendredi, le poisson braisé vous attend avec son attiéké.', 'Livraison à Yopougon dès deux plats.'], sans: ['Vendredi, venez découvrir notre plat du jour.', 'Commandes par téléphone.'] },
  { id: 'cacao', nom: 'Agriculture', objet: 'cabosse', fond: C.garance, medaillon: C.jaune, petales: C.lagon, coeur: C.blanc, a: C.orange, b: C.lagon, mots: /agri|cacao|plant|ferm|elev|café|cafe|cultiv|champ/,
    souvenirs: ['Notre coopérative compte 42 producteurs', 'Nos fèves sèchent 6 jours au soleil'], demande: 'Présente-nous à un acheteur en deux phrases.',
    avec: ['Nous sommes une coopérative de 42 producteurs de cacao.', 'Nos fèves sèchent 6 jours au soleil avant la mise en sac.'], sans: ['Nous sommes des producteurs de cacao.', 'Nos fèves sont préparées avec soin.'] },
  { id: 'etudes', nom: 'Études', objet: 'livre', fond: C.jaune, medaillon: C.garance, petales: C.blanc, coeur: C.cobalt, a: C.garance, b: C.blanc, mots: /étud|etud|élève|eleve|ensei|prof|univers|lycé|lyce|écol|ecol/,
    souvenirs: ['Je suis en licence 2 de droit', 'Je révise le soir, 45 minutes par séance'], demande: 'Aide-moi à préparer mon examen.',
    avec: ['On part de votre programme de licence 2 de droit, une matière à la fois.', 'Chaque soir : 30 minutes de cours, puis 15 minutes de questions.'], sans: ['Commencez par lister les chapitres à revoir.', 'Fixez ensuite un planning qui vous convient.'] },
  { id: 'creation', nom: 'Création', objet: 'telephone', fond: C.cobalt, medaillon: C.rose, petales: C.blanc, coeur: C.jaune, a: C.garance, b: C.blanc, mots: /créa|crea|tiktok|influ|vidéo|video|photo|music|musiq|artist|youtub/,
    souvenirs: ['Mes vidéos parlent de cuisine à petit budget', 'Je publie le mardi et le samedi'], demande: 'Trouve ma prochaine vidéo.',
    avec: ['Un repas pour quatre avec un seul billet, courses comprises.', 'À tourner lundi pour une sortie mardi.'], sans: ['Montrez les coulisses de votre quotidien.', 'Publiez quand votre audience est en ligne.'] },
  { id: 'transport', nom: 'Transport', objet: 'taxi', fond: C.orange, medaillon: C.lagon, petales: C.jaune, coeur: C.blanc, a: C.garance, b: C.jaune, mots: /taxi|transp|chauff|livr|zem|gbaka|moto|logist/,
    souvenirs: ['Je fais Abidjan–Bassam tous les matins', 'Départ 6 h 30, quatre places'], demande: 'Réponds à quelqu’un qui cherche un trajet demain.',
    avec: ['Oui, je fais Abidjan–Bassam demain matin.', 'Départ à 6 h 30, il y a quatre places dans la voiture.'], sans: ['Oui, dites-moi votre trajet.', 'À quelle heure voulez-vous partir ?'] },
];

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; };
const hasard = (g: number) => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Un métier connu donne son motif ; un métier inconnu garde l'exemple « commerce » avec des couleurs tirées de ses lettres. */
export function metierDe(texte: string): Metier {
  const t = texte.trim().toLowerCase(); if (!t) return METIERS[0];
  const connu = METIERS.find((m) => m.nom.toLowerCase() === t || m.mots.test(t)); if (connu) return connu;
  const k = METIERS[hash(t) % METIERS.length];
  return { ...METIERS[0], fond: k.fond, medaillon: k.medaillon, petales: k.petales, coeur: k.coeur, a: k.a, b: k.b };
}

export function Objet({ m, taille = 100 }: { m: Metier; taille?: number }) {
  const col = (f: 'a' | 'b') => (f === 'a' ? m.a : m.b);
  return (<g transform={`scale(${taille / 100})`} strokeLinejoin="round" strokeLinecap="round">
    <g transform="translate(2,2.5)">{OBJETS[m.objet].map(([d, f], i) => f && <path key={i} d={d} fill={col(f)} />)}</g>
    <g fill="none" stroke={INK} strokeWidth="3.2">{OBJETS[m.objet].map(([d], i) => <path key={i} d={d} />)}</g>
  </g>);
}

function Medaillon({ m, n }: { m: Metier; n: number }) {
  const tour = (k: number, f: (a: number, i: number) => ReactNode) => Array.from({ length: k }, (_, i) => f((360 / k) * i, i));
  const petale = 'M0,-63C-13,-74 -11,-90 0,-97C11,-90 13,-74 0,-63Z';
  const feston = useMemo(() => { const k = 24, p = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`; let d = `M${p(0, 101)}`; for (let i = 1; i <= k; i++) d += `A14,14 0 0,1 ${p((2 * Math.PI * i) / k, 101)}`; return d + 'Z'; }, []);
  return (<>
    <g transform="translate(3,3.5)"><path d={feston} fill={m.medaillon} />{tour(n, (a) => <path key={a} d={petale} transform={`rotate(${a})`} fill={m.petales} />)}<circle r="57" fill={m.coeur} /></g>
    <g fill="none" stroke={INK} strokeWidth="3.2" strokeLinejoin="round"><path d={feston} />{tour(n, (a) => <path key={a} d={petale} transform={`rotate(${a})`} />)}<circle r="57" /></g>
    <g fill={INK}>{tour(n, (a) => <circle key={a} r="2.6" cy="-80" transform={`rotate(${a})`} />)}{tour(n, (a) => <circle key={a} r="2.4" cy="-68" transform={`rotate(${a + 180 / n})`} />)}</g>
    <Objet m={m} taille={92} />
  </>);
}

/** Toile complète. `texte` fixe le tirage (nombre de pétales, craquelures) ; `m` fixe l'objet et les couleurs. */
export function Pagne({ m, texte, l = 1440, h = 900 }: { m: Metier; texte: string; l?: number; h?: number }) {
  const id = useId().replace(/[^\w]/g, '');
  const g = hash(texte.trim().toLowerCase() || m.id);
  const n = [12, 10, 14, 16][g % 4];
  const { grands, petits, craquelures } = useMemo(() => {
    const D = 236, W = D * Math.sqrt(3) / 2; const grands: number[][] = [], petits: number[][] = [];
    for (let c = -1; c * W < l + W; c++) for (let r = -1; r * D < h + D; r++) {
      const x = l / 2 % W + c * W, y = r * D + (c & 1 ? D / 2 : 0) + 40;
      grands.push([x, y, Math.hypot(x - l * .62, y - h * .4)]); petits.push([x + W / 3, y + D / 2], [x + 2 * W / 3, y]);
    }
    const al = hasard(g); const craquelures = Array.from({ length: 34 }, () => {
      let x = al() * l, y = al() * h, a = al() * Math.PI * 2, d = `M${x.toFixed(0)},${y.toFixed(0)}`;
      for (let i = 0, k = 5 + al() * 9; i < k; i++) { a += (al() - .5) * 1.1; const p = 14 + al() * 30; x += Math.cos(a) * p; y += Math.sin(a) * p; d += `L${x.toFixed(0)},${y.toFixed(0)}`; } return d;
    }).join('');
    return { grands, petits, craquelures };
  }, [g, l, h]);
  return (
    <svg className="toile" viewBox={`0 0 ${l} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`${id}p`} width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="8" cy="8" r="2.1" fill={INK} /></pattern>
        <g id={`${id}m`}><Medaillon m={m} n={n} /></g>
        <g id={`${id}s`}><circle r="27" fill={m.fond} />{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} transform={`rotate(${a})`} d="M0,-4C-8,-12 -6,-21 0,-24C6,-21 8,-12 0,-4Z" fill={m.petales} stroke={INK} strokeWidth="2.6" />)}<circle r="4.5" fill={INK} /></g>
      </defs>
      <rect width={l} height={h} fill={m.fond} /><rect width={l} height={h} fill={`url(#${id}p)`} />
      {petits.map(([x, y], i) => <use key={i} href={`#${id}s`} x={x} y={y} />)}
      <g key={m.id + g}>{grands.map(([x, y, d], i) => <g key={i} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}><circle r="112" fill={m.fond} /><g className="tampon" style={{ animationDelay: `${Math.round(d * .7)}ms` }}><use href={`#${id}m`} /></g></g>)}</g>
      <path d={craquelures} fill="none" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" opacity=".5" />
    </svg>
  );
}
