export type Region = 'west_africa' | 'central_africa' | 'east_africa' | 'europe' | 'other';
import { config } from '../config.js';
export interface Country { name: string; region: Region; /** Monnaie locale : c'est elle qui est affichée. */ currency: string }

export const stripeOn = () => !!config.stripe.secretKey;
export const STRIPE_ONLY_METHODS = ['sepa', 'apple_pay', 'google_pay'];

/** Devises acceptées par CinetPay (doc « Initialisation du paiement »). Montants multiples de 5, sauf USD. */
export const CINETPAY_CURRENCIES = new Set(['XOF', 'XAF', 'CDF', 'GNF', 'USD']);
/** Devises de pays de la liste que Stripe cite comme prises en charge (docs.stripe.com, énumération « currency »). La disponibilité réelle
 * dépend du pays du compte Stripe : voir refusStripe. TND et KWD (3 décimales) sont volontairement laissées de côté : débit en USD. */
const STRIPE_CURRENCIES = new Set(('USD EUR GBP CHF SEK NOK DKK PLN CZK RON HUF ISK GHS NGN LRD SLE GMD CVE AOA KES TZS UGX RWF BIF ETB SOS DJF MGA MWK MZN ZMW MUR SCR KMF '
  + 'MAD DZD EGP ZAR BWP NAD LSL SZL CAD BRL MXN ARS COP CLP PEN HTG DOP INR PKR BDT CNY JPY KRW IDR MYR SGD THB VND PHP AED SAR QAR LBP ILS TRY UAH AUD NZD').split(' '));
/** Devises que le compte Stripe a refusées depuis le démarrage : le débit repasse en USD, et le visiteur le voit avant de payer. */
export const refusStripe = new Set<string>();

export const paystackOn = () => config.paymentProvider === 'paystack';
/** Devises du prestataire principal : un compte Paystack ivoirien n'encaisse qu'en XOF. */
const devises = () => (paystackOn() ? new Set(['XOF']) : CINETPAY_CURRENCIES);
/** Adresse du client exigée par CinetPay pour une carte ; ni Stripe ni Paystack ne la demandent. */
export const demandeAdresse = (c: Country, method: string, stripe = stripeOn()) => method === 'card' && !paystackOn() && !viaStripe(c, method, stripe);

/** Prestataire qui encaisse, selon le pays et le moyen de paiement. */
export const viaStripe = (c: Country, method: string, stripe = stripeOn()) =>
  stripe && (STRIPE_ONLY_METHODS.includes(method) || (method === 'card' && (c.region === 'europe' || c.region === 'other' || !devises().has(c.currency))));
/** Devise réellement débitée : la monnaie du pays si le prestataire l'accepte, sinon le dollar. */
export function chargeCurrency(c: Country, method: string, stripe = stripeOn()): string {
  if (method === 'sepa') return 'EUR';
  if (viaStripe(c, method, stripe)) return STRIPE_CURRENCIES.has(c.currency) && !refusStripe.has(c.currency) ? c.currency : 'USD';
  return devises().has(c.currency) ? c.currency : paystackOn() ? 'XOF' : 'USD';
}

const mk = (region: Region, currency: string, entries: Record<string, string>) =>
  Object.fromEntries(Object.entries(entries).map(([c, name]) => [c, { name, region, currency } as Country]));

