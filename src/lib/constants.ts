import type { ViewType } from './store'

// ─── Sephirotic Tree Data ────────────────────────────────────────────────────

export interface Sephirah {
  id: string
  name: string
  hebrewName: string
  meaning: string
  godName: string
  archangel: string
  angelicOrder: string
  planet: string
  pillar: 'central' | 'left' | 'right'
  world: string
  color: string
  position: { x: number; y: number; z: number }
  bodyPart: string
  symbol: string
}

export const SEPHIROTH: Sephirah[] = [
  {
    id: 'kether',
    name: 'Kéther',
    hebrewName: 'כתר',
    meaning: 'La Couronne',
    godName: 'Ehiéh',
    archangel: 'Métatron',
    angelicOrder: 'Hayoth haKodesch (Séraphins)',
    planet: 'Reschith haGalgalim',
    pillar: 'central',
    world: 'Atsilouth',
    color: '#FFFFFF',
    position: { x: 0, y: 4.5, z: 0 },
    bodyPart: 'Tête',
    symbol: 'Baguette magique',
  },
  {
    id: 'hohmah',
    name: 'Hohmah',
    hebrewName: 'חכמה',
    meaning: 'La Sagesse',
    godName: 'Iah',
    archangel: 'Raziel',
    angelicOrder: 'Ophanim (Chérubins)',
    planet: 'Mazaloth (Uranus)',
    pillar: 'right',
    world: 'Atsilouth',
    color: '#8DA9C4',
    position: { x: 1.5, y: 3.5, z: 0 },
    bodyPart: 'Œil droit',
    symbol: 'Roue / Œil',
  },
  {
    id: 'binah',
    name: 'Binah',
    hebrewName: 'בינה',
    meaning: "L'Intelligence",
    godName: 'Jéhovah',
    archangel: 'Tsaphkiel',
    angelicOrder: 'Aralim (Trônes)',
    planet: 'Chabtaï (Saturne)',
    pillar: 'left',
    world: 'Atsilouth',
    color: '#3D3D6B',
    position: { x: -1.5, y: 3.5, z: 0 },
    bodyPart: 'Œil gauche',
    symbol: 'Squelette avec la faux',
  },
  {
    id: 'hessed',
    name: 'Hessed',
    hebrewName: 'חסד',
    meaning: 'La Grâce',
    godName: 'El',
    archangel: 'Tsadkiel',
    angelicOrder: 'Haschmalim (Dominations)',
    planet: 'Tsédek (Jupiter)',
    pillar: 'right',
    world: 'Briah',
    color: '#4A90D9',
    position: { x: 2.2, y: 2.2, z: 0 },
    bodyPart: 'Bras droit',
    symbol: 'Couronne / Tiare',
  },
  {
    id: 'gebourah',
    name: 'Gébourah',
    hebrewName: 'גבורה',
    meaning: 'La Force',
    godName: 'Elohim Gibor',
    archangel: 'Kamaël',
    angelicOrder: 'Séraphim (Puissances)',
    planet: 'Madim (Mars)',
    pillar: 'left',
    world: 'Briah',
    color: '#C41E3A',
    position: { x: -2.2, y: 2.2, z: 0 },
    bodyPart: 'Bras gauche',
    symbol: 'Épée',
  },
  {
    id: 'tiphreth',
    name: 'Tiphéreth',
    hebrewName: 'תפארת',
    meaning: 'La Beauté',
    godName: 'Eloha vaDaath',
    archangel: 'Mikhaël',
    angelicOrder: 'Malahim (Vertus)',
    planet: 'Chémesch (Soleil)',
    pillar: 'central',
    world: 'Briah',
    color: '#FADA5E',
    position: { x: 0, y: 2.0, z: 0 },
    bodyPart: 'Cœur / Plexus solaire',
    symbol: 'Panacée universelle',
  },
  {
    id: 'netsah',
    name: 'Netsah',
    hebrewName: 'נצח',
    meaning: 'La Victoire',
    godName: 'Jéhovah Tsébaoth',
    archangel: 'Haniel',
    angelicOrder: 'Elohim (Principautés)',
    planet: 'Noga (Vénus)',
    pillar: 'right',
    world: 'Iétsirah',
    color: '#50C878',
    position: { x: 1.5, y: 0.5, z: 0 },
    bodyPart: 'Jambe droite',
    symbol: 'Rose',
  },
  {
    id: 'hod',
    name: 'Hod',
    hebrewName: 'הוד',
    meaning: 'La Gloire',
    godName: 'Elohim Tsébaoth',
    archangel: 'Raphaël',
    angelicOrder: 'Bneï Elohim (Archanges)',
    planet: 'Kohave (Mercure)',
    pillar: 'left',
    world: 'Iétsirah',
    color: '#FF8C00',
    position: { x: -1.5, y: 0.5, z: 0 },
    bodyPart: 'Jambe gauche',
    symbol: 'Livre',
  },
  {
    id: 'iesod',
    name: 'Iésod',
    hebrewName: 'יסוד',
    meaning: 'Le Fondement',
    godName: 'Chadaï El Haï',
    archangel: 'Gabriel',
    angelicOrder: 'Kéroubim (Anges)',
    planet: 'Lévana (Lune)',
    pillar: 'central',
    world: 'Iétsirah',
    color: '#9370DB',
    position: { x: 0, y: -0.5, z: 0 },
    bodyPart: 'Sexe',
    symbol: 'Élixir de la vie immortelle',
  },
  {
    id: 'malhouth',
    name: 'Malhouth',
    hebrewName: 'מלכות',
    meaning: 'Le Royaume',
    godName: 'Adonaï Méleh',
    archangel: 'Ouriel / Sandalfon',
    angelicOrder: 'Ischim (Communion des Saints)',
    planet: 'Aretz (Terre)',
    pillar: 'central',
    world: 'Assiah',
    color: '#8B4513',
    position: { x: 0, y: -2.0, z: 0 },
    bodyPart: 'Pieds',
    symbol: 'Pierre philosophale',
  },
]

