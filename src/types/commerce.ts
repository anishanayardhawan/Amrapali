import type { PieceMotif, ReshamDoriLength } from './catalogue';
import type { GoldFinishId } from './studio';

export interface BagItem {
  key: string;
  productId: string;
  sku: string;
  name: string;
  category: string;
  motif: PieceMotif;
  goldFinish: GoldFinishId;
  doriLength: ReshamDoriLength;
  goldWeightGrams: number;
  unitTotal: number;
  quantity: number;
}

export type ShippingMethodId = 'armored-courier' | 'air-vault' | 'jaipur-salon';

export type PaymentMethodId = 'Card Escrow' | 'RTGS / Wire' | 'Verified COD';

export type OrderStatus =
  | 'Confirmed'
  | 'BIS Hallmark QA'
  | 'Insured Transit'
  | 'Delivered'
  | 'Cancelled';

export interface DeliveryProfile {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  items: BagItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  shippingMethod: ShippingMethodId;
  paymentMethod: PaymentMethodId;
  deliveryAddress: DeliveryProfile;
  status: OrderStatus;
  createdAtIso: string;
  cancelledAtIso?: string;
}

export type ConsultationInterest =
  | 'Bridal Trousseau'
  | 'Kundan Polki'
  | 'Meenakari'
  | 'Jadau'
  | 'Bespoke Heirloom';

export interface ConsultationRecord {
  id: string;
  userId: string;
  patronName: string;
  email: string;
  phone: string;
  preferredDate: string;
  timeSlot: string;
  interest: ConsultationInterest;
  guestCount: number;
  notes: string;
  status: 'Requested' | 'Confirmed' | 'Cancelled';
  createdAtIso: string;
}
