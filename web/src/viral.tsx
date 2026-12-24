import { useState } from 'react';
import { api } from './api';
import { Alert, Err, Field, Loading, fmtDate, fmtNum, useAction, useAsync, useConfirm } from './ui';
import type { Me } from './app1';
import { requete } from './comptes';

const NOMS: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube' };
const fois = (x: number) => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const TON: Record<string, string> = { decolle: 'oui', mieux: 'mi', pareil: '', moins: 'non', reference: '' };

/** Ce qui est fourni, ce que personne ne peut garantir. Le même texte partout : application, offres et site. */
export function Engagements({ e }: { e: any }) {
  if (!e) return null;
  return (<div className="engagements"><div><h3>Ce que vous obtenez</h3><ul>{e.fourni.map((x: string) => <li key={x}>{x}</li>)}</ul></div><div className="non"><h3>Ce qui n'est pas garanti</h3><ul>{e.nonGaranti.map((x: string) => <li key={x}>{x}</li>)}</ul></div></div>);
}

function Essai({ x, controles, compte, maj }: { x: any; controles: any[]; compte: any; maj: () => void }) {
  const [v, setV] = useState<number>(x.version ?? 0); const [ok, setOk] = useState<string[]>([]); const [r, setR] = useState({ resultat: '', abonnes: '' }); const [copie, setCopie] = useState(false); const a = useAction(); const { ask, node } = useConfirm();
  const V = x.versions[v]; const mot = x.mesure === 'interactions' ? 'réactions' : 'vues'; const recents = ((compte?.metrics?.recent ?? []) as any[]).filter((p) => p.at && x.publishedAt && p.at.slice(0, 10) >= x.publishedAt.slice(0, 10));
  const valeur = (p: any) => (x.mesure === 'interactions' ? (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0) : p.views);
  const texte = V ? `${V.accroche}\n\nÀ l'écran : ${V.ecran}\n\n${V.script}\n\nLégende : ${V.legende}` : x.texte;
  const supprimer = () => ask({ title: 'Supprimer cet essai ?', message: 'Ses versions et son résultat seront effacés.', confirmLabel: 'Supprimer', danger: true, onConfirm: async () => { await api(`/api/viral/${x.id}`, { method: 'DELETE' }); maj(); } });
  return (<article className="essai">{node}
    <header><div><h3>{x.topic}</h3><p className="tiny">{NOMS[x.platform]}{compte ? `, ${compte.displayName}` : ''}, préparé le {fmtDate(x.createdAt)}</p></div>{x.verdict && <span className={`etat ${TON[x.verdict]}`}>{x.titre}</span>}</header>
    {x.verdict && <div className="resultat"><b>{x.fois != null ? `${fois(x.fois)} fois` : fmtNum(x.resultat)}</b><p>{x.fois != null ? `${fmtNum(x.resultat)} ${mot}, contre ${fmtNum(x.habituel)} d'habitude.` : `${mot}, sans niveau habituel pour comparer.`}{x.abonnes != null ? ` ${x.abonnes >= 0 ? '+' : '−'}${fmtNum(Math.abs(x.abonnes))} abonnés depuis la publication.` : ''}<br /><strong>{x.suite}</strong></p></div>}
    {x.versions.length > 1 && x.status === 'prepare' && <div className="versions" role="radiogroup" aria-label="Choisir une version">{x.versions.map((w: any, i: number) => <button type="button" key={i} role="radio" aria-checked={v === i} onClick={() => setV(i)}><span>{'ABC'[i]}</span>{w.accroche}</button>)}</div>}
    <details open={x.status === 'prepare'} className="plan"><summary>{x.status === 'prepare' ? 'Votre vidéo, étape par étape' : 'Revoir la version publiée'}</summary>
      {V ? <dl><dt>À dire au début</dt><dd>{V.accroche}</dd>{V.ecran && <><dt>À l'écran</dt><dd>{V.ecran}</dd></>}<dt>Le tournage</dt><dd>{V.script}</dd>{V.legende && <><dt>La légende</dt><dd>{V.legende}</dd></>}{V.partage && <><dt>Pourquoi on la partagera</dt><dd>{V.partage}</dd></>}</dl> : <pre>{x.texte}</pre>}
      <button type="button" className="btn sm" onClick={() => navigator.clipboard?.writeText(texte).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1800); }).catch(() => undefined)}>{copie ? 'Copié' : 'Copier'}</button></details>
    {x.status === 'prepare' && <form onSubmit={(e) => { e.preventDefault(); a.run(async () => { await api(`/api/viral/${x.id}/publiee`, { body: { version: v, controles: ok } }); maj(); }); }}>
      <h4>Avant de publier</h4><ul className="controles">{controles.map((c) => <li key={c.id}><label><input type="checkbox" checked={ok.includes(c.id)} onChange={(e) => setOk(e.target.checked ? [...ok, c.id] : ok.filter((k) => k !== c.id))} /><span>{c.texte}</span></label><small>{c.raison} {c.source && <a href={c.source.url} target="_blank" rel="noreferrer">Source officielle</a>}</small></li>)}</ul>
      <Err error={a.error} /><button className="btn primary" disabled={a.busy || ok.length < controles.length}>{ok.length < controles.length ? `Encore ${controles.length - ok.length} à vérifier` : 'La vidéo est en ligne'}</button></form>}
    {x.status === 'publie' && <form onSubmit={(e) => { e.preventDefault(); a.run(async () => { await api(`/api/viral/${x.id}/resultat`, { body: r }); maj(); }); }}>
      <h4>Le résultat</h4><p className="tiny">Attendez deux ou trois jours, puis recopiez vos chiffres.{x.habituel ? ` Votre niveau habituel : ${fmtNum(x.habituel)} ${mot}.` : ''}</p>
      {recents.length > 0 && <Field label="Reprendre une publication lue sur votre compte"><select value="" onChange={(e) => { const p = recents[Number(e.target.value)]; if (p) setR({ resultat: String(valeur(p) ?? ''), abonnes: String(compte?.metrics?.followers ?? '') }); }}><option value="">Choisir…</option>{recents.map((p, i) => <option key={i} value={i}>{p.title || 'Sans titre'} ({fmtNum(valeur(p) ?? 0)} {mot})</option>)}</select></Field>}
      <div className="deux"><Field label={mot === 'vues' ? 'Vues de cette vidéo' : "J'aime, commentaires et partages réunis"}><input required type="number" min={0} inputMode="numeric" value={r.resultat} onChange={(e) => setR({ ...r, resultat: e.target.value })} /></Field><Field label="Abonnés aujourd'hui (facultatif)"><input type="number" min={0} inputMode="numeric" value={r.abonnes} onChange={(e) => setR({ ...r, abonnes: e.target.value })} /></Field></div>
      <Err error={a.error} /><button className="btn primary" disabled={a.busy}>Mesurer</button></form>}
    <button type="button" className="btn sm danger" onClick={supprimer}>Supprimer</button></article>);
}

