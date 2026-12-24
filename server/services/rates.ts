import { config } from '../config.js';
import { RATES, RATES_DATE } from '../data/rates.js';

let rates: Record<string, number> = { ...RATES }; let date = RATES_DATE;
export const ratesInfo = () => ({ date, rates });

/** Arrondi « de vitrine » : 1163 -> 1150, 99,3 -> 99. Dès 100, le résultat est un multiple de 5 (exigence CinetPay). */
export function roundPrice(v: number): number {
  if (v < 100) return Math.max(1, Math.round(v));
  const step = 5 * 10 ** (Math.floor(Math.log10(v)) - 2);
  return Math.round(v / step) * step;
}

/** Prix d'une offre dans une devise : celui fixé dans l'administration s'il existe, sinon une conversion arrondie. */
export function priceIn(prices: { currency: string; amount: number }[], currency: string): { amount: number; currency: string; converted: boolean } | null {
  const own = prices.find((p) => p.currency === currency);
  if (own) return { amount: own.amount, currency, converted: false };
  const base = ['USD', 'EUR', 'XOF'].map((c) => prices.find((p) => p.currency === c)).find(Boolean);
  if (!base || !rates[currency] || !rates[base.currency]) return null;
  return { amount: roundPrice((base.amount / rates[base.currency]) * rates[currency]), currency, converted: true };
}

/** Relit les taux du jour. Un taux absent, invalide ou qui s'écarte de plus de moitié du précédent est ignoré : on garde l'ancien. */
export async function refreshRates(fetcher: typeof fetch = fetch): Promise<boolean> {
  const r = await fetcher(config.ratesUrl, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Taux de change : HTTP ${r.status}`);
  const j: any = await r.json(); const next = { ...rates };
  if (!j?.usd || !/^\d{4}-\d{2}-\d{2}$/.test(String(j.date))) throw new Error('Taux de change : réponse inattendue');
  for (const c of Object.keys(RATES)) { const v = Number(j.usd[c.toLowerCase()]); if (c !== 'USD' && v > 0 && v / rates[c] > 0.5 && v / rates[c] < 2) next[c] = v; }
  rates = next; date = j.date; return true;
}
