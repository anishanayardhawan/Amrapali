import type { PriceBreakdown, PriceComponents } from '../types/catalogue';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

export function computePriceBreakdown(pricing: PriceComponents): PriceBreakdown {
  const subtotal =
    pricing.goldValue + pricing.gemstoneValue + pricing.craftsmanshipCharge;
  const gstAmount = Math.round(subtotal * 0.03);
  return {
    ...pricing,
    subtotal,
    gstAmount,
    total: subtotal + gstAmount,
  };
}
