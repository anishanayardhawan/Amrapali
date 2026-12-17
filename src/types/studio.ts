export type GoldFinishId = 'antique' | 'bright' | 'geru';

export interface GoldFinishPreset {
  id: GoldFinishId;
  label: string;
  shortLabel: string;
  description: string;
  colorHex: string;
  emissiveHex: string;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

export type LayerRole = 'chassis' | 'setting' | 'gemstone' | 'pearl' | 'enamel';

export interface StudioCallout {
  id: '01' | '02' | '03' | '04';
  title: string;
  subtitle: string;
  detail: string;
  layerRole: LayerRole;
  /** Anchor in normalized model space (relative to model center after normalization) */
  anchor: [number, number, number];
  /** Camera position in world space when this callout is focused */
  cameraPosition: [number, number, number];
  /** OrbitControls target in world space */
  cameraTarget: [number, number, number];
}

export type ProceduralVariant = 'rani-haar' | 'guluband-choker' | 'jadau-hansli';

export interface StudioPiece {
  id: string;
  name: string;
  collection: string;
  category: 'Kundan Polki' | 'Meenakari' | 'Jadau' | 'Bridal';
  glbPath: string;
  proceduralVariant: ProceduralVariant;
  goldPurity: string;
  goldWeightGrams: number;
  summary: string;
  callouts: [StudioCallout, StudioCallout, StudioCallout, StudioCallout];
}

export interface LayerAnatomyCounts {
  chassis: number;
  setting: number;
  gemstone: number;
  pearl: number;
  enamel: number;
}

export type ModelSourceMode = 'glb' | 'procedural-fallback';
