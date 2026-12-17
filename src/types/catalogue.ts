import type { GoldFinishId } from './studio';

export type CatalogueCategory =
  | 'All'
  | 'Kundan Polki'
  | 'Meenakari'
  | 'Jadau'
  | 'Earrings'
  | 'Bridal';

export type ReshamDoriLength =
  | '16" Close Collar (Standard)'
  | '18" Classic Princess Drape'
  | '22" Rani Haar Drop'
  | '26" Ceremonial Bridal Length'
  | 'Screw-Back Post + Sahara Chain';

export interface PriceComponents {
  goldValue: number;
  gemstoneValue: number;
  craftsmanshipCharge: number;
}

export interface PriceBreakdown extends PriceComponents {
  subtotal: number;
  gstAmount: number;
  total: number;
}

export type PieceMotif =
  | 'chandbali-haar'
  | 'guluband-choker'
  | 'jadau-hansli'
  | 'polki-jhumka'
  | 'bridal-satlada'
  | 'meenakari-chandbali';

export interface CatalogueProduct {
  id: string;
  sku: string;
  name: string;
  category: Exclude<CatalogueCategory, 'All'>;
  collection: string;
  studioPieceId: string;
  is3DHero?: boolean;
  imagePath?: string;
  motif: PieceMotif;
  purity: string;
  goldWeightGrams: number;
  gemstoneCarats: number;
  gemstoneSummary: string;
  defaultFinish: GoldFinishId;
  availableDoriLengths: ReshamDoriLength[];
  defaultDoriLength: ReshamDoriLength;
  pricing: PriceComponents;
  description: string;
  craftOrigin: string;
  careGuide: string[];
}
