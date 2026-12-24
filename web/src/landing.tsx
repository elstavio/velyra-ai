import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { api } from './api';
import { useAsync } from './ui';
import { Glyphe, Points } from './points';
import { TransparencyBanner } from './compliance';

const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const defiler = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: calme() ? 'auto' : 'smooth' });

/** Ajoute la classe « vu » une seule fois, quand l'élément entre à l'écran. */
function useVu<T extends HTMLElement>(marge = '-18%'): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null); const [vu, setVu] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVu(true); io.disconnect(); } }, { rootMargin: `0px 0px ${marge} 0px` }); io.observe(ref.current!); return () => io.disconnect(); }, [marge]);
  return [ref, vu];
}
/** Titre dont les mots montent un à un derrière un cache. Le texte reste lu d'un seul tenant. */
function Titre({ children, as: T = 'h2' }: { children: string; as?: 'h1' | 'h2' }) {
  const [ref, vu] = useVu<HTMLHeadingElement>('-8%');
  return <T ref={ref} className={`montee${vu ? ' vu' : ''}`} aria-label={children}>{children.split(' ').map((m, i) => <span key={i} aria-hidden="true"><i style={{ transitionDelay: `${i * 55}ms` }}>{m}</i> </span>)}</T>;
}

export function Marque({ href = '#/' }: { href?: string }) {
  return <a className="marque" href={href}><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 12h15l11 27 11-27h15L38 54H26z" fill="currentColor" /></svg>Velyra AI</a>;
}
export function EnTetePublic({ accueil }: { accueil?: boolean }) {
  const [haut, setHaut] = useState(true);
  useEffect(() => { const f = () => setHaut(scrollY < innerHeight * 0.8); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  return (<header className={`tete${accueil && haut ? ' surbleu' : ''}`}><div className="large">
    <Marque /><span className="pousse" />{accueil && <button type="button" className="lien prixlien" onClick={() => defiler('offres')}>Prix</button>}<a className="lien" href="#/connexion">Connexion</a><a className="bouton petit" href="#/inscription">S'inscrire</a>
  </div></header>);
}
export function PiedPublic() {
  return (<footer className="pied"><div className="large"><Marque />
    <nav aria-label="Pied de page"><a href="#/inscription">Créer un compte</a><a href="#/connexion">Connexion</a><a href="#/confidentialite">Confidentialité</a><a href="#/conditions">Conditions d'utilisation</a><a href="#/conformite">Centre de conformité</a></nav>
  </div></footer>);
}

/* ------------------------------------------------------------------ Programmes de monétisation ouverts dans un pays */
const RESEAUX: Record<string, string> = { youtube: 'YouTube', tiktok: 'TikTok', facebook: 'Facebook', instagram: 'Instagram' };
function Programmes({ cfg }: { cfg: any }) {
  const liste: any[] = cfg?.countries ?? []; const [choix, setChoix] = useState(''); const pays = choix || (liste.length ? paysProbable(liste) : ''); const r = useAsync(() => api('/api/monetisation')); const d: any = r.data; const [ref, vu] = useVu<HTMLUListElement>('-20%');
  const etat = (p: any): [string, string] => (!p.pays || pays === 'OTHER' || !pays ? ['À vérifier', 'doute'] : p.pays.includes(pays) ? [p.surInvitation ? 'Ouvert, sur invitation' : 'Ouvert', 'ouvert'] : ['Fermé', 'ferme']);
  const n = (d?.programmes ?? []).filter((p: any) => etat(p)[1] === 'ouvert').length;
  return (<section className="programmes-p"><div className="large">
    <div className="tetiere"><Titre>Qui paie les créateurs, dans votre pays ?</Titre><label className="pays"><span>Votre pays</span><select value={pays} onChange={(e) => setChoix(e.target.value)}>{liste.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label></div>
    <ul ref={ref} className={vu ? 'vu' : ''} aria-live="polite">{(d?.programmes ?? []).map((p: any, i: number) => { const [t, k] = etat(p); return <li key={p.id} style={{ ['--i' as any]: i }}><b>{RESEAUX[p.platform]}</b><span>{p.nom.replace(/^[^:]+: /, '').replace(/^./, (c: string) => c.toUpperCase())}</span><em key={t} className={k}>{t}</em></li>; })}</ul>
    {d && <p className="note">{n === 0 && pays !== 'OTHER' ? 'Aucun programme confirmé ouvert ici. Un compte peut quand même rapporter par vos ventes et vos partenariats, et Velyra vous le dira franchement. ' : ''}D'après les pages officielles de chaque réseau, lues le {d.verifie.split('-').reverse().join('/')}. Il faut aussi remplir leurs conditions : l'analyse gratuite les vérifie avec vos chiffres.</p>}
  </div></section>);
}

/* ------------------------------------------------------------------ Programme viral : trois versions, un contrôle, une mesure */
const VERSIONS: [string, number][] = [['Tu jettes tes sandales trop tôt.', 0.9], ['Regarde cette semelle avant et après.', 6.2], ['L’erreur que tout le monde fait avec la colle.', 2.1]];
function Decollage() {
  const e: any = useAsync(() => api('/api/engagements')).data; const [ref, vu] = useVu<HTMLDivElement>('-20%');
  return (<section className="decollage"><div className="large">
    <div className="haut"><Titre>Donnez à chaque vidéo ses meilleures chances.</Titre><p>Un sujet, trois débuts différents. Vous publiez, Velyra compare avec votre niveau habituel, et la vidéo suivante part de ce qui a marché.</p></div>
    <div ref={ref} className={`courses ${vu ? 'vu' : ''}`}>{VERSIONS.map(([t, f], i) => <div key={t} className={f > 5 ? 'gagne' : ''} style={{ ['--l' as any]: `${(f / 6.2) * 100}%`, ['--i' as any]: i }}><p><b>{'ABC'[i]}</b>{t}</p><i><span>{f.toLocaleString('fr-FR')} fois</span></i></div>)}<p className="note">Exemple fictif. Le chiffre compare les vues à celles d'une vidéo habituelle du même compte.</p></div>
    {e && <div className="promesses"><div><h3>Ce que vous obtenez</h3><ul>{e.fourni.map((x: string) => <li key={x}>{x}</li>)}</ul></div><div><h3>Ce qui n'est pas garanti</h3><ul>{e.nonGaranti.map((x: string) => <li key={x}>{x}</li>)}</ul></div></div>}
  </div></section>);
}

/* ------------------------------------------------------------------ Mémoire */
interface Exemple { nom: string; demande: string; souvenirs: [string, string]; avec: [string, string]; sans: [string, string] }
const EXEMPLES: Exemple[] = [
  { nom: 'Boutique', demande: 'Annonce ma nouvelle collection.', souvenirs: ['Je vends des chaussures faites main', 'Mes clientes ont 25 à 40 ans, je les tutoie'], avec: ['Les nouvelles chaussures faites main sont arrivées à la boutique.', 'Passe les essayer cette semaine, tu auras le premier choix.'], sans: ['Notre nouvelle collection est disponible.', 'Nous vous attendons en magasin.'] },
  { nom: 'Salon', demande: 'Rappelle les rendez-vous de demain.', souvenirs: ['Mon salon ouvre à 9 h', 'Un retard de 15 minutes annule le créneau'], avec: ['Votre rendez-vous est confirmé pour demain, dès 9 h.', 'Au-delà de 15 minutes de retard, nous devrons libérer le créneau.'], sans: ['Votre rendez-vous est confirmé pour demain.', 'Merci d’arriver à l’heure.'] },
  { nom: 'Études', demande: 'Explique-moi l’inflation.', souvenirs: ['Je suis en première année d’économie', 'Je retiens mieux avec des exemples chiffrés'], avec: ['L’inflation est la hausse générale des prix, mesurée par un indice comme l’IPC.', 'Un panier à 100 qui passe à 104 en un an : 4 % d’inflation.'], sans: ['L’inflation, c’est quand les prix augmentent.', 'La même somme permet alors d’acheter moins.'] },
  { nom: 'Livraison', demande: 'Préviens le client que j’arrive.', souvenirs: ['Je livre à moto', 'J’appelle toujours avant d’arriver'], avec: ['Bonjour, je suis en route à moto avec votre colis.', 'Je vous appelle juste avant d’arriver.'], sans: ['Bonjour, votre colis est en route.', 'Merci de rester disponible.'] },
];
function Memoire() {
  const [k, setK] = useState(0); const [on, setOn] = useState([true, true]); const [ref, vu] = useVu<HTMLDivElement>('-28%'); const e = EXEMPLES[k];
  const scene = useRef<HTMLDivElement>(null); const avant = useRef('');
  // Le souvenir quitte sa case et vient se poser sur la phrase qu'il change.
  useLayoutEffect(() => {
    if (!vu || calme()) return; const s = scene.current!; const base = s.getBoundingClientRect(); const cle = [0, 1].map((i) => `${k}${on[i]}`); const vieux = avant.current.split('|'); avant.current = cle.join('|');
    [0, 1].forEach((i) => { if (!on[i] || vieux[i] === cle[i]) return; const a = s.querySelector(`.etiquette.e${i}`)!.getBoundingClientRect(), b = s.querySelector(`.phrase.e${i}`)!.getBoundingClientRect();
      const v = document.createElement('div'); v.className = `vol e${i}`; v.setAttribute('aria-hidden', 'true'); s.append(v); const boite = (r: DOMRect) => ({ left: `${r.left - base.left}px`, top: `${r.top - base.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      const an = v.animate([{ ...boite(a), opacity: 0.95 }, { ...boite(b), opacity: 0.95, offset: 0.72 }, { ...boite(b), opacity: 0 }], { duration: 950, delay: (vieux[0] ? 0 : 500) + i * 260, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'backwards' }); an.onfinish = an.oncancel = () => v.remove(); });
  }, [vu, k, on]);
  return (<section className="memoire" ref={ref}><div className="large">
    <Titre>Dites-le une fois. Il s'en sert à chaque réponse.</Titre>
    <div className="onglets" role="group" aria-label="Exemple">{EXEMPLES.map((x, i) => <button type="button" key={x.nom} aria-pressed={i === k} onClick={() => { setK(i); setOn([true, true]); }}>{x.nom}</button>)}</div>
    <div className={`atelier${vu ? ' vu' : ''}`} ref={scene}>
      <fieldset><legend>Ce que Velyra a retenu</legend>
        {e.souvenirs.map((s, i) => <label key={s} className={`etiquette e${i}`}><input type="checkbox" checked={on[i]} onChange={() => setOn(on.map((v, j) => (j === i ? !v : v)))} /><span>{s}</span><i className="bascule" aria-hidden="true" /></label>)}
        <p>Coupez un souvenir : la réponse change.</p>
      </fieldset>
      <div className="echange"><p className="dit" key={k}>{e.demande}</p>
        <p className="repond" aria-live="polite">{[0, 1].map((i) => <span key={`${k}${i}${on[i]}`} className={`phrase e${i}${on[i] ? ' su' : ''}`}>{(on[i] ? e.avec : e.sans)[i].split(' ').map((m, j) => <i key={j} style={{ animationDelay: `${(vu ? 380 : 900) + i * 260 + j * 38}ms` }}>{m} </i>)}</span>)}</p></div>
    </div>
    <p className="note">Exemples rédigés pour illustrer la mémoire. Vous choisissez vous-même chaque souvenir que Velyra garde.</p>
  </div></section>);
}

/* ------------------------------------------------------------------ Chaîne d'étapes, pilotée par le défilement */
const ETAPES: [string, string, string[]][] = [
  ['Résume ce compte rendu.', 'Résumé', ['Lancement confirmé pour le 12 mars.', 'Le budget reste inchangé.', 'La page de vente est à relire.', 'Deux tests clients sont prévus.', 'Prochain point jeudi à 10 h.']],
  ['Traduis le résumé en anglais.', 'Summary', ['Launch confirmed for March 12.', 'The budget stays the same.', 'The sales page needs a review.', 'Two customer tests are planned.', 'Next check-in Thursday at 10.']],
  ['Écris un message pour l’équipe.', 'Message', ['Bonjour à tous,', 'le lancement est confirmé pour le 12 mars.', 'Il reste la page de vente à relire et deux tests clients à mener.', 'On fait le point jeudi à 10 h.']],
  ['Prépare trois questions pour jeudi.', 'Questions', ['Qui relit la page de vente, et pour quand\u00a0?', 'Que doit-on apprendre des deux tests\u00a0?', 'Qu’est-ce qui pourrait repousser le 12 mars\u00a0?']],
];
function Chaine() {
  const ref = useRef<HTMLElement>(null); const barre = useRef<HTMLElement>(null); const [k, setK] = useState(0);
  useEffect(() => { let img = 0; const lire = () => { img = 0; const b = ref.current!.getBoundingClientRect(); const p = Math.max(0, Math.min(0.9999, -b.top / (b.height - innerHeight))); setK(Math.floor(p * ETAPES.length)); barre.current!.style.transform = `scaleY(${p})`; }; const f = () => { img ||= requestAnimationFrame(lire); };
    lire(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { cancelAnimationFrame(img); removeEventListener('scroll', f); removeEventListener('resize', f); }; }, []);
  const aller = (i: number) => { const el = ref.current!; scrollTo({ top: el.offsetTop + ((i + 0.5) / ETAPES.length) * (el.offsetHeight - innerHeight), behavior: calme() ? 'auto' : 'smooth' }); };
  return (<section className="chaine" ref={ref}><div className="fixe"><div className="large">
    <div><Titre>Une étape prépare la suivante.</Titre>
      <ol><i className="fil" ref={barre} aria-hidden="true" />{ETAPES.map(([c], i) => <li key={c} className={i === k ? 'ici' : i < k ? 'fait' : ''}><button type="button" aria-current={i === k ? 'step' : undefined} onClick={() => aller(i)}>{c}</button></li>)}</ol>
      <p>Un enchaînement compte jusqu'à 8 étapes. Chacune compte comme une tâche.</p></div>
    <div className="pile" aria-live="off">{ETAPES.map(([c, t, l], i) => <article key={c} className={i === k ? 'ici' : i < k ? 'fait' : ''} aria-hidden={i !== k} style={{ ['--r' as any]: k - i }}><h3>{t}</h3>{l.map((x, j) => <p key={x} style={{ transitionDelay: i === k ? `${180 + j * 70}ms` : '0ms' }}>{x}</p>)}</article>)}</div>
  </div></div></section>);
}

/* ------------------------------------------------------------------ Outils */
const OUTILS: [string, string, string][] = [
  ['reseaux', 'Vos comptes', 'Reliez TikTok, Instagram, Facebook ou YouTube, ou recopiez vos chiffres. Vous voyez ce qui marche, ce qui bloque et par quoi commencer.'],
  ['tiktok', 'Vos contenus', 'Plans de la semaine, scripts courts, légendes et messages de vente. Avec l’offre Social, ils partent de vos propres résultats.'],
  ['documents', 'Documents', 'Importez un PDF, un fichier Word ou du texte, puis retrouvez le passage qu’il vous faut. Jusqu’à 50 documents.'],
  ['agents', 'Agents', 'Créez un assistant par tâche : un pour les devis, un pour les réponses aux clients.'],
  ['marketplace', 'Marketplace', 'Installez un agent créé par un autre membre, ou proposez le vôtre. Chaque annonce est relue avant d’être publiée.'],
  ['api', 'API', 'Branchez Velyra sur votre propre site ou logiciel avec une clé personnelle.'],
];
function Outil({ o: [g, t, d] }: { o: [string, string, string] }) { const [ref, vu] = useVu<HTMLLIElement>('-12%'); return <li ref={ref} className={vu ? 'vu' : ''}><Glyphe nom={g} /><h3>{t}</h3><p>{d}</p></li>; }

/* ------------------------------------------------------------------ Double accord */
function DoubleAccord() {
  const [a, setA] = useState([false, false]); const [fait, setFait] = useState(false); const pret = a[0] && a[1];
  const bascule = (i: number) => { setFait(false); setA(a.map((v, j) => (j === i ? !v : v))); };
  return (<div className="accord">
    <p className="brouillon">Les nouvelles chaussures faites main sont arrivées à la boutique. Passe les essayer cette semaine, tu auras le premier choix.</p>
    <label><input type="checkbox" checked={a[0]} onChange={() => bascule(0)} /><span>J'autorise la publication de ce contenu</span><i className="bascule" aria-hidden="true" /></label>
    <label><input type="checkbox" checked={a[1]} onChange={() => bascule(1)} /><span>J'ai vérifié qu'il est exactement celui que je veux publier</span><i className="bascule" aria-hidden="true" /></label>
    <button type="button" className={`bouton jauge n${Number(a[0]) + Number(a[1])}`} disabled={!pret} onClick={() => setFait(true)}><span>{fait ? 'Démonstration terminée' : 'Publier'}</span></button>
    <p className="note" role="status">{fait ? 'Ceci est une démonstration : rien n’a été publié.' : pret ? 'Le bouton est maintenant actif.' : 'Le bouton reste bloqué tant que les deux accords ne sont pas donnés.'}</p>
  </div>);
}

/* ------------------------------------------------------------------ Prix */
const QUESTIONS: [string, string][] = [
  ['Que me dit l’analyse avant de payer\u00a0?', 'Si votre compte remplit les conditions officielles de monétisation, ce qui lui manque, et si vos résultats montrent une piste pour toucher plus de monde. Trois comptes sont inclus gratuitement.'],
  ['Pouvez-vous garantir une vidéo virale\u00a0?', 'Non, personne ne le peut : chaque réseau décide seul. Velyra augmente vos chances avec trois versions par vidéo, un contrôle et une mesure. Il ne vend ni abonnés ni faux j’aime.'],
  ['Dois-je vous donner mon mot de passe\u00a0?', 'Jamais. La connexion se fait sur le site officiel du réseau. Vous pouvez aussi recopier vos chiffres sans rien relier.'],
  ['Les tâches gratuites demandent-elles une carte bancaire\u00a0?', 'Non. Elles demandent une adresse email et un numéro de téléphone confirmés, avec un seul compte par numéro.'],
  ['Dans quelle monnaie vais-je payer\u00a0?', 'Le prix s’affiche dans la monnaie du pays que vous choisissez. Si aucun prestataire de paiement ne l’accepte, le montant débité en dollars est indiqué à côté, avant de payer.'],
  ['L’abonnement se renouvelle-t-il tout seul\u00a0?', 'Une offre dure 30 jours à partir du paiement. Vous décidez ensuite de la reprendre ou non.'],
  ['L’assistant peut-il se tromper\u00a0?', 'Oui. Comme toute intelligence artificielle, il peut donner une réponse fausse. Relisez toujours avant d’envoyer, de publier ou de décider.'],
];
const nombre = (n: number) => new Intl.NumberFormat('fr-FR').format(n);
const monnaie = (c: string) => { try { return new Intl.DisplayNames('fr', { type: 'currency' }).of(c) ?? c; } catch { return c; } };
/** Pays probable du visiteur, déduit des réglages du navigateur (rien n'est envoyé). */
function paysProbable(liste: any[]): string {
  const connu = (c?: string) => (c && liste.some((x) => x.code === c) ? c : '');
  const ville: Record<string, string> = { Abidjan: 'CI', Dakar: 'SN', Bamako: 'ML', Ouagadougou: 'BF', Niamey: 'NE', Lome: 'TG', 'Porto-Novo': 'BJ', Conakry: 'GN', Accra: 'GH', Lagos: 'NG', Douala: 'CM', Libreville: 'GA', Brazzaville: 'CG', Kinshasa: 'CD', Lubumbashi: 'CD', Ndjamena: 'TD', Bangui: 'CF', Luanda: 'AO', Nairobi: 'KE', Dar_es_Salaam: 'TZ', Kampala: 'UG', Kigali: 'RW', Bujumbura: 'BI', Addis_Ababa: 'ET', Antananarivo: 'MG', Lusaka: 'ZM', Harare: 'ZW', Maputo: 'MZ', Casablanca: 'MA', Algiers: 'DZ', Tunis: 'TN', Cairo: 'EG', Tripoli: 'LY', Johannesburg: 'ZA', Paris: 'FR', Brussels: 'BE', Zurich: 'CH', London: 'GB', Berlin: 'DE', Madrid: 'ES', Rome: 'IT', New_York: 'US', Chicago: 'US', Los_Angeles: 'US', Toronto: 'CA', Port_au_Prince: 'HT', Sao_Paulo: 'BR', Kolkata: 'IN', Dubai: 'AE' };
  return connu(ville[Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop() ?? '']) || navigator.languages.map((l) => connu(l.split('-')[1]?.toUpperCase())).find(Boolean) || 'OTHER';
}
/** Compteur mécanique : chaque chiffre roule jusqu'à sa valeur. */
function Compteur({ n, devise }: { n: number; devise: string }) {
  const s = nombre(n); return <strong className="compteur" aria-label={`${s} ${devise}`}><span aria-hidden="true">{[...s].map((c, i) => { const r = s.length - i; return /\d/.test(c) ? <span className="roue" key={r}><i style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${r * 35}ms` }}>{[...'0123456789'].map((x) => <b key={x}>{x}</b>)}</i></span> : <span key={`e${r}`} className="espace" />; })}<em>{devise}</em></span></strong>;
}
function Offres({ cfg }: { cfg: any }) {
  const liste: any[] = cfg?.countries ?? []; const [choix, setChoix] = useState(''); const pays = choix || (liste.length ? paysProbable(liste) : '');
  const r = useAsync(() => (pays ? api(`/api/plans?country=${pays}`) : Promise.resolve(null)), [pays]); const d: any = r.data; const [offre, setOffre] = useState('');
  const plans: any[] = d?.plans ?? []; const jetons = (p: any) => Number((p.features ?? []).find((f: string) => f.startsWith('tokens:'))?.slice(7)) || 0;
  const rang = (p: any) => ((p.features ?? []).includes('social') ? 0 : (p.features ?? []).includes('platform') ? 1e12 : 2e12) + (p.price?.amount ?? 0); // l'offre pour les réseaux d'abord, les options ensuite
  const abos = plans.filter((p) => !jetons(p)).sort((a, b) => rang(a) - rang(b)); const packs = plans.filter((p) => jetons(p) && p.price).sort((a, b) => jetons(a) - jetons(b));
  const p = abos.find((x) => x.code === offre) ?? abos[0];
  const parDevise = new Map<string, string[]>(); for (const m of d?.methods ?? []) if (m.available) parDevise.set(m.currency, [...(parDevise.get(m.currency) ?? []), m.id === 'card' ? 'carte bancaire' : m.label]);
  const enListe = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ou ${l.at(-1)}` : l[0]);
  return (<section className="offres" id="offres"><div className="large">
    <div className="tetiere"><Titre>Votre pays, votre monnaie.</Titre>
      <label className="pays"><span>Votre pays</span><select value={pays} onChange={(e) => setChoix(e.target.value)}>{liste.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label></div>
    {r.error && !d ? <p>Les prix ne se chargent pas pour le moment. Rechargez la page pour réessayer.</p> : null}
    {p && <><div className="onglets" role="group" aria-label="Offre">{abos.map((x) => <button type="button" key={x.code} aria-pressed={x === p} onClick={() => setOffre(x.code)}>{x.name}</button>)}</div>
      <div className="affiche">{p.price ? <Compteur n={p.price.amount} devise={p.price.currency} /> : <strong className="compteur">Pas encore en vente ici</strong>}
        <div className="detail"><p className="nommonnaie">{monnaie(d.currency)}, pour 30 jours</p><p>{p.description}</p>
          {[...parDevise].map(([c, l]) => <p key={c} className="debit">Paiement par {enListe(l)}{c !== d.currency && p.charges?.[c] ? <>, <b>débité {nombre(p.charges[c])}{'\u00a0'}{c}</b></> : ''}.</p>)}
          {p.price?.converted && <p className="note">Prix converti au taux de change, puis arrondi.</p>}</div></div>
      {packs.length > 0 && <div className="jetons"><p>Ou des jetons sans date d'expiration, un par tâche</p><ul>{packs.map((x) => <li key={x.code}><b>{nombre(jetons(x))}</b><span>{nombre(x.price.amount)} {x.price.currency}</span></li>)}</ul></div>}</>}
  </div></section>);
}

export function Landing({ cfg }: { cfg: any }) {

  return (<div className="site">
    <section className="ouverture"><div className="large">
      <div className="mots"><Titre as="h1">Faites grandir vos réseaux, jusqu’à la monétisation.</Titre>
        <p>Velyra analyse votre compte TikTok, Instagram, Facebook ou YouTube. Avant tout paiement, il vous dit si la monétisation est possible, ce qui manque, et ce qui peut faire décoller vos vidéos.</p>
        <div className="actions"><a className="bouton clair" href="#/inscription">Analyser mon compte</a><button type="button" className="lien" onClick={() => defiler('offres')}>Voir les prix</button></div></div>
      <Points formes={['V', 'message', 'document', 'chaine', 'globe', 'coche']} label="Mettre l'animation en pause" />
    </div></section>
    <div className="avis"><TransparencyBanner /></div>
    <Programmes cfg={cfg} />
    <Decollage />
    <Memoire />
    <Chaine />
    <section className="outils"><div className="large"><Titre>Tout le reste est au même endroit.</Titre><ul>{OUTILS.map((o) => <Outil key={o[0]} o={o} />)}</ul></div></section>
    <section className="garde"><div className="large">
      <div><Titre>Rien ne se publie sans vous.</Titre><p>Velyra prépare des brouillons. Pour qu'un contenu parte sur vos réseaux, vous donnez deux accords, pour ce texte précis. Changez un mot, et l'accord est à refaire.</p></div>
      <DoubleAccord />
    </div></section>
    <Offres cfg={cfg} />
    <section className="questions"><div className="large"><Titre>Avant de commencer</Titre><div>{QUESTIONS.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}</div></div></section>
    <section className="cloture"><Points formes={['globe']} /><div className="large"><Titre>Commencez par savoir où vous en êtes.</Titre><a className="bouton clair" href="#/inscription">Analyser mon compte</a></div></section>
  </div>);
}
