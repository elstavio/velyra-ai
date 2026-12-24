import type { Platform } from '../providers/social.js';

/**
 * Ce que chaque réseau dit publiquement de son système de recommandation.
 * À RELIRE régulièrement : corrigez les phrases, les liens et la date. N'ajoutez rien sans page officielle.
 */
export const LU_LE = '2026-12-23';
const S = {
  tiktok: { label: 'TikTok : comment les vidéos sont recommandées (2020)', url: 'https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you' },
  tiktokRegles: { label: 'TikTok : règles sur l’authenticité', url: 'https://www.tiktok.com/community-guidelines/integrity-authenticity' },
  youtube: { label: 'Aide YouTube : recherche et découverte des Shorts', url: 'https://support.google.com/youtube/answer/11914225' },
  instagram: { label: 'Instagram : le classement expliqué', url: 'https://about.instagram.com/blog/announcements/instagram-ranking-explained' },
};
export interface Controle { id: string; texte: string; raison: string; source: { label: string; url: string } | null }
const c = (id: string, texte: string, raison: string, source: Controle['source'] = null): Controle => ({ id, texte, raison, source });
const DEBUT = 'On comprend le sujet dès les premières secondes'; const FIN = 'Aucun passage inutile : on a envie d’aller jusqu’au bout'; const PARTAGE = 'Une personne précise aura envie de l’envoyer à quelqu’un';
const PROPRE = 'Image nette, avec du son, sans bordure ni logo d’une autre application'; const ORIGINAL = 'La vidéo est à moi et n’a jamais été publiée ici'; const HONNETE = 'Je n’achète ni vues, ni j’aime, ni abonnés';
const usage = 'Repère de Velyra : nous n’avons pas lu de page officielle de ce réseau sur ce point.';

export const CONTROLES: Partial<Record<Platform, Controle[]>> = {
  tiktok: [
    c('debut', DEBUT, 'Repère de Velyra : un spectateur qui passe à la suite ne regarde pas jusqu’au bout.'),
    c('fin', FIN, 'TikTok dit que regarder une vidéo du début à la fin est un signal d’intérêt fort.', S.tiktok),
    c('partage', PARTAGE, 'Les partages, les j’aime et les commentaires font partie des signaux cités par TikTok.', S.tiktok),
    c('legende', 'La légende, le son et les hashtags décrivent vraiment le sujet', 'TikTok utilise ces informations pour savoir à qui montrer la vidéo.', S.tiktok),
    c('original', ORIGINAL, 'TikTok dit ne pas recommander les contenus en double.', S.tiktok),
    c('honnete', HONNETE, 'TikTok interdit les services qui gonflent artificiellement l’engagement ou trompent son système.', S.tiktokRegles),
  ],
  youtube: [
    c('debut', DEBUT, 'YouTube mesure la part des personnes qui choisissent de regarder au lieu d’ignorer.', S.youtube),
    c('fin', FIN, 'La durée moyenne et le pourcentage regardés servent au classement des Shorts.', S.youtube),
    c('plaisir', 'Le spectateur en sort content : la vidéo tient sa promesse', 'YouTube tient compte des j’aime et de sondages après visionnage.', S.youtube),
    c('partage', PARTAGE, usage),
    c('original', ORIGINAL, usage),
    c('honnete', HONNETE, 'Repère de Velyra : ces vues ne disent rien de ce que votre public aime.'),
  ],
  instagram: [
    c('debut', DEBUT, 'Repère de Velyra : un spectateur qui passe à la suite ne regarde pas jusqu’au bout.'),
    c('fin', FIN, 'Instagram prédit la probabilité qu’un Reel soit regardé en entier.', S.instagram),
    c('partage', PARTAGE, 'Le partage est la première prédiction citée par Instagram pour les Reels.', S.instagram),
    c('propre', PROPRE, 'Instagram réduit la visibilité des Reels en basse définition, muets, avec bordure ou filigrane.', S.instagram),
    c('original', ORIGINAL, 'Instagram rend moins visibles les Reels déjà publiés sur Instagram.', S.instagram),
    c('honnete', HONNETE, 'Repère de Velyra : ces chiffres ne disent rien de ce que votre public aime.'),
  ],
  // Meta publie une page sur le classement des Reels Facebook (transparency.meta.com/features/explaining-ranking/fb-reels) : elle n'a pas pu être lue le 2026-12-23.
  facebook: [
    c('debut', DEBUT, usage), c('fin', FIN, usage), c('partage', PARTAGE, usage), c('propre', PROPRE, usage), c('original', ORIGINAL, usage),
    c('honnete', HONNETE, 'Repère de Velyra : ces chiffres ne disent rien de ce que votre public aime.'),
  ],
};
/** Ce que Velyra fournit, et ce que personne ne peut garantir. Affiché tel quel dans l'application, le site et les conditions. */
export const ENGAGEMENTS = {
  fourni: ['Trois versions de chaque vidéo, prêtes à tourner', 'Un contrôle avant publication, d’après ce que les réseaux disent de leur algorithme', 'La mesure de chaque essai, comparée à votre niveau habituel', 'La suite à donner : refaire, corriger ou changer de sujet'],
  nonGaranti: ['Qu’une vidéo devienne virale', 'Un nombre d’abonnés ou de vues', 'L’accès à la monétisation ou un revenu'],
};