// Connections between sephiroth (paths)
export const SEPHIRAH_CONNECTIONS: [string, string][] = [
  ['kether', 'hohmah'],
  ['kether', 'binah'],
  ['kether', 'tiphreth'],
  ['hohmah', 'binah'],
  ['hohmah', 'hessed'],
  ['hohmah', 'tiphreth'],
  ['binah', 'gebourah'],
  ['binah', 'tiphreth'],
  ['hessed', 'tiphreth'],
  ['hessed', 'gebourah'],
  ['hessed', 'netsah'],
  ['gebourah', 'tiphreth'],
  ['gebourah', 'hod'],
  ['tiphreth', 'netsah'],
  ['tiphreth', 'hod'],
  ['tiphreth', 'iesod'],
  ['netsah', 'hod'],
  ['netsah', 'iesod'],
  ['hod', 'iesod'],
  ['iesod', 'malhouth'],
  ['netsah', 'malhouth'],
  ['hod', 'malhouth'],
]

// Daath (the hidden sephirah)
export const DAATH: Omit<Sephirah, 'position'> & { position: { x: number; y: number; z: number } } = {
  id: 'daath',
  name: 'Daath',
  hebrewName: 'דעת',
  meaning: 'Le Savoir',
  godName: 'Eloha vaDaath',
  archangel: 'Shékinah',
  angelicOrder: '—',
  planet: '—',
  pillar: 'central',
  world: 'Le Voile',
  color: '#A0A0A0',
  position: { x: 0, y: 2.8, z: 0 },
  bodyPart: 'Gorge',
  symbol: 'Miroir magique',
}

// ─── Four Worlds ─────────────────────────────────────────────────────────────

