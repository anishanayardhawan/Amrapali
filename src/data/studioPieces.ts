import type { GoldFinishPreset, StudioPiece } from '../types/studio';

export const GOLD_FINISH_PRESETS: Record<GoldFinishPreset['id'], GoldFinishPreset> = {
  antique: {
    id: 'antique',
    label: 'Antique 22K Matte Gold',
    shortLabel: 'Antique Matte',
    description: 'Hand-burnished Jaipur heirloom patina with warm satin micro-grain.',
    colorHex: '#C79B3B',
    emissiveHex: '#261804',
    emissiveIntensity: 0.08,
    metalness: 0.92,
    roughness: 0.34,
    clearcoat: 0.08,
  },
  bright: {
    id: 'bright',
    label: 'Bright 22K Heritage Gold',
    shortLabel: 'Bright 22K',
    description: 'Mirror-lapped ceremonial 916 gold highlighting high-relief kundan bevels.',
    colorHex: '#E5BA52',
    emissiveHex: '#2C1D04',
    emissiveIntensity: 0.06,
    metalness: 0.98,
    roughness: 0.16,
    clearcoat: 0.22,
  },
  geru: {
    id: 'geru',
    label: 'Geru Oxidised Gold',
    shortLabel: 'Geru Oxidised',
    description: 'Traditional red-earth geru recessed shadow finish inspired by Bikaneri & Jaipur temple craft.',
    colorHex: '#9A672C',
    emissiveHex: '#2C0E08',
    emissiveIntensity: 0.14,
    metalness: 0.85,
    roughness: 0.44,
    clearcoat: 0.04,
  },
};

export interface CompanionImagePiece {
  id: string;
  catalogueProductId: string;
  name: string;
  category: string;
  collection: string;
  imagePath: string;
  goldWeightGrams: number;
  summary: string;
}

export const COMPANION_IMAGE_PIECES: CompanionImagePiece[] = [
  {
    id: 'surya-meenakari-guluband',
    catalogueProductId: 'surya-meenakari-guluband',
    name: 'Surya Meenakari Guluband Choker',
    category: 'Meenakari',
    collection: 'Jaipur Durbar Enamels',
    imagePath: '/images/guluband-choker.jpg',
    goldWeightGrams: 68.4,
    summary:
      'Eleven-panel champlevé panchranga enamel choker with solar polki medallions and seed pearl fringe.',
  },
  {
    id: 'padmavati-jadau-hansli',
    catalogueProductId: 'padmavati-jadau-hansli',
    name: 'Padmavati Jadau Bridal Hansli',
    category: 'Jadau',
    collection: 'Tribal & Royal Heritage',
    imagePath: '/images/jadau-hansli.jpg',
    goldWeightGrams: 112.2,
    summary:
      'Sculptural geru-gold rigid torque set with carved Zambian emerald cabochon, rubies, and pearl clusters.',
  },
  {
    id: 'rajwada-satlada-bridal-haar',
    catalogueProductId: 'rajwada-satlada-bridal-haar',
    name: 'Rajwada Satlada Bridal Haar',
    category: 'Bridal',
    collection: 'Bridal Trousseau',
    imagePath: '/images/bridal-satlada.jpg',
    goldWeightGrams: 146.5,
    summary:
      'Ceremonial seven-tier bridal heirloom pairing kundan polki medallions with emerald and pearl strands.',
  },
];

export const HERO_STUDIO_PIECE: StudioPiece = {
  id: 'maharani-chandbali-haar',
  name: 'Maharani Chandbali Kundan Haar',
  collection: 'Royal Rajputana Archive',
  category: 'Kundan Polki',
  glbPath: '/models/maharani-chandbali-haar.glb',
  proceduralVariant: 'rani-haar',
  goldPurity: 'BIS 916 (22K)',
  goldWeightGrams: 84.6,
  summary:
    'Articulated 22K gold collar set with syndicate uncut polki diamonds, Zambian emerald cabochons, and hand-strung pearl drops.',
  callouts: [
    {
      id: '01',
      title: 'Syndicate Polki Collet',
      subtitle: '24K Kundan Foil',
      detail:
        'Uncut flat-table diamond polki sealed in hyper-pure 24K kundan gold foil without prongs.',
      layerRole: 'gemstone',
      anchor: [0, 0.56, 0.18],
      cameraPosition: [0.35, 1.35, 2.05],
      cameraTarget: [0, 0.68, 0.05],
    },
    {
      id: '02',
      title: 'Articulated 22K Chassis',
      subtitle: 'Hollow Ghaat Frame',
      detail:
        'Hand-soldered crescent ghaat links engineered to drape ergonomically across the collarbone.',
      layerRole: 'chassis',
      anchor: [-0.62, 0.92, -0.05],
      cameraPosition: [-1.45, 1.55, 2.15],
      cameraTarget: [-0.38, 0.92, 0],
    },
    {
      id: '03',
      title: 'Jaipur Meenakari Reverse',
      subtitle: 'Fired Champlevé Enamel',
      detail:
        'Emerald-green and crimson glass enamel fired at 850°C into the concealed reverse gold plates.',
      layerRole: 'enamel',
      anchor: [0.58, 0.88, -0.08],
      cameraPosition: [1.55, 1.48, -1.95],
      cameraTarget: [0.25, 0.85, -0.05],
    },
    {
      id: '04',
      title: 'Basra-Style Pearl Drops',
      subtitle: 'Hand-Knotted Fringe',
      detail:
        'Graduated natural-luster pearl drops suspended from 22K gold ghungroo caps with emerald beads.',
      layerRole: 'pearl',
      anchor: [0, 0.28, 0.22],
      cameraPosition: [0.15, 0.72, 1.85],
      cameraTarget: [0, 0.36, 0.12],
    },
  ],
};

export const STUDIO_PIECES: StudioPiece[] = [HERO_STUDIO_PIECE];
