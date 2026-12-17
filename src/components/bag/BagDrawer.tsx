import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  COMPLIMENTARY_ARMORED_THRESHOLD,
  SHIPPING_OPTIONS,
  useBag,
} from '../../context/BagContext';
import { GOLD_FINISH_PRESETS } from '../../data/studioPieces';
import type { PlaceOrderInput } from '../../hooks/usePatronFirebase';
import type { DeliveryProfile, PaymentMethodId } from '../../types/commerce';
import { formatINR } from '../../utils/currency';

interface BagDrawerProps {
  user: User | null;
  isFirebaseConfigured: boolean;
  savedProfile: DeliveryProfile;
  onSignIn: () => Promise<void>;
  onPlaceOrder: (input: PlaceOrderInput) => Promise<string>;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethodId;
  label: string;
  detail: string;
}> = [
  {
    id: 'Card Escrow',
    label: 'Card Escrow',
    detail: '3D-Secure high-limit escrow authorization; settled upon BIS QA.',
  },
  {
    id: 'RTGS / Wire',
    label: 'RTGS / Wire',
    detail: 'Direct Jaipur treasury settlement with pro-forma GST invoice.',
  },
  {
    id: 'Verified COD',
    label: 'Verified COD',
    detail: 'Available on select metro armored deliveries with KYC verification.',
  },
];

