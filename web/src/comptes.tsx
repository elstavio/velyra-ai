import { useState } from 'react';
import { api } from './api';
import { Alert, CountUp, Err, Field, Loading, Table, fmtDate, fmtNum, go, useAction, useAsync, useConfirm } from './ui';
import { Onboarding, type Me } from './app1';
import { IconAgents, IconApi, IconArrow, IconChat, IconDocs, IconInsights, IconMarketplace, IconMemory, IconTrend, IconWorkflow, LogoFacebook, LogoInstagram, LogoTikTok, LogoWhatsApp, LogoYouTube, type IconCmp } from './icons';

export const LOGOS: Record<string, IconCmp> = { tiktok: LogoTikTok, youtube: LogoYouTube, facebook: LogoFacebook, instagram: LogoInstagram, whatsapp: LogoWhatsApp };
const RESEAUX: [string, string][] = [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube']];
const nomDe = (p: string) => RESEAUX.find((r) => r[0] === p)?.[1] ?? 'WhatsApp';
const Logo = ({ p }: { p: string }) => { const L = LOGOS[p]; return <span className="social-logo" aria-hidden="true">{L && <L />}</span>; };
export const requete = () => new URLSearchParams(location.hash.split('?')[1] ?? '');

const ERREURS: Record<string, string> = { etat_invalide: 'La connexion a expiré ou a déjà été utilisée. Recommencez.', refuse: "Vous avez refusé l'autorisation : rien n'a été relié.", limite: "Vous avez atteint le nombre de comptes de votre formule. Déconnectez-en un, ou passez à l'offre Social.", compte: 'Compte indisponible.', plateforme: 'Réseau inconnu.', echec: 'La plateforme a refusé la connexion.' };
function Retour() {
  const q = requete();
  if (q.get('connected')) return <Alert kind="ok">C'est relié. Voici votre première analyse.{q.get('reste') ? ` ${q.get('reste')} autre(s) compte(s) n'ont pas été ajoutés : votre formule est au complet.` : ''}</Alert>;
  if (q.get('error')) return <Alert kind="err">{ERREURS[q.get('error')!] ?? 'Erreur de connexion.'}{q.get('detail') ? ` (${q.get('detail')})` : ''}</Alert>;
  return null;
}
const TON: Record<string, string> = { possible: 'oui', prouve: 'oui', proche: 'mi', verifier: 'mi', travail: 'non', pas_encore: 'non', pays: 'non', insuffisant: 'neutre', sans_objet: 'neutre' };
const tonPortee = (v: string) => (v === 'possible' ? 'mi' : TON[v]);

/* ------------------------------------------------------------------ Accueil : l'objectif, puis les comptes */
export function Accueil({ me, cfg, reload }: { me: Me; cfg: any; reload: () => void }) {
  const r = useAsync(() => api('/api/social/accounts')); const comptes = ((r.data as any)?.accounts ?? []) as any[]; const analyses = comptes.filter((c) => c.diagnostic && c.platform !== 'whatsapp');
  const suite = analyses.flatMap((c) => c.diagnostic.actions.slice(0, 2).map((x: any) => ({ ...x, c }))).slice(0, 3);
  return (<div className="stack fadein comptes">
    <Retour />
    {me.todo.length > 0 && <Onboarding me={me} cfg={cfg} reload={reload} />}
    <section className="bandeau">
      <h1>{analyses.length ? 'Où en sont vos comptes' : 'Faites grandir vos comptes, jusqu’à la monétisation.'}</h1>
      {!analyses.length && <p>Velyra a été créé pour ça : plus d'abonnés, de j'aime, de partages et de commentaires, puis des revenus quand votre réseau le permet. Choisissez un compte. L'analyse est gratuite et passe avant tout paiement.</p>}
      <div className="choix" role="group" aria-label="Analyser un compte">{RESEAUX.map(([p, n]) => <a key={p} href={`#/app/relier/${p}`}><Logo p={p} /><span>{analyses.length ? `Ajouter ${n}` : `Analyser ${n}`}</span></a>)}</div>
    </section>
    {r.loading && !r.data ? <Loading /> : <Err error={r.error} />}
    {analyses.map((c) => <a key={c.id} className="ligne" href={`#/app/reseaux/${c.id}`}>
      <div className="qui"><Logo p={c.platform} /><div><b>{c.displayName}</b><span className="tiny">{c.metrics?.followers != null ? `${fmtNum(c.metrics.followers)} abonnés` : c.label}{c.status === 'reconnect' ? ' · à reconnecter' : ''}</span></div></div>
      <div className={`avis-v ${TON[c.diagnostic.monetisation.verdict]}`}><span>Monétisation</span><b>{c.diagnostic.monetisation.titre}</b></div>
      <div className={`avis-v ${tonPortee(c.diagnostic.portee.verdict)}`}><span>Portée</span><b>{c.diagnostic.portee.titre}</b></div>
      <span className="fleche"><IconArrow /></span></a>)}
    {comptes.filter((c) => !analyses.includes(c)).map((c) => <a key={c.id} className="ligne" href={`#/app/reseaux/${c.id}`}><div className="qui"><Logo p={c.platform} /><div><b>{c.displayName}</b><span className="tiny">{c.lastError ?? c.label}</span></div></div><span className="fleche"><IconArrow /></span></a>)}
    {suite.length > 0 && <section><h2>À faire maintenant</h2><Actions l={suite} /></section>}
    {!r.loading && analyses.length === 0 && <section className="avant">
      <h2>Ce que vous saurez avant de payer</h2>
      <dl><dt>Si votre compte peut être monétisé</dt><dd>Programme par programme, d'après les règles officielles et votre pays, avec ce qu'il vous manque en chiffres.</dd>
        <dt>Si vos vidéos peuvent dépasser vos abonnés</dt><dd>D'après vos propres résultats : votre meilleure publication, vos partages, votre rythme.</dd>
        <dt>Par quoi commencer</dt><dd>Trois ou quatre actions classées, tirées de ce qui a déjà marché chez vous.</dd></dl>
      <p className="tiny">Personne ne peut garantir une vidéo virale ni un revenu. Velyra ne vend pas d'abonnés et ne crée pas de faux j'aime : ces pratiques peuvent faire fermer un compte.</p>
    </section>}
  </div>);
}

