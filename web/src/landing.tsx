import { useState } from 'react';
import { api } from './api';
import { useAsync } from './ui';
import { METIERS, Objet, Pagne, metierDe, type Metier } from './pagne';
import { TransparencyBanner } from './compliance';

/** Le métier choisi à l'accueil suit le visiteur jusqu'aux écrans de connexion et d'inscription (en mémoire seulement, jamais envoyé). */
let choix = '';
export const metierChoisi = () => choix;

const defiler = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });

export function Lisiere({ texte }: { texte: string }) {
  return <div className="lisiere" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i}><b>Velyra AI</b>{texte}</span>)}</div>;
}

export function EnTetePublic() {
  return (<header className="tete"><div className="large">
    <a className="marque" href="#/"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 12h15l11 27 11-27h15L38 54H26z" fill="currentColor" /></svg>Velyra AI</a>
    <span className="grow0" /><a className="lien" href="#/connexion">Connexion</a><a className="bouton petit" href="#/inscription">S'inscrire</a>
  </div></header>);
}

export function PiedPublic() {
  return (<footer className="pied"><div className="large">
    <p className="geant" aria-hidden="true">Velyra</p>
    <nav aria-label="Pied de page"><a href="#/inscription">Créer un compte</a><a href="#/connexion">Connexion</a><a href="#/confidentialite">Confidentialité</a><a href="#/conditions">Conditions d'utilisation</a><a href="#/conformite">Centre de conformité</a></nav>
  </div></footer>);
}

function Souvenirs({ m }: { m: Metier }) {
  const [on, setOn] = useState([true, true]);
  return (<div className="atelier">
    <fieldset><legend>Ce que Velyra a retenu</legend>
      {m.souvenirs.map((s, i) => <label key={s} className={`etiquette e${i}`}><input type="checkbox" checked={on[i]} onChange={() => setOn(on.map((v, j) => (j === i ? !v : v)))} /><span>{s}</span></label>)}
      <p>Décochez un souvenir : la réponse change.</p>
    </fieldset>
    <div className="echange">
      <p className="dit">{m.demande}</p>
      <p className="repond" aria-live="polite">{[0, 1].map((i) => <span key={i + String(on[i])} className={on[i] ? `su e${i}` : ''}>{on[i] ? m.avec[i] : m.sans[i]} </span>)}</p>
    </div>
  </div>);
}

const ETAPES = ['Résume ce compte rendu en cinq points', 'Traduis le résumé en anglais', 'Écris un message WhatsApp pour l’équipe', 'Prépare trois questions pour la prochaine réunion'];

function DoubleAccord() {
  const [a, setA] = useState([false, false]); const [fait, setFait] = useState(false); const pret = a[0] && a[1];
  const bascule = (i: number) => { setFait(false); setA(a.map((v, j) => (j === i ? !v : v))); };
  return (<div className="accord">
    <p className="brouillon">Les nouveaux pagnes sont arrivés à la boutique de Cocody. Passe les voir avant tes copines, tu auras le premier choix.</p>
    <label><input type="checkbox" checked={a[0]} onChange={() => bascule(0)} /><span>J'autorise la publication de ce contenu</span></label>
    <label><input type="checkbox" checked={a[1]} onChange={() => bascule(1)} /><span>J'ai vérifié qu'il est exactement celui que je veux publier</span></label>
    <button type="button" className="bouton" disabled={!pret} onClick={() => setFait(true)}>Publier</button>
    <p className="note" role="status">{fait ? 'Ceci est une démonstration : rien n’a été publié.' : pret ? 'Le bouton est maintenant actif.' : 'Le bouton reste bloqué tant que les deux cases ne sont pas cochées.'}</p>
  </div>);
}