export function BagDrawer({
  user,
  isFirebaseConfigured,
  savedProfile,
  onSignIn,
  onPlaceOrder,
}: BagDrawerProps) {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    totalQuantity,
    merchandiseSubtotal,
    shippingMethod,
    setShippingMethod,
    shippingFee,
    grandTotal,
    updateQuantity,
    removeItem,
    clearBag,
  } = useBag();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('Card Escrow');
  const [address, setAddress] = useState<DeliveryProfile>(savedProfile);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrderNo, setConfirmedOrderNo] = useState<string | null>(null);

  useEffect(() => {
    setAddress(savedProfile);
  }, [savedProfile]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const remainingForFreeArmored = Math.max(
    0,
    COMPLIMENTARY_ARMORED_THRESHOLD - merchandiseSubtotal,
  );

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) return;

    if (!user) {
      setErrorMsg('Sign in with Google below to register your insured order.');
      return;
    }

    if (address.fullName.trim().length < 2 || address.phone.trim().length < 8) {
      setErrorMsg('Please enter a valid recipient name and phone number.');
      return;
    }
    if (
      shippingMethod !== 'jaipur-salon' &&
      (address.addressLine1.trim().length < 5 || !/^[1-9][0-9]{5}$/.test(address.pincode.trim()))
    ) {
      setErrorMsg('Please provide a full delivery street address and valid 6-digit Indian PIN code.');
      return;
    }

    setSubmitting(true);
    try {
      const sanitizedAddress: DeliveryProfile = {
        fullName: address.fullName.trim(),
        email: (address.email || user.email || '').trim(),
        phone: address.phone.trim(),
        addressLine1:
          shippingMethod === 'jaipur-salon' && address.addressLine1.trim().length < 5
            ? 'Jaipur Salon Pickup — K-14 Ashok Marg, C-Scheme'
            : address.addressLine1.trim(),
        city: address.city.trim() || 'Jaipur',
        state: address.state.trim() || 'Rajasthan',
        pincode: /^[1-9][0-9]{5}$/.test(address.pincode.trim())
          ? address.pincode.trim()
          : '302001',
      };

      const orderNo = await onPlaceOrder({
        items,
        subtotal: merchandiseSubtotal,
        shippingFee,
        shippingMethod,
        paymentMethod,
        deliveryAddress: sanitizedAddress,
      });
      clearBag();
      setConfirmedOrderNo(orderNo);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100307]/80 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Insured Shopping Bag and Checkout"
      onClick={closeDrawer}
    >
      <div
        className="w-full max-w-xl bg-[#2B0912] text-[#FAF5EE] h-full border-l border-[#D4A64A]/40 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D4A64A]/25 flex items-center justify-between bg-[#1B050B]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#D4A64A]" />
            <h2 className="font-display text-2xl font-medium text-[#FAF5EE]">
              Insured Bag ({totalQuantity})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="p-2 border border-[#D4A64A]/30 text-[#FAF5EE] hover:border-[#D4A64A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrderNo ? (
            <div className="border border-[#1E6B48] bg-[#1B050B] p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-[#D4A64A]">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-xs tracking-[0.18em] uppercase font-semibold">
                  Insured Order Confirmed
                </span>
              </div>
              <h3 className="font-display text-3xl text-[#FAF5EE]">
                Order #{confirmedOrderNo}
              </h3>
              <p className="text-sm text-[#DECDB8] leading-relaxed">
                Your piece is queued for BIS 916 Hallmark QA at our C-Scheme Jaipur atelier. Track
                live dispatch milestones or manage pre-dispatch cancellation in the Patron Portal.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#patron"
                  onClick={() => {
                    setConfirmedOrderNo(null);
                    closeDrawer();
                  }}
                  className="bg-[#D4A64A] text-[#1B050B] px-5 py-3 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#FAF5EE]"
                >
                  Track Order in Patron Portal
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmedOrderNo(null)}
                  className="border border-[#D4A64A]/40 px-4 py-3 text-xs tracking-[0.14em] uppercase text-[#FAF5EE] cursor-pointer"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="border border-[#D4A64A]/25 bg-[#1B050B] p-8 text-center space-y-3">
              <p className="font-display text-2xl text-[#FAF5EE]">
                Your insured jewellery bag is empty
              </p>
              <p className="text-xs text-[#DECDB8] leading-relaxed">
                Explore the Heritage Catalogue to select a 22K finish and resham dori length.
              </p>
              <a
                href="#catalogue"
                onClick={closeDrawer}
                className="inline-block bg-[#D4A64A] text-[#1B050B] px-5 py-3 text-xs tracking-[0.16em] uppercase font-semibold"
              >
                Explore Heritage Catalogue
              </a>
            </div>
          ) : (
            <form id="amrapali-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-6">
              <div className="border border-[#D4A64A]/30 bg-[#1B050B] px-4 py-3 text-xs text-[#DECDB8] flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#D4A64A] shrink-0" />
                {remainingForFreeArmored === 0 ? (
                  <span>
                    Eligible for <strong className="text-[#FAF5EE]">Complimentary Insured Armored Courier</strong> (orders ≥ ₹5,00,000).
                  </span>
                ) : (
                  <span>
                    Add <span className="font-mono-tabular font-semibold text-[#D4A64A]">{formatINR(remainingForFreeArmored)}</span> more for complimentary Insured Armored Courier.
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="border border-[#D4A64A]/25 bg-[#1B050B] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono-tabular text-[11px] text-[#B59E8C]">
                          {item.sku} · {item.goldWeightGrams.toFixed(1)} g
                        </p>
                        <h3 className="font-display text-xl font-medium text-[#FAF5EE]">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#DECDB8] mt-0.5">
                          {GOLD_FINISH_PRESETS[item.goldFinish].shortLabel} · {item.doriLength}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#B59E8C] hover:text-[#D4A64A] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#D4A64A]/15">
                      <div className="inline-flex items-center border border-[#D4A64A]/30">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="px-2.5 py-1.5 hover:bg-[#3B0E1A] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 py-1 font-mono-tabular text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="px-2.5 py-1.5 hover:bg-[#3B0E1A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-mono-tabular text-sm font-semibold text-[#D4A64A]">
                        {formatINR(item.unitTotal * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs tracking-[0.16em] uppercase font-semibold text-[#FAF5EE] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#D4A64A]" />
                  <span>Insured Logistics &amp; Vault Handover</span>
                </p>
                <div className="space-y-2">
                  {SHIPPING_OPTIONS.map((opt) => {
                    const fee = opt.computeFee(merchandiseSubtotal);
                    const selected = shippingMethod === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`block border p-3.5 cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#D4A64A] bg-[#3B0E1A]'
                            : 'border-[#D4A64A]/20 bg-[#1B050B] hover:border-[#D4A64A]/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="shippingMethod"
                              checked={selected}
                              onChange={() => setShippingMethod(opt.id)}
                              className="mt-1 accent-[#D4A64A]"
                            />
                            <div>
                              <p className="text-xs font-semibold text-[#FAF5EE]">
                                {opt.label}{' '}
                                <span className="font-normal text-[#B59E8C]">· {opt.eta}</span>
                              </p>
                              <p className="text-[11px] text-[#DECDB8] mt-0.5">
                                {opt.description}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono-tabular text-xs font-semibold text-[#D4A64A] shrink-0">
                            {fee === 0 ? 'Complimentary' : formatINR(fee)}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs tracking-[0.16em] uppercase font-semibold text-[#FAF5EE] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#D4A64A]" />
                  <span>Settlement Instrument</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const selected = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`p-3 border text-left cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#D4A64A] bg-[#3B0E1A]'
                            : 'border-[#D4A64A]/20 bg-[#1B050B] hover:border-[#D4A64A]/60'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#FAF5EE]">{opt.label}</p>
                        <p className="text-[10px] text-[#B59E8C] mt-1 leading-snug">
                          {opt.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-[#D4A64A]/20 pt-4">
                <p className="text-xs tracking-[0.16em] uppercase font-semibold text-[#FAF5EE]">
                  Recipient &amp; Insured Delivery Address
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input
                    type="text"
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    placeholder="Full Recipient Name"
                    className="bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                  />
                  <input
                    type="tel"
                    required
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    placeholder="Mobile (+91 98...)"
                    className="bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                  />
                </div>
                {shippingMethod !== 'jaipur-salon' && (
                  <>
                    <input
                      type="text"
                      required
                      value={address.addressLine1}
                      onChange={(e) =>
                        setAddress({ ...address, addressLine1: e.target.value })
                      }
                      placeholder="Street Address, Bungalow / Apartment"
                      className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-xs text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                    />
                    <div className="grid grid-cols-3 gap-2.5 text-xs">
                      <input
                        type="text"
                        required
                        value={address.city}
                        onChange={(e) => setAddress({ ...address, city: e.target.value })}
                        placeholder="City"
                        className="bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                      />
                      <input
                        type="text"
                        required
                        value={address.state}
                        onChange={(e) => setAddress({ ...address, state: e.target.value })}
                        placeholder="State"
                        className="bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                      />
                      <input
                        type="text"
                        required
                        value={address.pincode}
                        onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                        placeholder="PIN (e.g. 302001)"
                        className="bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 font-mono-tabular text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                      />
                    </div>
                  </>
                )}
              </div>

              {errorMsg && (
                <div className="border border-[#D4A64A] bg-[#3B0E1A] px-4 py-3 text-xs text-[#FAF5EE]">
                  {errorMsg}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {items.length > 0 && !confirmedOrderNo && (
          <div className="border-t border-[#D4A64A]/25 bg-[#1B050B] px-6 py-4 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#DECDB8]">
                <span>Merchandise (Incl. 3% GST)</span>
                <span className="font-mono-tabular">{formatINR(merchandiseSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#DECDB8]">
                <span>Insured Transit &amp; Vault</span>
                <span className="font-mono-tabular">
                  {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#FAF5EE] pt-1.5 border-t border-[#D4A64A]/15">
                <span>Payable Total</span>
                <span className="font-mono-tabular text-base text-[#D4A64A]">
                  {formatINR(grandTotal)}
                </span>
              </div>
            </div>

            {!user ? (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A64A] text-[#1B050B] py-3.5 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#FAF5EE] cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {isFirebaseConfigured
                    ? 'Sign In with Google to Checkout'
                    : 'Configure Firebase in .env to Sign In'}
                </span>
              </button>
            ) : (
              <button
                type="submit"
                form="amrapali-checkout-form"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#14452F] text-[#FAF5EE] border border-[#D4A64A]/40 py-3.5 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#D4A64A] hover:text-[#1B050B] disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting ? 'Confirming Insured Order...' : `Confirm ${paymentMethod} Order`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