export function Viral({ me, reload }: { me: Me; reload: () => void }) {
  const q = requete(); const d = useAsync(() => api('/api/viral')); const ac = useAsync(() => api('/api/social/accounts')); const a = useAction(); const social = me.entitlements.socialAccess;
  const comptes = ((ac.data as any)?.accounts ?? []).filter((c: any) => NOMS[c.platform]); const [f, setF] = useState({ choix: q.get('compte') ?? q.get('reseau') ?? '', topic: q.get('sujet') ?? '', audience: '' }); const [demo, setDemo] = useState(false);
  if ((d.loading && !d.data) || (ac.loading && !ac.data)) return <Loading />; const x = d.data as any; if (!x) return <Err error={d.error} />;
  const choix = f.choix || comptes[0]?.id || 'tiktok'; const c = comptes.find((k: any) => k.id === choix); const b = x.bilan; const lit = social && c?.aiUse && c?.metrics;
  return (<div className="stack fadein comptes viral">
    <section className="bandeau"><h1>Donnez à chaque vidéo ses meilleures chances.</h1>
      {b.mesures ? <dl className="bilan"><div><dt>Essais mesurés</dt><dd>{b.mesures}</dd></div><div><dt>Au-dessus d'habitude</dt><dd>{b.decolle + b.mieux}</dd></div><div><dt>Meilleur essai</dt><dd>{b.meilleur != null ? `${fois(b.meilleur)} fois` : '…'}</dd></div></dl>
        : <p>Trois versions, un contrôle avant publication, puis la mesure. Vous gardez ce qui marche et vous recommencez : c'est l'essai répété qui augmente vos chances.</p>}</section>
    <form className="card" onSubmit={(e) => { e.preventDefault(); a.run(async () => { const r = await api('/api/viral', { body: { ...(c ? { accountId: c.id } : { platform: choix }), topic: f.topic, audience: f.audience } }); setDemo(r.provider === 'local'); setF({ ...f, topic: '' }); d.reload(); reload(); }); }}>
      <h2>Préparer une vidéo</h2>
      <div className="deux"><Field label="Pour quel compte"><select value={choix} onChange={(e) => setF({ ...f, choix: e.target.value })}>{comptes.map((k: any) => <option key={k.id} value={k.id}>{k.displayName} ({NOMS[k.platform]})</option>)}{Object.entries(NOMS).map(([k, n]) => <option key={k} value={k}>{comptes.length ? `${n}, sans compte relié` : n}</option>)}</select></Field>
        <Field label="Qui doit la voir (facultatif)"><input maxLength={300} value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} placeholder="Ex. : femmes de 25 à 40 ans" /></Field></div>
      <Field label="Le sujet de la vidéo"><textarea required minLength={3} maxLength={1200} rows={3} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="Ex. : comment je répare une semelle en dix minutes" /></Field>
      <p className="tiny">{lit ? 'Les versions partent de vos chiffres et de vos essais précédents.' : social ? "Reliez un compte et autorisez l'IA à lire ses chiffres pour des versions bâties sur vos résultats." : "Utilise une tâche d'essai ou votre abonnement. Avec l'offre Social, les versions partent de vos chiffres et de vos essais précédents."}</p>
      <Err error={a.error} /><button className="btn primary" disabled={a.busy}>{a.busy ? 'Préparation des trois versions…' : 'Préparer trois versions'}</button></form>
    {demo && <Alert kind="warn">Mode démonstration : aucun modèle d'IA n'est connecté, le texte ci-dessous n'est pas une vraie proposition.</Alert>}
    {x.essais.map((e: any) => <Essai key={e.id + e.status} x={e} controles={x.controles[e.platform] ?? []} compte={comptes.find((k: any) => k.id === e.accountId)} maj={d.reload} />)}
    <Engagements e={x.engagements} />
    <p className="tiny">Velyra travaille avec l'algorithme, sans le tromper : pas de faux abonnés, pas de fausses vues. TikTok <a href="https://www.tiktok.com/community-guidelines/integrity-authenticity" target="_blank" rel="noreferrer">interdit ces services</a>. Repère de Velyra : une vidéo « décolle » à partir de 5 fois votre niveau habituel.</p>
    {!social && <section className="offre-s"><div><h2>Un essai aide. Une série apprend.</h2><p>Avec l'offre Social, chaque nouvelle vidéo tient compte de vos chiffres et de vos essais passés.</p></div><a className="btn primary" href="#/offres">Voir l'offre et son prix</a></section>}
  </div>);
}
