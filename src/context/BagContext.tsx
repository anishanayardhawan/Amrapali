import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CatalogueProduct, ReshamDoriLength } from '../types/catalogue';
import type { BagItem, ShippingMethodId } from '../types/commerce';
import type { GoldFinishId } from '../types/studio';
import { computePriceBreakdown } from '../utils/currency';

const BAG_STORAGE_KEY = 'amrapali_jaipur_bag_v1';
export const COMPLIMENTARY_ARMORED_THRESHOLD = 500000;

export interface ShippingOption {
  id: ShippingMethodId;
  label: string;
  eta: string;
  description: string;
  computeFee: (merchandiseSubtotal: number) => number;
}

export const SHIPPING_OPTIONS: ShippingOption[] = [
  {
    id: 'armored-courier',
    label: 'Insured Armored Courier',
    eta: '3–5 Business Days',
    description: 'Complimentary on orders ≥ ₹5,00,000; ₹4,500 otherwise. Tamper-evident GPS vault transit.',
    computeFee: (subtotal) => (subtotal >= COMPLIMENTARY_ARMORED_THRESHOLD ? 0 : 4500),
  },
  {
    id: 'air-vault',
    label: 'Express Insured Air Vault',
    eta: '24–48 Hours (Metro)',
    description: 'Priority bonded air-vault dispatch with dual-signature handover.',
    computeFee: () => 7500,
  },
  {
    id: 'jaipur-salon',
    label: 'Jaipur Salon Pickup',
    eta: 'Ready in 24 Hours (Mon–Sat)',
    description: 'Collect in person at Amrapali Corporate Office, K-14, Ashok Marg, C-Scheme, Jaipur.',
    computeFee: () => 0,
  },
];

interface BagContextValue {
  items: BagItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  totalQuantity: number;
  merchandiseSubtotal: number;
  shippingMethod: ShippingMethodId;
  setShippingMethod: (method: ShippingMethodId) => void;
  shippingFee: number;
  grandTotal: number;
  addItem: (
    product: CatalogueProduct,
    goldFinish: GoldFinishId,
    doriLength: ReshamDoriLength,
  ) => void;
  updateQuantity: (itemKey: string, nextQty: number) => void;
  removeItem: (itemKey: string) => void;
  clearBag: () => void;
}

const BagContext = createContext<BagContextValue | null>(null);

function loadStoredBag(): BagItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>(() => loadStoredBag());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethodId>('armored-courier');

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback(
    (
      product: CatalogueProduct,
      goldFinish: GoldFinishId,
      doriLength: ReshamDoriLength,
    ) => {
      const breakdown = computePriceBreakdown(product.pricing);
      const itemKey = `${product.id}__${goldFinish}__${doriLength}`;

      setItems((prev) => {
        const existing = prev.find((i) => i.key === itemKey);
        if (existing) {
          return prev.map((i) =>
            i.key === itemKey ? { ...i, quantity: i.quantity + 1 } : i,
          );
        }
        return [
          ...prev,
          {
            key: itemKey,
            productId: product.id,
            sku: product.sku,
            name: product.name,
            category: product.category,
            motif: product.motif,
            goldFinish,
            doriLength,
            goldWeightGrams: product.goldWeightGrams,
            unitTotal: breakdown.total,
            quantity: 1,
          },
        ];
      });
    },
    [],
  );

  const updateQuantity = useCallback((itemKey: string, nextQty: number) => {
    setItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((item) => item.key !== itemKey);
      }
      return prev.map((item) =>
        item.key === itemKey ? { ...item, quantity: Math.min(nextQty, 10) } : item,
      );
    });
  }, []);

  const removeItem = useCallback((itemKey: string) => {
    setItems((prev) => prev.filter((item) => item.key !== itemKey));
  }, []);

  const clearBag = useCallback(() => {
    setItems([]);
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items],
  );

  const merchandiseSubtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.unitTotal * item.quantity, 0),
    [items],
  );

  const shippingFee = useMemo(() => {
    if (items.length === 0) return 0;
    const option =
      SHIPPING_OPTIONS.find((opt) => opt.id === shippingMethod) ?? SHIPPING_OPTIONS[0];
    return option.computeFee(merchandiseSubtotal);
  }, [items.length, shippingMethod, merchandiseSubtotal]);

  const grandTotal = merchandiseSubtotal + shippingFee;

  const value = useMemo<BagContextValue>(
    () => ({
      items,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      totalQuantity,
      merchandiseSubtotal,
      shippingMethod,
      setShippingMethod,
      shippingFee,
      grandTotal,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
    }),
    [
      items,
      isDrawerOpen,
      totalQuantity,
      merchandiseSubtotal,
      shippingMethod,
      shippingFee,
      grandTotal,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
    ],
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error('useBag must be used inside BagProvider');
  }
  return ctx;
}
