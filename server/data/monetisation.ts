/**
 * Programmes de monétisation des plateformes, recopiés de leurs pages officielles.
 * Aucune valeur n'est estimée : ce qui n'a pas pu être lu sur une page officielle est marqué « à vérifier ».
 * À relire régulièrement : les plateformes changent ces règles sans préavis. Mettre VERIFIE à jour après chaque relecture.
 */
export const VERIFIE = '2026-12-23';
export type Reseau = 'youtube' | 'tiktok' | 'facebook' | 'instagram';
export interface Source { label: string; url: string }
export interface Programme { id: string; platform: Reseau; nom: string; gain: string; pays: string[] | null; surInvitation?: boolean; note?: string; sources: Source[] }
const L = (s: string) => s.trim().split(/\s+/);

const YPP = L(`DZ EG GH KE LY MA NG SN ZA TZ TN UG ZW YT RE EH AS AI AR AM AW AZ AU AT BH BD BM BE BO BA BR VG BG KH CA KY CL CO CR HR CY CZ DK DO EC SV EE FI FR GF PF GE DE GI GR GL GT GP GU HN HK HU IS IN ID IQ IL IT JM JP JO KZ KW LA LV LB LI LT LU MK MY MT MQ MX MD ME NP NL NC NZ NI NO OM PK PA PG PY PE PH PL PT PR QA IE RO RS SG SA SK SI KR ES LK SE CH TW TH TR UA AE GB US UY VE VN YE`);
const YPP_ELARGI = L(`DZ AS AR AW AU AT BH BY BE BM BO BA BR BG CA KY CL CO CR HR CY CZ DK DO EC EG SV EE FI FR GF PF DE GR GP GU GT HK HN HU IS IN ID IE IL IT JP JO KE KW LV LB LI LT LU MK MY MT MA MX NL NZ NI NG MP NO OM PA PG PE PH PL PT PR PY QA RO SA SN RS SG SK SI ZA KR ES SE CH TW TH TR TC UG AE GB US UY VI VN`);
const FB_CONTENU = L(`DZ AR AU AT BD BE BO BR BG CA CL CO CY CZ CD DK DO EC EG SV FR GE DE GH GR GT HN HK HU IN ID IQ IE IL IT JP JO KE MY MX MA NP NZ NG NO PE PL PT PR RO SA SG ZA KR ES LK SE CH TW TZ TH NL PH TN TR UG UA AE GB US`);
const FB_ETOILES = L(`DZ AR AU AT BD BE BZ BO BR BG KH CA CL CO CR HR CY CZ DK DO EC EG SV EE FI FR GE DE GR GT HN HK HU IN ID IQ IE IT JP JO LA LV LT LU MY MX MA MM NP NL NZ NI PK PA PE PH PL PT PR RO SA SG SK SI ZA KR ES SE TW TH TR AE GB US VN`);
const IG_ABOS = L(`AR AU AT BE BR BG CA CL CO HR CZ DK EE FI FR GE DE GH GR HU IN ID IE IT JP LV LT LU MY MX NL NZ PE PL PT RO SK SI ZA KR ES SE TW TZ TH TR UG GB US`);
const TT_RECOMPENSES = L(`US GB DE JP KR FR MX BR`);

export const PROGRAMMES: Programme[] = [
  { id: 'youtube_fans', platform: 'youtube', nom: 'YouTube : dons des fans et boutique', gain: 'Souscriptions, Super Chat, Super Thanks et vente de produits', pays: YPP_ELARGI,
    sources: [{ label: 'Aide YouTube : programme partenaire élargi', url: 'https://support.google.com/youtube/answer/13429240' }] },
  { id: 'youtube_pub', platform: 'youtube', nom: 'YouTube : partage des revenus publicitaires', gain: 'Publicités sur les vidéos et les Shorts, YouTube Premium', pays: YPP,
    sources: [{ label: 'Aide YouTube : programme partenaire', url: 'https://support.google.com/youtube/answer/72851' }, { label: 'Aide YouTube : pays disponibles', url: 'https://support.google.com/youtube/answer/7101720' }, { label: 'Aide YouTube : seuils au 1er février 2027', url: 'https://support.google.com/youtube/answer/12843009' }] },
  { id: 'tiktok_recompenses', platform: 'tiktok', nom: 'TikTok : programme de récompenses des créateurs', gain: 'Rémunération des vues éligibles', pays: TT_RECOMPENSES,
    note: "D'autres conditions existent (type de vidéo, âge, compte en règle) : lisez la page officielle avant de postuler.",
    sources: [{ label: 'TikTok Creator Academy', url: 'https://www.tiktok.com/creator-academy/article/creator-rewards-program' }] },
  { id: 'tiktok_live', platform: 'tiktok', nom: 'TikTok : cadeaux pendant les LIVE', gain: 'Cadeaux envoyés par les spectateurs', pays: null,
    note: "Nous n'avons pas trouvé de page officielle qui publie le nombre d'abonnés exigé et la liste des pays. Ouvrez votre application TikTok : si l'option LIVE apparaît, vous y avez accès.",
    sources: [{ label: 'Aide TikTok : TikTok LIVE', url: 'https://support.tiktok.com/en/live-gifts-wallet/tiktok-live/what-is-tiktok-live' }] },
  { id: 'facebook_contenu', platform: 'facebook', nom: 'Facebook : monétisation du contenu', gain: 'Rémunération des reels, photos, stories et textes publics', pays: FB_CONTENU, surInvitation: true,
    note: "Ce programme est sur invitation de Meta. Sans invitation, vous pouvez signaler votre intérêt par leur formulaire, sans garantie d'être invité.",
    sources: [{ label: 'Aide Meta : à propos du programme', url: 'https://www.facebook.com/business/help/1049081556813520' }, { label: 'Aide Meta : pays et langues', url: 'https://www.facebook.com/business/help/267128784014981' }] },
  { id: 'facebook_etoiles', platform: 'facebook', nom: 'Facebook : Étoiles', gain: 'Étoiles achetées et envoyées par vos abonnés', pays: FB_ETOILES,
    sources: [{ label: "Aide Meta : conditions des Étoiles", url: 'https://www.facebook.com/business/help/300444652164185' }, { label: 'Aide Meta : pays des Étoiles', url: 'https://www.facebook.com/business/help/1007929749018586' }] },
  { id: 'instagram_abonnements', platform: 'instagram', nom: 'Instagram : abonnements payants', gain: 'Abonnement mensuel payé par vos abonnés', pays: IG_ABOS,
    sources: [{ label: 'Aide Instagram : abonnements', url: 'https://help.instagram.com/478012211024479' }] },
];

/** Seuils publicitaires YouTube : doublés pour les nouveaux créateurs à partir du 1er février 2027 (support.google.com/youtube/answer/12843009). */
export const seuilsYoutubePub = (d: Date) => (d >= new Date('2027-02-01T00:00:00Z') ? { heures: 8000, shorts: 20_000_000 } : { heures: 4000, shorts: 10_000_000 });
