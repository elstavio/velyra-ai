import { useState } from 'react';
import { api } from './api';
import { Alert, Err, Field, Loading, Modal, fmtDate, nomReseau, useAction, useAsync, useConfirm } from './ui';
import { LogoFacebook, LogoInstagram, LogoTikTok, LogoWhatsApp, LogoYouTube } from './icons';
import { requete } from './comptes';

const KIND_LABEL: Record<string, string> = { plan: 'Plan de contenu sur 7 jours', ideas: '10 idées de contenu', script: 'Script vidéo court', caption: 'Légendes et hashtags', offer: 'Message de vente', analysis: 'Analyse de mes résultats' };
export function Creer({ reload }: { reload: () => void }) {
  const pl = useAsync(() => api('/api/social/platforms')); const ac = useAsync(() => api('/api/social/accounts')); const d = pl.data as any; if (pl.loading || ac.loading) return <Loading />;
  const n = ((ac.data as any)?.accounts ?? []).filter((x: any) => x.aiUse && x.metrics).length;
  return <Studio entitled={!!d?.entitled} hasAccounts={n > 0} reload={reload} kinds={d?.kinds ?? Object.keys(KIND_LABEL)} />;
}
export function Publier({ reload }: { reload: () => void }) {
  const pl = useAsync(() => api('/api/social/platforms')); const ac = useAsync(() => api('/api/social/accounts')); if (pl.loading || ac.loading) return <Loading />;
  if (!(pl.data as any)?.entitled) return (<div className="stack fadein comptes">
    <section className="bandeau phare"><div><h1>Rien ne part sans vous.</h1><p>Velyra écrit le brouillon. Vous le relisez, vous donnez deux accords, et ce texte précis est publié sur votre compte.</p><a className="btn primary" href="#/offres">Voir l'offre et son prix</a></div>
      <figure className="brouillon" aria-label="Exemple de brouillon"><figcaption>Exemple de brouillon</figcaption><p>La semelle se décolle ? Ne la jette pas. Regarde comment je la répare à l'atelier.</p><ol><li>Le texte me convient</li><li>Je publie sur ce compte</li></ol></figure></section>
    <div className="offre-s"><div><h2>Écrire reste possible dès maintenant</h2><p>Publier depuis Velyra demande l'offre Social. Vous pouvez déjà préparer une vidéo ou un texte, puis le copier dans votre application.</p></div><div className="row"><a className="btn primary" href="#/app/viral">Préparer une vidéo</a><a className="btn" href="#/app/creer">Écrire un texte</a></div></div></div>);
  return <Drafts accounts={((ac.data as any)?.accounts ?? []).filter((x: any) => !x.manual)} reload={reload} />;
}

function Studio({ entitled, hasAccounts, reload, kinds }: { entitled: boolean; hasAccounts: boolean; reload: () => void; kinds: string[] }) {
  const q = requete(); const [f, setF] = useState({ profile: 'creator', platform: q.get('reseau') ?? 'tiktok', kind: q.get('type') ?? 'plan', topic: q.get('sujet') ?? '', audience: '', goal: '' }); const a = useAction(); const [out, setOut] = useState<any>(null);
  const hist = useAsync(() => api('/api/social/content')); const items = ((hist.data as any)?.items ?? []) as any[];
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  return (
    <div className="stack">
      <h1 className="h1-page">Écrire</h1>
      <p className="chapo">Un plan pour la semaine, des légendes ou un message de vente, à partir de vos chiffres.</p>
      <form className="card" onSubmit={(e) => { e.preventDefault(); a.run(async () => { const r = await api('/api/social/content', { body: f }); setOut(r); hist.reload(); reload(); }); }}>
        <div className="deux-c">
          <Field label="Je suis"><select value={f.profile} onChange={(e) => set('profile', e.target.value)}><option value="creator">Créateur de contenu</option><option value="merchant">Commerçant</option></select></Field>
          <Field label="Plateforme"><select value={f.platform} onChange={(e) => set('platform', e.target.value)}><option value="general">Toutes</option><option value="tiktok">TikTok</option><option value="youtube">YouTube</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="whatsapp">WhatsApp</option></select></Field>
          <Field label="Je veux"><select value={f.kind} onChange={(e) => set('kind', e.target.value)}>{kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k] ?? k}</option>)}</select></Field>
        </div>
        <Field label={f.profile === 'merchant' ? 'Mon produit ou service' : 'Mon thème ou ma chaîne'}><textarea required minLength={3} maxLength={1200} rows={3} value={f.topic} onChange={(e) => set('topic', e.target.value)} placeholder={f.profile === 'merchant' ? 'Ex. : chaussures faites main, livraison en ville, paiement mobile' : 'Ex. : recettes rapides pour étudiants'} /></Field>
        <div className="deux-c">
          <Field label="Public visé (facultatif)"><input maxLength={300} value={f.audience} onChange={(e) => set('audience', e.target.value)} /></Field>
          <Field label="Objectif (facultatif)"><input maxLength={300} value={f.goal} onChange={(e) => set('goal', e.target.value)} placeholder="Ex. : 20 commandes WhatsApp par semaine" /></Field>
        </div>
        <p className="tiny">{entitled ? (hasAccounts ? 'L\'assistant s\'appuie sur les chiffres et l\'analyse de vos comptes.' : 'Reliez un compte et autorisez l\'assistant à lire ses chiffres pour des textes sur mesure.') : 'Chaque demande utilise une tâche d\'essai ou votre abonnement. Avec l\'offre Social, l\'assistant s\'appuie en plus sur vos chiffres.'}</p>
        <Err error={a.error} /><button className="btn primary" disabled={a.busy}>{a.busy ? 'Rédaction…' : 'Générer'}</button>
      </form>
      {out && <div className="card"><div className="row between"><h3 style={{ margin: 0 }}>Résultat</h3><button className="btn sm" onClick={() => navigator.clipboard?.writeText(out.output).catch(() => undefined)}>Copier</button></div>
        <pre style={{ whiteSpace: 'pre-wrap', font: 'inherit', margin: '8px 0' }}>{out.output}</pre><p className="tiny" style={{ margin: 0 }}>{out.notice}{out.provider === 'local' ? ' (Mode démonstration : aucun modèle d\'IA connecté.)' : ''}</p></div>}
      {items.length > 0 && <div className="card"><h3>Mes contenus enregistrés</h3>{items.map((i) => (
        <details key={i.id} style={{ marginBottom: 8 }}><summary>{KIND_LABEL[i.kind] ?? i.kind} · {i.title} <span className="tiny">({fmtDate(i.created_at)})</span></summary>
          <pre style={{ whiteSpace: 'pre-wrap', font: 'inherit' }}>{i.output}</pre>
          <button className="btn sm danger" onClick={() => a.run(async () => { await api(`/api/social/content/${i.id}`, { method: 'DELETE' }); hist.reload(); })}>Supprimer</button></details>))}</div>}
    </div>
  );
}