const OUTILS: [string, string, string][] = [
  ['livre', 'Documents', 'Importez un PDF, un fichier Word ou du texte, puis retrouvez le passage qu’il vous faut. Jusqu’à 50 documents.'],
  ['bobine', 'Agents', 'Créez un assistant par tâche : un pour les devis, un pour les réponses aux clients.'],
  ['telephone', 'TikTok', 'Saisissez vos chiffres ou importez un fichier CSV pour comprendre ce qui a marché. Sans promesse de viralité.'],
  ['taxi', 'Réseaux', 'Avec l’offre Social, reliez TikTok, YouTube, Facebook, Instagram et WhatsApp pour préparer vos contenus.'],
  ['parasol', 'Marketplace', 'Installez un agent créé par un autre membre, ou proposez le vôtre. Chaque annonce est relue avant d’être publiée.'],
  ['cabosse', 'API', 'Branchez Velyra sur votre propre site ou logiciel avec une clé personnelle.'],
];

const QUESTIONS: [string, string][] = [
  ['Les tâches gratuites demandent-elles une carte bancaire ?', 'Non. Elles demandent une adresse email et un numéro de téléphone confirmés, avec un seul compte par numéro.'],
  ['L’abonnement se renouvelle-t-il tout seul ?', 'Une offre dure 30 jours à partir du paiement. Vous décidez ensuite de la reprendre ou non.'],
  ['Puis-je effacer ce que Velyra a retenu ?', 'Oui, un par un et à tout moment, depuis la page Mémoire. Vous pouvez en garder 100 au maximum.'],
  ['L’assistant peut-il se tromper ?', 'Oui. Comme toute intelligence artificielle, il peut donner une réponse fausse. Relisez toujours avant d’envoyer, de publier ou de décider.'],
];

const argent = (p?: { amount: number; currency: string } | null) => (p ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: p.currency, currencyDisplay: p.currency === 'USD' || p.currency === 'EUR' ? 'symbol' : 'code', maximumFractionDigits: 0 }).format(p.amount) : null);

