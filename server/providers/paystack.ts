import { createHmac } from 'node:crypto';
import { config } from '../config.js';
import { safeEqual } from '../lib/crypto.js';
import type { InitParams, PaymentProvider, PayoutProvider, VerifyResult } from './types.js';

// Sources : paystack.com/docs — « Transaction API » (initialize, verify), « Supported currency », « Verify payments » (statuts),
// « Metadata » (cancel_action), « Webhooks » (en-têtes de signature), « Payment channels » (Wave, Orange et MTN en Côte d'Ivoire).
// Un compte ivoirien n'encaisse qu'en XOF, à envoyer multiplié par 100 bien que le franc CFA n'ait pas de centimes.
export const PAYSTACK_CURRENCY = 'XOF';
/** Plafond d'encaissement d'un compte « Starter » (sans entreprise enregistrée) en Côte d'Ivoire : support.paystack.com/en/articles/2128898. */
export const PAYSTACK_STARTER_LIMIT = 3_000_000;
export const paystackTest = () => config.paystack.secretKey.startsWith('sk_test_');

type Fetch = typeof fetch;

export class PaystackPayments implements PaymentProvider {
  readonly name = 'paystack' as const;
  constructor(private fetcher: Fetch = (...a) => fetch(...a)) {}

  private async call(path: string, init: RequestInit = {}) {
    const r = await this.fetcher(`${config.paystack.base}${path}`, {
      ...init, headers: { authorization: `Bearer ${config.paystack.secretKey}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(20_000),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || j?.status !== true || !j.data) throw new Error(`Paystack HTTP ${r.status}: ${String(j?.message ?? '').slice(0, 200)}`);
    return j.data;
  }

  async init(p: InitParams) {
    if (p.currency !== PAYSTACK_CURRENCY) throw new Error(`Paystack : devise ${p.currency} non prise en charge`);
    if (!p.customerEmail) throw new Error('Paystack : email du client requis');
    const d = await this.call('/transaction/initialize', { method: 'POST', body: JSON.stringify({
      email: p.customerEmail, amount: String(p.amount * 100), currency: p.currency, reference: p.ref, callback_url: p.returnUrl,
      channels: [p.method === 'card' ? 'card' : 'mobile_money'],
      metadata: JSON.stringify({ cancel_action: p.cancelUrl ?? p.returnUrl, offre: p.description }),
    }) });
    const url = String(d.authorization_url ?? '');
    if (!url.startsWith('https://')) throw new Error('Paystack : page de paiement absente de la réponse');
    return { paymentUrl: url, token: d.access_code ? String(d.access_code) : undefined };
  }

  async verify(ref: string): Promise<VerifyResult> {
    const d = await this.call(`/transaction/verify/${encodeURIComponent(ref)}`);
    const base = { amount: typeof d.amount === 'number' ? d.amount / 100 : undefined, currency: d.currency ? String(d.currency) : undefined,
      method: String(d.channel ?? 'PAYSTACK'), raw: { id: d.id, status: d.status, domain: d.domain, amount: d.amount, currency: d.currency, channel: d.channel, fees: d.fees, gateway_response: d.gateway_response } };
    // Un succès sans montant ou sans devise lisible, ou pour une autre référence, n'active jamais rien.
    if (d.status === 'success') return d.reference === ref && base.amount !== undefined && base.currency ? { status: 'ACCEPTED', ...base } : { status: 'PENDING', ...base };
    if (d.status === 'reversed') return { status: 'REFUSED', ...base };
    // « failed » et « abandoned » restent ouverts : le client peut réessayer sur la même page, et son paiement doit alors être reconnu. Abandon au bout de 48 h.
    return { status: 'PENDING', ...base };
  }
}

const hmac512 = (key: string, data: string) => createHmac('sha512', key).update(data).digest('hex');

/** En-tête actuel « Paystack-Signature » (t=…,v1=clé:signature, tolérance 5 min) si un secret de webhook est configuré ; sinon l'ancien « x-paystack-signature », signé avec la clé secrète. */
export function paystackSignatureValid(raw: string, h: { actuel?: string; ancien?: string }, secrets: { webhook: string; key: string }, now = Date.now()): boolean {
  if (secrets.webhook) {
    const parts = (h.actuel ?? '').split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
    const ts = parts.filter(([k]) => k === 't').map(([, v]) => v);
    if (ts.length !== 1 || !/^\d+$/.test(ts[0]) || Math.abs(now / 1000 - Number(ts[0])) > 300) return false;
    const attendu = hmac512(secrets.webhook, `${ts[0]}.${raw}`);
    return parts.some(([k, v]) => k === 'v1' && v.includes(':') && safeEqual(v.slice(v.indexOf(':') + 1), attendu));
  }
  return !!secrets.key && !!h.ancien && safeEqual(h.ancien, hmac512(secrets.key, raw));
}

/** Aucun virement à lancer : Paystack verse lui-même l'argent sur le compte du propriétaire. */
export class SansVirement implements PayoutProvider {
  readonly name = 'none' as const;
  async send() { return { ok: false, error: 'virements désactivés' }; }
  async check() { return { state: 'pending' as const }; }
}