export const COUNTRIES: Record<string, Country> = {
  ...mk('west_africa', 'XOF', { CI: "Côte d'Ivoire", SN: 'Sénégal', ML: 'Mali', BF: 'Burkina Faso', NE: 'Niger', TG: 'Togo', BJ: 'Bénin', GW: 'Guinée-Bissau' }),
  ...mk('west_africa', 'GNF', { GN: 'Guinée' }),
  ...mk('west_africa', 'GHS', { GH: 'Ghana' }),
  ...mk('west_africa', 'NGN', { NG: 'Nigeria' }),
  ...mk('west_africa', 'LRD', { LR: 'Libéria' }),
  ...mk('west_africa', 'SLE', { SL: 'Sierra Leone' }),
  ...mk('west_africa', 'GMD', { GM: 'Gambie' }),
  ...mk('west_africa', 'CVE', { CV: 'Cap-Vert' }),
  ...mk('west_africa', 'MRU', { MR: 'Mauritanie' }),
  ...mk('central_africa', 'XAF', { CM: 'Cameroun', GA: 'Gabon', CG: 'Congo-Brazzaville', TD: 'Tchad', CF: 'Centrafrique', GQ: 'Guinée équatoriale' }),
  ...mk('central_africa', 'CDF', { CD: 'RD Congo' }),
  ...mk('central_africa', 'AOA', { AO: 'Angola' }),
  ...mk('central_africa', 'STN', { ST: 'Sao Tomé-et-Principe' }),
  ...mk('east_africa', 'KES', { KE: 'Kenya' }),
  ...mk('east_africa', 'TZS', { TZ: 'Tanzanie' }),
  ...mk('east_africa', 'UGX', { UG: 'Ouganda' }),
  ...mk('east_africa', 'RWF', { RW: 'Rwanda' }),
  ...mk('east_africa', 'BIF', { BI: 'Burundi' }),
  ...mk('east_africa', 'ETB', { ET: 'Éthiopie' }),
  ...mk('east_africa', 'SSP', { SS: 'Soudan du Sud' }),
  ...mk('east_africa', 'SOS', { SO: 'Somalie' }),
  ...mk('east_africa', 'DJF', { DJ: 'Djibouti' }),
  ...mk('east_africa', 'ERN', { ER: 'Érythrée' }),
  ...mk('east_africa', 'MGA', { MG: 'Madagascar' }),
  ...mk('east_africa', 'MWK', { MW: 'Malawi' }),
  ...mk('east_africa', 'MZN', { MZ: 'Mozambique' }),
  ...mk('east_africa', 'ZMW', { ZM: 'Zambie' }),
  ...mk('east_africa', 'ZWG', { ZW: 'Zimbabwe' }),
  ...mk('east_africa', 'MUR', { MU: 'Maurice' }),
  ...mk('east_africa', 'SCR', { SC: 'Seychelles' }),
  ...mk('east_africa', 'KMF', { KM: 'Comores' }),
  ...mk('europe', 'EUR', { FR: 'France', BE: 'Belgique', DE: 'Allemagne', ES: 'Espagne', IT: 'Italie', PT: 'Portugal', NL: 'Pays-Bas', LU: 'Luxembourg', IE: 'Irlande', AT: 'Autriche', FI: 'Finlande', GR: 'Grèce', HR: 'Croatie', BG: 'Bulgarie', SK: 'Slovaquie', SI: 'Slovénie', LT: 'Lituanie', LV: 'Lettonie', EE: 'Estonie', CY: 'Chypre', MT: 'Malte' }),
  ...mk('europe', 'CHF', { CH: 'Suisse', LI: 'Liechtenstein' }),
  ...mk('europe', 'GBP', { GB: 'Royaume-Uni' }),
  ...mk('europe', 'SEK', { SE: 'Suède' }),
  ...mk('europe', 'NOK', { NO: 'Norvège' }),
  ...mk('europe', 'DKK', { DK: 'Danemark' }),
  ...mk('europe', 'PLN', { PL: 'Pologne' }),
  ...mk('europe', 'CZK', { CZ: 'Tchéquie' }),
  ...mk('europe', 'RON', { RO: 'Roumanie' }),
  ...mk('europe', 'HUF', { HU: 'Hongrie' }),
  ...mk('europe', 'ISK', { IS: 'Islande' }),
  // Hors des quatre régions du cahier des charges : paiement par carte uniquement.
  ...mk('other', 'MAD', { MA: 'Maroc' }),
  ...mk('other', 'DZD', { DZ: 'Algérie' }),
  ...mk('other', 'TND', { TN: 'Tunisie' }),
  ...mk('other', 'EGP', { EG: 'Égypte' }),
  ...mk('other', 'LYD', { LY: 'Libye' }),
  ...mk('other', 'SDG', { SD: 'Soudan' }),
  ...mk('other', 'ZAR', { ZA: 'Afrique du Sud' }),
  ...mk('other', 'BWP', { BW: 'Botswana' }),
  ...mk('other', 'NAD', { NA: 'Namibie' }),
  ...mk('other', 'LSL', { LS: 'Lesotho' }),
  ...mk('other', 'SZL', { SZ: 'Eswatini' }),
  ...mk('other', 'USD', { US: 'États-Unis', OTHER: 'Autre pays' }),
  ...mk('other', 'CAD', { CA: 'Canada' }),
  ...mk('other', 'BRL', { BR: 'Brésil' }),
  ...mk('other', 'MXN', { MX: 'Mexique' }),
  ...mk('other', 'ARS', { AR: 'Argentine' }),
  ...mk('other', 'COP', { CO: 'Colombie' }),
  ...mk('other', 'CLP', { CL: 'Chili' }),
  ...mk('other', 'PEN', { PE: 'Pérou' }),
  ...mk('other', 'HTG', { HT: 'Haïti' }),
  ...mk('other', 'DOP', { DO: 'République dominicaine' }),
  ...mk('other', 'INR', { IN: 'Inde' }),
  ...mk('other', 'PKR', { PK: 'Pakistan' }),
  ...mk('other', 'BDT', { BD: 'Bangladesh' }),
  ...mk('other', 'CNY', { CN: 'Chine' }),
  ...mk('other', 'JPY', { JP: 'Japon' }),
  ...mk('other', 'KRW', { KR: 'Corée du Sud' }),
  ...mk('other', 'IDR', { ID: 'Indonésie' }),
  ...mk('other', 'MYR', { MY: 'Malaisie' }),
  ...mk('other', 'SGD', { SG: 'Singapour' }),
  ...mk('other', 'THB', { TH: 'Thaïlande' }),
  ...mk('other', 'VND', { VN: 'Viêt Nam' }),
  ...mk('other', 'PHP', { PH: 'Philippines' }),
  ...mk('other', 'AED', { AE: 'Émirats arabes unis' }),
  ...mk('other', 'SAR', { SA: 'Arabie saoudite' }),
  ...mk('other', 'QAR', { QA: 'Qatar' }),
  ...mk('other', 'KWD', { KW: 'Koweït' }),
  ...mk('other', 'LBP', { LB: 'Liban' }),
  ...mk('other', 'ILS', { IL: 'Israël' }),
  ...mk('other', 'TRY', { TR: 'Turquie' }),
  ...mk('other', 'UAH', { UA: 'Ukraine' }),
  ...mk('other', 'AUD', { AU: 'Australie' }),
  ...mk('other', 'NZD', { NZ: 'Nouvelle-Zélande' }),
};