/** Les actions qui passent par une vidéo ouvrent le programme viral, avec le sujet qui a déjà marché quand il y en a un. */
const suite = (x: any) => (/^(Refaites|Testez|Publiez|Terminez|Posez|Tenez)/.test(x.titre) ? `#/app/viral?${new URLSearchParams({ compte: x.c?.id ?? x.id ?? '', sujet: /^Refaites «\s*(.+?)\s*»/.exec(x.titre)?.[1] ?? '' })}` : null);
function Actions({ l }: { l: any[] }) {
  return <ol className="actions-l">{l.map((x, i) => <li key={i}><div><b>{x.titre}</b><p>{x.pourquoi}{x.c ? <span className="tiny"> {x.c.displayName}, {nomDe(x.c.platform)}</span> : null}</p></div>
    {suite(x) && <a className="btn sm" href={suite(x)!}>Préparer la vidéo</a>}</li>)}</ol>;
}

/* ------------------------------------------------------------------ Relier un compte : l'accord d'abord */
const VIDE = () => ({ title: '', views: '', likes: '', comments: '', shares: '', at: '' });
function Accord({ t, v, set }: { t: any; v: { ok: boolean; ia: boolean }; set: (v: { ok: boolean; ia: boolean }) => void }) {
  return (<div className="accord-l">
    {([['Ce que Velyra lit', t.lu], ['Jamais', t.jamais], ['Ce que Velyra garde', t.garde]] as [string, string[]][]).map(([h, l]) => <div key={h}><h3>{h}</h3><ul>{l.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
    <div className="reglages"><label><input type="checkbox" checked={v.ok} onChange={(e) => set({ ...v, ok: e.target.checked })} /><span>J'accepte ces conditions et la <a href="#/confidentialite">politique de confidentialité</a>.</span></label>
      <label><input type="checkbox" checked={v.ia} onChange={(e) => set({ ...v, ia: e.target.checked })} /><span>J'autorise aussi l'assistant IA à utiliser ces chiffres pour écrire mes contenus. <small>Facultatif, modifiable à tout moment.</small></span></label></div></div>);
}
export function Relier({ p, me }: { p: string; me: Me }) {
  const pl = useAsync(() => api('/api/social/platforms')); const ac = useAsync(() => api('/api/social/accounts')); const a = useAction(); const id = requete().get('compte');
  const [v, setV] = useState({ ok: false, ia: false }); const [main, setMain] = useState(false); const [wa, setWa] = useState({ phoneNumberId: '', token: '' });
  const d = pl.data as any; const info = d?.platforms?.find((x: any) => x.platform === p); const ancien = ((ac.data as any)?.accounts ?? []).find((x: any) => x.id === id && x.manual);
  if (pl.loading || (id && ac.loading)) return <Loading />; if (!info) return <Err error={pl.error ?? 'Réseau inconnu.'} />;
  const accord = { accord: v.ok, version: d.accord.version, ia: v.ia }; const nom = nomDe(p); const saisie = main || ancien;
  if (p === 'whatsapp') return (<div className="stack fadein comptes etroit"><h1 className="h1-page">Relier WhatsApp Business</h1><p>Pour envoyer vos messages, un destinataire à la fois. Inclus dans l'offre Social.</p>
    {!d.entitled ? <a className="btn primary" href="#/offres">Voir l'offre Social</a> : <><Accord t={d.accord} v={v} set={setV} /><form className="card" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await api('/api/social/whatsapp/connect', { body: { ...wa, ...accord } }); go('/app/publier'); }); }}>
      <Field label="Identifiant du numéro (Phone number ID)"><input inputMode="numeric" required value={wa.phoneNumberId} onChange={(e) => setWa({ ...wa, phoneNumberId: e.target.value })} /></Field>
      <Field label="Jeton d'accès (utilisateur système)" hint="Créé dans Meta Business. Chiffré sur nos serveurs, jamais affiché."><input type="password" autoComplete="off" required value={wa.token} onChange={(e) => setWa({ ...wa, token: e.target.value })} /></Field>
      <Err error={a.error} /><button className="btn primary" disabled={a.busy || !v.ok}>Vérifier et relier</button></form></>}</div>);
  return (<div className="stack fadein comptes etroit">
    <h1 className="h1-page"><Logo p={p} />{ancien ? 'Mettre à jour vos chiffres' : `Analyser votre compte ${nom}`}</h1>
    {!me.user.emailVerified && <Alert kind="warn">Confirmez d'abord votre adresse email, depuis l'accueil.</Alert>}
    {!ancien && <><p>Lisez ceci avant de continuer. Rien n'est relié tant que vous n'avez pas accepté.</p><Accord t={d.accord} v={v} set={setV} /></>}
    {!saisie && <div className="card stack">
      {info.available ? <p style={{ margin: 0 }}>Vous allez passer sur le site officiel de {p === 'youtube' ? 'Google' : p === 'tiktok' ? 'TikTok' : 'Facebook'} pour vous connecter, puis revenir ici avec votre analyse.{p === 'instagram' ? ' Votre compte Instagram doit être professionnel et relié à une Page Facebook.' : p === 'facebook' ? ' Seules les Pages que vous administrez peuvent être reliées, pas les profils personnels.' : ''}</p>
        : <p style={{ margin: 0 }}>La connexion directe à {nom} n'est pas encore ouverte sur ce service. Vous pouvez obtenir la même analyse en recopiant vos chiffres depuis l'application {nom}.</p>}
      <Err error={a.error} />
      <div className="row">{info.available && <button className="btn primary" disabled={!v.ok || a.busy} onClick={() => a.run(async () => { const r = await api(`/api/social/${p}/connect`, { body: accord }); location.href = r.url; })}>{a.busy ? 'Ouverture…' : `Continuer vers ${nom}`}</button>}
        <button className={`btn${info.available ? '' : ' primary'}`} disabled={!v.ok} onClick={() => setMain(true)}>Recopier mes chiffres</button></div></div>}
    {saisie && <Saisie p={p} ancien={ancien} accord={accord} pret={!!ancien || v.ok} />}
  </div>);
}
function Saisie({ p, ancien, accord, pret }: { p: string; ancien: any; accord: any; pret: boolean }) {
  const [f, setF] = useState<any>(() => ancien ? { name: ancien.displayName, followers: String(ancien.metrics?.followers ?? '') } : { name: '', followers: '' });
  const [l, setL] = useState<any[]>(() => { const d = (ancien?.metrics?.recent ?? []).map((r: any) => ({ title: r.title ?? '', views: r.views ?? '', likes: r.likes ?? '', comments: r.comments ?? '', shares: r.shares ?? '', at: r.at ? r.at.slice(0, 10) : '' })); while (d.length < 5) d.push(VIDE()); return d; });
  const a = useAction(); const set = (i: number, k: string, v: string) => setL(l.map((x, j) => (j === i ? { ...x, [k]: v } : x))); const COL: [string, string][] = [['views', 'Vues'], ['likes', "J'aime"], ['comments', 'Commentaires'], ['shares', 'Partages']];
  return (<form className="card" onSubmit={(e) => { e.preventDefault(); a.run(async () => { const posts = l.filter((x) => x.views !== '' || x.likes !== ''); const r = await api('/api/social/manual', { body: { platform: p, id: ancien?.id, name: f.name, followers: f.followers, posts, ...accord } }); go(`/app/reseaux/${r.id}`); }); }}>
    <div className="deux"><Field label="Nom du compte"><input required minLength={2} maxLength={60} placeholder="@moncompte" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Nombre d'abonnés"><input required type="number" min={0} inputMode="numeric" value={f.followers} onChange={(e) => setF({ ...f, followers: e.target.value })} /></Field></div>
    <h3>Vos dernières publications</h3><p className="tiny">Au moins 5 pour une analyse de portée. Laissez vide ce que vous ne connaissez pas.</p>
    {l.map((x, i) => <fieldset className="publi" key={i}><legend>Publication {i + 1}</legend><label className="large2"><span>Sujet</span><input maxLength={120} value={x.title} onChange={(e) => set(i, 'title', e.target.value)} /></label><label><span>Date</span><input type="date" max={new Date().toISOString().slice(0, 10)} value={x.at} onChange={(e) => set(i, 'at', e.target.value)} /></label>
      {COL.map(([k, n]) => <label key={k}><span>{n}</span><input type="number" min={0} inputMode="numeric" value={x[k]} onChange={(e) => set(i, k, e.target.value)} /></label>)}</fieldset>)}
    {l.length < 20 && <button type="button" className="btn sm" onClick={() => setL([...l, VIDE()])}>Ajouter une publication</button>}
    <Err error={a.error} /><div style={{ marginTop: 16 }}><button className="btn primary" disabled={a.busy || !pret}>{a.busy ? 'Analyse…' : 'Voir mon analyse'}</button></div></form>);
}

/* ------------------------------------------------------------------ L'analyse complète d'un compte */
const STATUT: Record<string, [string, string]> = { pret: ['Demande possible', 'oui'], verifier: ['À confirmer', 'mi'], invitation: ['Sur invitation', 'mi'], manque: ['Conditions manquantes', 'non'], pays: ['Pas dans votre pays', 'non'] };
const DEMANDE: Record<string, [string, string]> = { heures12m: ['Heures vues sur 12 mois', 'YouTube Studio, onglet Gagner de l’argent'], shorts90j: ['Vues Shorts sur 90 jours', 'YouTube Studio, onglet Gagner de l’argent'], vues30j: ['Vues sur 30 jours', 'TikTok Studio, onglet Statistiques'] };
const jma = (d: string) => d.slice(0, 10).split('-').reverse().join('/');

function Completer({ c, cfg, me, fini }: { c: any; cfg: any; me: Me; fini: () => void }) {
  const besoins = [...new Set<string>(c.diagnostic.monetisation.programmes.filter((p: any) => p.statut !== 'pays').flatMap((p: any) => p.conditions.filter((x: any) => x.demande && x.etat !== 'ok').map((x: any) => x.demande)))].flatMap((k) => (k === 'heures12m' ? ['heures12m', 'shorts90j'] : [k])).filter((k, i, t) => t.indexOf(k) === i);
  const [f, setF] = useState<any>({ pays: c.declared.pays ?? me.user.country ?? '', ...c.declared }); const a = useAction();
  const oui = (k: string, l: string) => <Field key={k} label={l}><select value={f[k] == null ? '' : f[k] ? '1' : '0'} onChange={(e) => setF({ ...f, [k]: e.target.value === '' ? null : e.target.value === '1' })}><option value="">Choisir…</option><option value="1">Oui</option><option value="0">Non</option></select></Field>;
  return (<details className="completer" open={besoins.length > 0}><summary>{besoins.length ? 'Complétez ce que la plateforme ne nous transmet pas' : 'Modifier votre pays et vos réponses'}</summary>
    <form onSubmit={(e) => { e.preventDefault(); a.run(async () => { const declared: any = {}; for (const k of ['pays', 'majeur', 'pro', 'heures12m', 'shorts90j', 'vues30j']) if (k in f && (k !== 'pays' || f.pays)) declared[k] = f[k]; await api(`/api/social/accounts/${c.id}/settings`, { method: 'PUT', body: { declared } }); fini(); }, 'Analyse mise à jour.'); }}>
      <div className="deux"><Field label="Pays où vous vivez"><select value={f.pays} onChange={(e) => setF({ ...f, pays: e.target.value })}><option value="">Choisir…</option>{(cfg?.countries ?? []).map((x: any) => <option key={x.code} value={x.code}>{x.name}</option>)}</select></Field>
        {(besoins.includes('majeur') || c.declared.majeur != null) && oui('majeur', 'Avez-vous 18 ans ou plus ?')}{(besoins.includes('pro') || c.declared.pro != null) && oui('pro', 'Est-ce un compte professionnel ?')}
        {Object.keys(DEMANDE).filter((k) => besoins.includes(k) || c.declared[k] != null).map((k) => <Field key={k} label={DEMANDE[k][0]} hint={DEMANDE[k][1]}><input type="number" min={0} inputMode="numeric" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}</div>
      <Err error={a.error} /><button className="btn primary sm" disabled={a.busy}>Mettre à jour l'analyse</button></form></details>);
}
function Barres({ c }: { c: any }) {
  const vues = c.diagnostic.mesure === 'vues'; const val = (r: any) => (vues ? r.views : (r.likes ?? 0) + (r.comments ?? 0) + (r.shares ?? 0)); const l = [...c.metrics.recent].filter((r: any) => val(r) != null).sort((a: any, b: any) => String(a.at).localeCompare(String(b.at)));
  if (l.length < 5) return null; const max = Math.max(1, ...l.map(val)); const s = l.map(val).sort((a, b) => a - b); const med = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; const mot = vues ? 'vues' : 'réactions';
  return (<figure className="barres"><figcaption>{vues ? 'Vues' : 'Réactions'} par publication, de la plus ancienne à la plus récente</figcaption>
    <div className="plot" role="img" aria-label={`${l.length} publications. Maximum ${fmtNum(max)} ${mot}, niveau habituel ${fmtNum(med)} ${mot}.`}>
      {l.map((r: any, i: number) => <i key={i} className={val(r) === max ? 'haut' : ''} style={{ height: `${Math.max(1.5, (val(r) / max) * 100)}%`, ['--i' as any]: i }} title={`${r.title || 'Sans titre'} : ${fmtNum(val(r))} ${mot}`}>{val(r) === max && <b>{fmtNum(max)}</b>}</i>)}
      <span className="med" style={{ bottom: `${(med / max) * 100}%` }}><em>Niveau habituel : {fmtNum(med)}</em></span></div></figure>);
}
export function Analyse({ id, me, cfg }: { id: string; me: Me; cfg: any }) {
  const r = useAsync(() => api('/api/social/accounts'), [id]); const a = useAction(); const { ask, node } = useConfirm(); const c = ((r.data as any)?.accounts ?? []).find((x: any) => x.id === id);
  if (r.loading && !r.data) return <Loading />; if (!c) return <Alert kind="err">Ce compte n'existe plus. <a href="#/app">Retour à l'accueil</a></Alert>;
  const d = c.diagnostic, social = me.entitlements.socialAccess, attendre = c.nextSyncAt && Date.parse(c.nextSyncAt) > Date.now() && c.status === 'active';
  const supprimer = () => ask({ title: 'Déconnecter ce compte ?', message: "Son accès, ses chiffres, ses relevés et ses essais du programme viral seront supprimés de Velyra. L'autorisation est aussi retirée chez la plateforme quand elle le permet.", confirmLabel: 'Déconnecter', danger: true, onConfirm: async () => { await api(`/api/social/accounts/${id}`, { method: 'DELETE' }); go('/app'); } });
  return (<div className="stack fadein comptes">{node}
    <p className="retour"><a href="#/app">Tous mes comptes</a></p>
    <section className="bandeau analyse">
      <div className="identite"><Logo p={c.platform} /><div><h1>{c.displayName}</h1><p>{c.metrics?.followers != null && <><CountUp value={c.metrics.followers} /> abonnés · </>}{c.manual ? 'chiffres saisis' : 'chiffres lus'} le {c.syncedAt ? jma(c.syncedAt) : '…'}</p></div>
        {c.manual ? <a className="btn sm" href={`#/app/relier/${c.platform}?compte=${id}`}>Mettre à jour mes chiffres</a> : c.platform !== 'whatsapp' && (c.status === 'reconnect' ? <a className="btn sm" href={`#/app/relier/${c.platform}`}>Reconnecter</a> : <button className="btn sm" disabled={a.busy || attendre} onClick={() => a.run(async () => { await api(`/api/social/accounts/${id}/sync`, { body: {} }); r.reload(); })}>{a.busy ? 'Lecture…' : attendre ? `Prochaine analyse gratuite le ${jma(c.nextSyncAt).slice(0, 5)}` : "Refaire l'analyse"}</button>)}</div>
      {d && <div className="verdicts"><div><span>Monétisation</span><h2>{d.monetisation.titre}</h2><p>{d.monetisation.resume}</p></div>{c.platform !== 'whatsapp' && <div><span>Portée</span><h2>{d.portee.titre}</h2><p>{d.portee.resume}</p></div>}</div>}
    </section>
    <Err error={a.error} />{c.lastError && <Alert kind="warn">{c.lastError}</Alert>}
    {d && d.monetisation.programmes.length > 0 && <section><h2>Les programmes qui paient</h2>
      <Completer key={JSON.stringify(c.declared)} c={c} cfg={cfg} me={me} fini={r.reload} />
      <div className="programmes">{d.monetisation.programmes.map((p: any) => { const [t, ton] = STATUT[p.statut]; return (<article key={p.id}><header><h3>{p.nom}</h3><span className={`etat ${ton}`}>{t}</span></header><p className="muted">{p.gain}</p>
        <ul>{p.conditions.map((x: any, i: number) => <li key={i} className={x.etat}><b>{x.texte}</b><span>{x.detail}</span>{x.etat === 'non' && x.pct != null && <i className="jauge-c"><i style={{ width: `${Math.max(1, x.pct)}%` }} /></i>}</li>)}</ul>
        {p.note && <p className="tiny">{p.note}</p>}<p className="tiny">Règles lues le {jma(d.monetisation.verifie)} : {p.sources.map((s: any, i: number) => <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}. La plateforme décide seule.</p></article>); })}</div></section>}
    {d && c.platform !== 'whatsapp' && <section><h2>Ce qui marche, ce qui bloque</h2>
      <Barres c={c} />
      {d.marche.length > 0 && <ul className="tops">{d.marche.map((x: any, i: number) => <li key={i}><b>{x.titre}</b><span>{x.vues != null ? `${fmtNum(x.vues)} vues, ` : ''}{fmtNum(x.interactions)} réactions{x.fois >= 1.5 ? `, ${x.fois.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} fois votre niveau habituel` : ''}</span></li>)}</ul>}
      {d.portee.signaux.length > 0 && <><dl className="signaux">{d.portee.signaux.map((s: any) => <div key={s.id} className={s.etat}><dt>{s.titre}</dt><dd><b>{s.valeur}</b><span>{s.explication}</span></dd></div>)}</dl>
        <p className="tiny">Fort, moyen ou faible : ce sont des repères de lecture propres à Velyra, pas des règles publiées par {nomDe(c.platform)}.</p></>}</section>}
    {d && d.actions.length > 0 && c.platform !== 'whatsapp' && <section><h2>À faire maintenant</h2><Actions l={d.actions.map((x: any) => ({ ...x, id }))} /></section>}
    {!social && c.platform !== 'whatsapp' && <section className="offre-s"><div><h2>Cette analyse est à vous. La suite, c'est de la mettre en œuvre.</h2><p>Avec l'offre Social, le programme viral part de vos chiffres : trois versions par vidéo, un contrôle avant publication, la mesure de chaque essai. Ni la viralité ni la monétisation ne sont garanties.</p></div><a className="btn primary" href="#/offres">Voir l'offre et son prix</a></section>}
    <section className="reglages card"><h2>Confidentialité de ce compte</h2>
      <label><input type="checkbox" checked={c.aiUse} disabled={a.busy} onChange={(e) => { const aiUse = e.target.checked; a.run(async () => { await api(`/api/social/accounts/${id}/settings`, { method: 'PUT', body: { aiUse } }); r.reload(); }); }} /><span>L'assistant IA peut utiliser ces chiffres pour écrire mes contenus</span></label>
      <button className="btn sm danger" onClick={supprimer}>Déconnecter et supprimer les chiffres</button></section>
  </div>);
}

/* ------------------------------------------------------------------ Outils généraux, regroupés */
const OUTILS: [string, string, string, IconCmp][] = [['/app/creer', 'Écrire', 'Plan de la semaine, légendes, messages de vente.', IconInsights], ['/app/chat', 'Discuter', "Posez une question à l'assistant.", IconChat], ['/app/memoire', 'Mémoire', "Ce que l'assistant retient de vous.", IconMemory], ['/app/documents', 'Documents', 'Importez, puis cherchez dedans.', IconDocs], ['/app/agents', 'Agents', 'Un assistant par tâche.', IconAgents], ['/app/workflows', 'Enchaînements', 'Plusieurs étapes à la suite.', IconWorkflow], ['/app/tiktok', 'Historique TikTok', 'Import CSV et suivi détaillé.', IconTrend], ['/app/marketplace', 'Marketplace', "Les agents d'autres membres.", IconMarketplace], ['/app/api', 'API', 'Branchez Velyra ailleurs.', IconApi]];
const SERVICE: Record<string, string> = { chat: 'Conversation', workflow_step: "Étape d'enchaînement", tiktok_analysis: 'Analyse TikTok', social_content: 'Contenu', social_draft: 'Brouillon', social_writer: 'Brouillon', viral: 'Programme viral' };
const ETAT: Record<string, string> = { done: 'terminée', failed: 'échouée', running: 'en cours' };
export function Outils({ me }: { me: Me }) {
  const e = me.entitlements; const t = useAsync(() => api('/api/tasks?limit=8')); const l = ((t.data as any)?.tasks ?? []) as any[];
  return (<div className="stack fadein comptes"><h1 className="h1-page">Outils</h1><p className="chapo">Pour tout ce qui entoure vos réseaux.</p>
    <ul className="outils-l">{OUTILS.map(([h, n, d, I]) => <li key={h}><a href={`#${h}`}><span className="glyph"><I /></span><b>{n}</b><span>{d}</span></a></li>)}</ul>
    <p>{e.platformAccess ? `Accès complet jusqu'au ${fmtDate(e.subscriptions[0]?.endsAt)}.` : `Il vous reste ${e.trialsRemaining} tâche${e.trialsRemaining > 1 ? 's' : ''} d'essai sur ${e.trialsTotal}.`} {e.tokens ? `Solde : ${fmtNum(e.tokens)} jetons.` : ''} <a href="#/offres">Voir les offres</a></p>
    {l.length > 0 && <><h2>Vos dernières tâches</h2><Table head={['Date', 'Service', 'Réglée par', 'État']} rows={l.map((x) => [fmtDate(x.created_at), SERVICE[x.kind] ?? x.kind, x.billing === 'trial' ? 'essai gratuit' : x.billing === 'tokens' ? 'jeton' : 'abonnement', ETAT[x.status] ?? x.status])} /></>}</div>);
}
