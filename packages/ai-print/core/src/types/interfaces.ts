export interface FileMetadata {
  dpi?: number;
  colorSpace?: string;
  width?: number;
  height?: number;
}

export interface PricingModifiers {
  urgentMultiplier?: number;
  outputCountFactor?: number;
  hqDownloadFee?: number;
}

export interface PriceCalculation {
  basePrice: number;
  modifiers: PricingModifiers;
  totalPrice: number;
  currency: 'IRR' | 'TOMAN';
}