export type Method = 'wave' | 'mtn' | 'orange' | 'moov' | 'card' | 'apple_pay' | 'google_pay' | 'sepa';
export interface MethodInfo { id: Method; label: string; available: boolean; note?: string }

/** Moyens proposés par région (§3). Les moyens non pris en charge par l'agrégateur sont listés « indisponibles » et non cachés. */
export function methodsFor(region: Region, stripe = stripeOn()): MethodInfo[] {
  if (region === 'west_africa') {
    return [
      { id: 'wave', label: 'Wave', available: true }, { id: 'mtn', label: 'MTN Mobile Money', available: true },
      { id: 'orange', label: 'Orange Money', available: true }, { id: 'moov', label: 'Moov Money', available: true },
      { id: 'card', label: 'Carte bancaire', available: true },
    ];
  }
  const m: MethodInfo[] = [{ id: 'card', label: 'Carte bancaire', available: true }];
  if (region === 'europe') {
    const na = 'Disponible dès que Stripe est configuré sur le serveur (STRIPE_SECRET_KEY).';
    m.push({ id: 'sepa', label: 'Prélèvement SEPA', available: stripe, note: stripe ? undefined : na },
      { id: 'apple_pay', label: 'Apple Pay', available: stripe, note: stripe ? 'Affiché par Stripe sur les appareils et navigateurs compatibles.' : na },
      { id: 'google_pay', label: 'Google Pay', available: stripe, note: stripe ? 'Affiché par Stripe sur les appareils et navigateurs compatibles.' : na });
  }
  return m;
}

export const MOBILE_METHODS: Method[] = ['wave', 'mtn', 'orange', 'moov'];
export const countryList = () => Object.entries(COUNTRIES).map(([code, c]) => ({ code, ...c })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
/** Moyens proposés dans un pays : un portefeuille mobile se débite en monnaie locale, donc seulement là où CinetPay l'accepte.
 * Avec Paystack : Wave, Orange et MTN en Côte d'Ivoire uniquement (pas Moov), la carte partout. */
export const methodsIn = (c: Country): MethodInfo[] => methodsFor(c.region).filter((m) => paystackOn() ? (m.id === 'card' || m.available && (!(MOBILE_METHODS as readonly string[]).includes(m.id) || (c === COUNTRIES.CI && m.id !== 'moov'))) : !(MOBILE_METHODS as readonly string[]).includes(m.id) || CINETPAY_CURRENCIES.has(c.currency));

export const PHONE_PREFIX: Record<string, string> = { CI: '225', SN: '221', ML: '223', BF: '226', NE: '227', TG: '228', BJ: '229', GW: '245', GN: '224', GH: '233', NG: '234', CM: '237', GA: '241', CG: '242', CD: '243', TD: '235', CF: '236' };