function Offres({ cfg }: { cfg: any }) {
  const [pays, setPays] = useState('CI');
  const r = useAsync(() => api(`/api/plans?country=${pays}`), [pays]); const d: any = r.data;
  const plans: any[] = d?.plans ?? []; const jetons = (p: any) => Number((p.features ?? []).find((f: string) => f.startsWith('tokens:'))?.slice(7)) || 0;
  const rang = (p: any) => ((p.features ?? []).includes('platform') ? 0 : 1e9) + (p.price?.amount ?? 0); // l'accès à la plateforme d'abord, les options ensuite
  const abos = plans.filter((p) => !jetons(p)).sort((a, b) => rang(a) - rang(b)); const packs = plans.filter((p) => jetons(p) && p.price).sort((a, b) => jetons(a) - jetons(b));
  const moyens = (d?.methods ?? []).filter((x: any) => x.available).map((x: any) => (x.id === 'card' ? 'carte bancaire' : x.label));
  return (<section className="offres" id="offres"><div className="large">
    <div className="titre"><h2>Payez 30 jours à la fois.</h2>
      <label className="pays"><span>Votre pays</span><select value={pays} onChange={(e) => setPays(e.target.value)}>{(cfg?.countries ?? [{ code: 'CI', name: "Côte d'Ivoire" }]).map((c: any) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label></div>
    {r.error && !d ? <p>Les prix ne se chargent pas pour le moment. Rechargez la page pour réessayer.</p> : null}
    <ul className="prix" aria-busy={!d}>{abos.map((p) => <li key={p.code}><h3>{p.name}</h3><p>{p.description}</p><strong>{argent(p.price) ?? 'Pas encore en vente dans ce pays'}</strong></li>)}</ul>
    {packs.length > 0 && <div className="jetons"><p>Ou des jetons sans date d'expiration, un par tâche :</p><ul>{packs.map((p) => <li key={p.code}><b>{jetons(p).toLocaleString('fr-FR')} jetons</b> {argent(p.price)}</li>)}</ul></div>}
    {moyens.length > 0 && <p className="moyens">Paiement par {moyens.length > 1 ? `${moyens.slice(0, -1).join(', ')} ou ${moyens.at(-1)}` : moyens[0]}.</p>}
  </div></section>);
}

export function Landing({ cfg }: { cfg: any }) {
  const [texte, setTexte] = useState(choix || METIERS[0].nom); const [saisie, setSaisie] = useState('');
  const m = metierDe(texte); const n = cfg?.trialTasks ?? 5;
  const choisir = (t: string) => { choix = t; setTexte(t); };
  return (<div className="site">
    <section className="ouverture">
      <Pagne m={m} texte={texte} />
      <div className="large"><div className="panneau">
        <h1>L'assistant qui retient votre métier.</h1>
        <p>Dites une fois ce que vous faites. Velyra s'en souvient pour écrire à vos clients, chercher dans vos documents et enchaîner vos tâches.</p>
        <div className="actions"><a className="bouton" href="#/inscription">Essayer {n} tâches gratuites</a><button type="button" className="lien" onClick={() => defiler('offres')}>Voir les prix</button></div>
        <div className="choix"><p id="q-metier">Votre métier, votre pagne</p>
          <div role="group" aria-labelledby="q-metier">{METIERS.map((x) => <button type="button" key={x.id} aria-pressed={texte === x.nom} onClick={() => { setSaisie(''); choisir(x.nom); }}>{x.nom}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); if (saisie.trim()) choisir(saisie.trim()); }}><input id="metier-libre" type="text" aria-label="Un autre métier" placeholder="Un autre métier" maxLength={28} value={saisie} onChange={(e) => setSaisie(e.target.value)} /><button className="bouton contour" type="submit">Imprimer</button></form></div>
      </div></div>
      <Lisiere texte={texte} />
    </section>
    <div className="avis"><TransparencyBanner /></div>

    <section className="memoire"><div className="large">
      <h2>Avec ce qu'il sait de vous, la réponse change.</h2>
      <Souvenirs key={m.id} m={m} />
      <p className="note">Exemple rédigé pour illustrer la mémoire. Vous choisissez vous-même chaque souvenir que Velyra garde.</p>
    </div></section>

    <section className="chaine">
      <div className="large"><h2>Une consigne après l'autre, sans rester devant.</h2><p>Un workflow enchaîne jusqu'à 8 étapes. Chaque résultat nourrit la suivante, et chaque étape compte comme une tâche.</p></div>
      <ol>{ETAPES.map((e, i) => <li key={e}><div className="large"><b aria-hidden="true">{i + 1}</b><span>{e}</span></div></li>)}</ol>
    </section>

    <section className="outils"><div className="large">
      <h2>Et le reste de l'atelier.</h2>
      <ul>{OUTILS.map(([o, t, d]) => { const x = METIERS.find((k) => k.objet === o)!; return <li key={t}><svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="58" fill={x.fond} /><Objet m={{ ...x, a: x.a === x.fond ? x.medaillon : x.a, b: x.b === x.fond ? '#fff' : x.b }} taille={84} /></svg><h3>{t}</h3><p>{d}</p></li>; })}</ul>
    </div></section>

    <section className="garde"><div className="large">
      <div><h2>Rien ne se publie sans vous.</h2><p>Velyra prépare des brouillons. Pour qu'un contenu parte sur vos réseaux, vous donnez deux accords, pour ce texte précis. Changez un mot, et l'accord est à refaire.</p><p>Essayez ici.</p></div>
      <DoubleAccord />
    </div></section>

    <Offres cfg={cfg} />

    <section className="questions"><div className="large"><h2>Avant de commencer</h2><div>{QUESTIONS.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}</div></div></section>

    <section className="cloture"><Pagne m={m} texte={texte} h={620} /><div className="large"><div className="panneau"><h2>Commencez par lui dire ce que vous faites.</h2><a className="bouton" href="#/inscription">Essayer {n} tâches gratuites</a></div></div><Lisiere texte={texte} /></section>
  </div>);
}