const PLAT = [['facebook', 'Facebook', LogoFacebook], ['instagram', 'Instagram', LogoInstagram], ['whatsapp', 'WhatsApp', LogoWhatsApp], ['tiktok', 'TikTok', LogoTikTok], ['youtube', 'YouTube', LogoYouTube]] as const;
const ST: Record<string, [string, string]> = { draft: ['brouillon', 'warn'], publishing: ['en cours', 'warn'], published: ['publié', 'good'], failed: ['échec', 'bad'], manual_done: ['validé (publication manuelle)', 'good'] };

function Drafts({ accounts, reload }: { accounts: any[]; reload: () => void }) {
  const d = useAsync(() => api('/api/social/drafts')); const a = useAction(); const items = ((d.data as any)?.drafts ?? []) as any[]; const killed = !!(d.data as any)?.killed;
  const [g, setG] = useState(() => ({ platform: 'facebook', topic: '', count: 3, profile: 'merchant', accountId: accounts.find((x) => x.platform === 'facebook')?.id ?? '', recipient: '' })); const [review, setReview] = useState<any>(null); const conf = useConfirm(); const siens = accounts.filter((x) => x.platform === g.platform);
  return (
    <div className="stack">
      <h1 className="h1-page">Publier</h1>
      <p className="chapo">Velyra écrit des brouillons. Vous relisez, vous donnez deux accords, et ce texte précis part. Rien ne part sans vous.</p>
      {conf.node}{killed && <Alert kind="warn">La publication est temporairement suspendue par l'administrateur.</Alert>}
      <div className="atelier">
      <form className="card" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await api('/api/social/drafts/generate', { body: { ...g, accountId: g.accountId || undefined, recipient: g.platform === 'whatsapp' ? g.recipient : undefined } }); d.reload(); reload(); }); }}>
        <div className="champ"><span id="ou-publier">Où publier ?</span><div className="reseaux-c" role="radiogroup" aria-labelledby="ou-publier">{PLAT.map(([p, n, L]) => <label key={p}><input type="radio" name="reseau" value={p} checked={g.platform === p} onChange={() => setG({ ...g, platform: p, accountId: accounts.find((x) => x.platform === p)?.id ?? '' })} /><L /><span>{n}</span></label>)}</div></div>
        {['tiktok', 'youtube'].includes(g.platform) ? <p className="tiny">Pour TikTok et YouTube, Velyra prépare le texte et vous le publiez vous-même.</p> : siens.length ? <Field label="Compte"><select value={g.accountId} onChange={(e) => setG({ ...g, accountId: e.target.value })}><option value="">Choisir plus tard</option>{siens.map((x) => <option key={x.id} value={x.id}>{x.displayName}</option>)}</select></Field> : <p className="tiny">Aucun compte {nomReseau(g.platform)} relié : vous pourrez préparer le texte, pas l'envoyer. {g.platform !== 'whatsapp' && <a href={`#/app/relier/${g.platform}`}>Relier un compte</a>}</p>}
        {g.platform === 'whatsapp' && <Field label="Numéro du destinataire (format international)" hint="Une seule personne, qui a accepté d'être contactée."><input inputMode="tel" required value={g.recipient} onChange={(e) => setG({ ...g, recipient: e.target.value })} /></Field>}
        <Field label="De quoi parle la publication ?"><textarea required minLength={3} maxLength={1200} rows={4} placeholder="Ex. : réparation de semelles à l'atelier, 3 000 FCFA, prêt en 24 heures" value={g.topic} onChange={(e) => setG({ ...g, topic: e.target.value })} /></Field>
        <Field label="Nombre de versions"><select value={g.count} onChange={(e) => setG({ ...g, count: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></Field>
        <Err error={a.error} /><button className="btn primary" disabled={a.busy}>{a.busy ? 'Rédaction…' : g.count > 1 ? `Écrire ${g.count} brouillons` : 'Écrire un brouillon'}</button>
      </form>
      <div className="stack"><h2>Vos brouillons</h2>
      {!d.loading && !items.length && <p className="vide">Vos brouillons apparaîtront ici, prêts à relire.</p>}
      {d.loading ? <Loading /> : items.map((x) => <DraftCard key={x.id} x={x} accounts={accounts} onChange={() => d.reload()} onReview={() => a.run(async () => setReview(await api(`/api/social/drafts/${x.id}`)))} onDelete={() => conf.ask({ title: 'Supprimer ce brouillon ?', message: 'Son texte sera effacé.', confirmLabel: 'Supprimer', danger: true, onConfirm: async () => { await api(`/api/social/drafts/${x.id}`, { method: 'DELETE' }); d.reload(); } })} />)}</div></div>
      {review && <ReviewModal post={review} statement={(d.data as any)?.statement} onClose={() => setReview(null)} onDone={() => { setReview(null); d.reload(); }} />}
    </div>
  );
}

function DraftCard({ x, accounts, onChange, onReview, onDelete }: { x: any; accounts: any[]; onChange: () => void; onReview: () => void; onDelete: () => void }) {
  const [f, setF] = useState({ body: x.body, link: x.link ?? '', imageUrl: x.imageUrl ?? '', recipient: x.recipient ?? '', accountId: x.accountId ?? '' }); const a = useAction();
  const editable = x.status === 'draft' || x.status === 'failed'; const [lbl, cls] = ST[x.status] ?? [x.status, 'warn']; const dirty = f.body !== x.body || f.link !== (x.link ?? '') || f.imageUrl !== (x.imageUrl ?? '') || f.recipient !== (x.recipient ?? '') || f.accountId !== (x.accountId ?? '');
  return (
    <div className="card">
      <div className="row between"><b>{x.label}{x.title ? ` · ${x.title}` : ''}</b><div className="row"><span className="chip">{x.createdBy === 'agent' ? 'rédigé par l\'agent' : 'écrit par vous'}</span><span className={`chip ${cls}`}>{lbl}</span></div></div>
      <Field label="Texte"><textarea rows={5} disabled={!editable} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
      {editable && <div className="deux-c">
        {x.platform === 'facebook' && <Field label="Lien (facultatif, https)"><input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>}
        {x.platform === 'instagram' && <Field label="Image (URL https publique, JPEG)"><input value={f.imageUrl} onChange={(e) => setF({ ...f, imageUrl: e.target.value })} /></Field>}
        {x.platform === 'whatsapp' && <Field label="Destinataire"><input value={f.recipient} onChange={(e) => setF({ ...f, recipient: e.target.value })} /></Field>}
        {!x.manualOnly && <Field label="Compte"><select value={f.accountId} onChange={(e) => setF({ ...f, accountId: e.target.value })}><option value="">— choisir —</option>{accounts.filter((c) => c.platform === x.platform).map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}</select></Field>}
      </div>}
      {x.manualOnly && editable && <p className="tiny">Relisez et validez le texte, copiez-le, puis publiez-le vous-même dans {x.label}.</p>}
      {x.error && <Alert kind="err">{x.error}</Alert>}{x.remoteId && <p className="tiny">Identifiant chez la plateforme : {x.remoteId}</p>}
      <Err error={a.error} />
      {editable && !x.manualOnly && !x.accountId && !dirty && <p className="tiny">Choisissez un compte relié pour pouvoir publier ce texte.</p>}
      {editable ? <div className="row">
        {dirty && <button className="btn sm" disabled={a.busy} onClick={() => a.run(async () => { await api(`/api/social/drafts/${x.id}`, { method: 'PUT', body: { body: f.body, link: f.link || null, imageUrl: f.imageUrl || null, recipient: f.recipient || undefined, accountId: f.accountId || null } }); onChange(); })}>Enregistrer</button>}
        <button className="btn primary sm" disabled={dirty || a.busy || (!x.manualOnly && !x.accountId)} onClick={onReview} title={dirty ? 'Enregistrez d\'abord vos modifications' : undefined}>Relire et publier…</button>
        <button className="btn sm danger" onClick={onDelete}>Supprimer</button>
        <button className="btn sm" onClick={() => navigator.clipboard?.writeText(x.body).catch(() => undefined)}>Copier</button></div>
        : <p className="tiny" style={{ margin: 0 }}>{x.publishedAt ? `Le ${fmtDate(x.publishedAt)} · ` : ''}{(x.approvals?.length ?? 0) > 1 ? `${x.approvals.length} accords enregistrés.` : `${x.approvals?.length ?? 0} accord enregistré.`}</p>}
    </div>
  );
}

/**
 * Double validation : le contenu exact est affiché ; les deux cases sont obligatoires ; l'empreinte du
 * contenu affiché est envoyée au serveur.
 *
 * M1 (Phase 4) : la coquille (trame de fond, carte, piège de focus, restitution du focus, fermeture au
 * clavier) vient désormais du composant partagé Modal (web/src/ui.tsx) — toute la logique métier ci-dessous
 * est inchangée à l'identique : mêmes trois cases à cocher, même condition "ready", et surtout même
 * empreinte contentHash, générée exactement comme avant (post.contentHash, fournie par le serveur avec le
 * brouillon) et envoyée telle quelle dans la charge utile de /api/social/drafts/:id/publish — ni sa
 * génération, ni sa valeur, ni sa présence dans la requête n'ont été modifiées par cette extraction.
 */
function ReviewModal({ post, statement, onClose, onDone }: { post: any; statement: string; onClose: () => void; onDone: () => void }) {
  const [c1, setC1] = useState(false); const [c2, setC2] = useState(false); const [c3, setC3] = useState(false); const a = useAction(); const [res, setRes] = useState<any>(null);
  const ready = c1 && c2 && (!post.needsRecipientConsent || c3);
  return (
    <Modal ariaLabel="Relire avant de publier" onClose={a.busy ? undefined : (res ? onDone : onClose)}>
        <h3 style={{ marginTop: 0 }}>Relire avant de publier</h3>
        <p className="tiny">Vers : <b>{post.label}</b>{post.accountName ? ` · ${post.accountName}` : ''}{post.recipient ? ` · destinataire ${post.recipient}` : ''}</p>
        <p style={{ margin: '4px 0' }}><b>Voici exactement ce qui sera publié :</b></p>
        <pre data-testid="exact-content" style={{ whiteSpace: 'pre-wrap', font: 'inherit', background: 'var(--surface-2)', padding: 12, borderRadius: 8, margin: 0 }}>{post.body}</pre>
        {post.link && <p className="tiny">Lien : {post.link}</p>}{post.imageUrl && <p className="tiny">Image : {post.imageUrl}</p>}
        {res ? (<><Alert kind="ok">{res.message ?? 'Publié.'}</Alert><button className="btn primary" onClick={onDone}>Fermer</button></>) : (<>
          <label className="row" style={{ alignItems: 'flex-start', gap: 8, marginTop: 12 }}><input type="checkbox" checked={c1} onChange={(e) => setC1(e.target.checked)} /><span>1. J'autorise la publication de ce contenu.</span></label>
          <label className="row" style={{ alignItems: 'flex-start', gap: 8, marginTop: 8 }}><input type="checkbox" checked={c2} onChange={(e) => setC2(e.target.checked)} /><span>2. J'ai vérifié que ce contenu est exactement celui que je souhaite publier.</span></label>
          {post.needsRecipientConsent && <label className="row" style={{ alignItems: 'flex-start', gap: 8, marginTop: 8 }}><input type="checkbox" checked={c3} onChange={(e) => setC3(e.target.checked)} /><span>3. Le destinataire a accepté d'être contacté sur WhatsApp.</span></label>}
          <Err error={a.error} />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn primary" disabled={!ready || a.busy} onClick={() => a.run(async () => setRes(await api(`/api/social/drafts/${post.id}/publish`, { body: { authorize: c1, verified: c2, recipientConsent: post.needsRecipientConsent ? c3 : undefined, contentHash: post.contentHash } })))}>{a.busy ? 'Publication…' : post.manualOnly ? 'Valider ce contenu' : 'Publier maintenant'}</button>
            <button className="btn" disabled={a.busy} onClick={onClose}>Annuler</button></div>
          <p className="tiny">Votre double validation est enregistrée avec la date, votre adresse IP et l'empreinte du contenu. {statement ? '' : ''}</p></>)}
    </Modal>
  );
}