export const FOUR_WORLDS = [
  { name: 'Olam Atsilouth', meaning: 'Monde des émanations', sephiroth: ['Kéther', 'Hohmah', 'Binah'], soul: 'Neschamah (Esprit)' },
  { name: 'Olam Briah', meaning: 'Monde de la création', sephiroth: ['Hessed', 'Gébourah', 'Tiphéreth'], soul: 'Rouah (Intellect)' },
  { name: 'Olam Iétsirah', meaning: 'Monde de la formation', sephiroth: ['Netsah', 'Hod', 'Iésod'], soul: 'Néphesch (Cœur)' },
  { name: 'Olam Assiah', meaning: "Monde de l'action", sephiroth: ['Malhouth'], soul: 'Gouph (Corps)' },
]

// ─── Three Pillars ───────────────────────────────────────────────────────────

export const THREE_PILLARS = [
  { name: 'Yakîn', meaning: 'Clémence', side: 'Droit (droit)', sephiroth: ['Hohmah', 'Hessed', 'Netsah'], principle: 'Positif, actif, masculin' },
  { name: 'Boaz', meaning: 'Rigueur', side: 'Gauche (gauche)', sephiroth: ['Binah', 'Gébourah', 'Hod'], principle: 'Négatif, passif, féminin' },
  { name: 'Central', meaning: 'Équilibre', side: 'Central', sephiroth: ['Kéther', 'Daath', 'Tiphéreth', 'Iésod', 'Malhouth'], principle: 'Équilibre des deux principes' },
]

// ─── Level Thresholds ────────────────────────────────────────────────────────

export interface Level {
  name: string
  minPoints: number
  maxPoints: number
  icon: string
}

export const LEVELS: Level[] = [
  { name: 'Novice', minPoints: 0, maxPoints: 99, icon: '🌱' },
  { name: 'Disciple', minPoints: 100, maxPoints: 299, icon: '📖' },
  { name: 'Initié', minPoints: 300, maxPoints: 599, icon: '🕯️' },
  { name: 'Kabbaliste', minPoints: 600, maxPoints: 999, icon: '✡️' },
  { name: 'Sage', minPoints: 1000, maxPoints: 1999, icon: '🔮' },
  { name: 'Maître', minPoints: 2000, maxPoints: Infinity, icon: '👑' },
]

export function getLevelForPoints(points: number): Level {
  return LEVELS.find(l => points >= l.minPoints && points <= l.maxPoints) || LEVELS[0]
}

// ─── Badge Definitions ──────────────────────────────────────────────────────

export interface BadgeDef {
  id: string
  name: string
  description: string
  icon: string
}

// (loaded from badges.json at runtime, but we keep the type here)

// ─── Navigation Items ───────────────────────────────────────────────────────

export interface NavItem {
  id: ViewType
  label: string
  icon: string
  adminOnly?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: 'LayoutDashboard' },
  { id: 'reader', label: 'Lecteur', icon: 'BookOpen' },
  { id: 'learn', label: 'Apprentissage', icon: 'GraduationCap' },
  { id: 'tree3d', label: 'Arbre 3D', icon: 'TreePine' },
  { id: 'flashcards', label: 'Flashcards', icon: 'Layers' },
  { id: 'admin', label: 'Administration', icon: 'Settings', adminOnly: true },
]

// ─── Points Configuration ───────────────────────────────────────────────────

export const POINTS = {
  READ_CHAPTER: 20,
  QUIZ_CORRECT: 10,
  QUIZ_PERFECT: 25,
  FLASHCARD_REVIEW: 5,
  DAILY_LOGIN: 5,
  CHALLENGE_COMPLETE: 15,
}

// ─── App Constants ──────────────────────────────────────────────────────────

export const APP_NAME = "De l'Homme à Dieu"
export const APP_SUBTITLE = 'Plateforme d\'Apprentissage de la Kabbale'
export const DEFAULT_USER_EMAIL = 'etudiant@kabbale.fr'
