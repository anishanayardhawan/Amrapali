import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  LogIn,
  LogOut,
  MapPin,
  PackageCheck,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  ConsultationRecord,
  DeliveryProfile,
  OrderRecord,
  OrderStatus,
} from '../../types/commerce';
import { formatINR } from '../../utils/currency';

interface PatronPortalProps {
  isFirebaseConfigured: boolean;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  profile: DeliveryProfile;
  orders: OrderRecord[];
  consultations: ConsultationRecord[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (profile: DeliveryProfile) => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onCancelConsultation: (consultationId: string) => Promise<void>;
}

const ORDER_STAGES: Array<Exclude<OrderStatus, 'Cancelled'>> = [
  'Confirmed',
  'BIS Hallmark QA',
  'Insured Transit',
  'Delivered',
];

export function PatronPortal({
  isFirebaseConfigured,
  user,
  authLoading,
  authError,
  profile,
  orders,
  consultations,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onCancelOrder,
  onCancelConsultation,
}: PatronPortalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'consultations' | 'profile'>('orders');
  const [draftProfile, setDraftProfile] = useState<DeliveryProfile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setDraftProfile(profile);
  }, [profile]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setProfileSavedMsg(null);
    if (!/^[1-9][0-9]{5}$/.test(draftProfile.pincode.trim())) {
      setActionError('Please enter a valid 6-digit Indian PIN code (e.g. 302001).');
      return;
    }
    setSavingProfile(true);
    try {
      await onSaveProfile(draftProfile);
      setProfileSavedMsg('Delivery profile saved across devices.');
      window.setTimeout(() => setProfileSavedMsg(null), 3000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <section id="patron" className="border-t border-[#D4A64A]/20 bg-[#1B050B]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 space-y-8">
        {/* Header + Google Sign-In Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#D4A64A]/20 pb-6">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
              Patron Vault
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#FAF5EE] mt-1">
              Orders, Consultations &amp; Delivery Profile
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <>
                <div className="border border-[#D4A64A]/30 bg-[#2B0912] px-4 py-2 text-xs flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#D4A64A]" />
                  <span className="font-medium text-[#FAF5EE]">
                    {user.displayName || user.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 border border-[#D4A64A]/35 px-4 py-2 text-xs tracking-[0.14em] uppercase text-[#FAF5EE] hover:border-[#D4A64A] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-2.5 bg-[#D4A64A] text-[#1B050B] px-5 py-3 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#FAF5EE] cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google</span>
              </button>
            )}
          </div>
        </div>

        {!isFirebaseConfigured && (
          <div className="border border-[#D4A64A]/35 bg-[#2B0912] p-5 flex items-start gap-3 text-xs text-[#DECDB8]">
            <ShieldAlert className="w-4 h-4 text-[#D4A64A] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#FAF5EE]">
                Firebase Web Credentials Pending
              </p>
              <p className="mt-1">
                Populate <code className="font-mono-tabular">VITE_FIREBASE_*</code> in{' '}
                <code className="font-mono-tabular">.env</code> and deploy{' '}
                <code className="font-mono-tabular">firestore.rules</code> to activate cross-device
                Google Sign-In, order tracking, and saved consultations.
              </p>
            </div>
          </div>
        )}

        {(authError || actionError) && (
          <div className="border border-[#D4A64A] bg-[#3B0E1A] px-4 py-3 text-xs text-[#FAF5EE]">
            {authError || actionError}
          </div>
        )}

        {user ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`px-4 py-2.5 text-xs tracking-[0.14em] uppercase border cursor-pointer ${
                  activeTab === 'orders'
                    ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-semibold'
                    : 'bg-[#2B0912] text-[#DECDB8] border-[#D4A64A]/25 hover:border-[#D4A64A]'
                }`}
              >
                Order History ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('consultations')}
                className={`px-4 py-2.5 text-xs tracking-[0.14em] uppercase border cursor-pointer ${
                  activeTab === 'consultations'
                    ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-semibold'
                    : 'bg-[#2B0912] text-[#DECDB8] border-[#D4A64A]/25 hover:border-[#D4A64A]'
                }`}
              >
                Showroom Consultations ({consultations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`px-4 py-2.5 text-xs tracking-[0.14em] uppercase border cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-semibold'
                    : 'bg-[#2B0912] text-[#DECDB8] border-[#D4A64A]/25 hover:border-[#D4A64A]'
                }`}
              >
                Delivery Profile
              </button>
            </div>

            {activeTab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="border border-[#D4A64A]/20 bg-[#2B0912] p-8 text-center text-sm text-[#DECDB8]">
                    No insured orders found for this patron account yet.
                  </div>
                ) : (
                  orders.map((order) => {
                    const isCancelled = order.status === 'Cancelled';
                    const canCancel =
                      order.status === 'Confirmed' || order.status === 'BIS Hallmark QA';
                    const activeStageIndex = ORDER_STAGES.indexOf(
                      order.status as Exclude<OrderStatus, 'Cancelled'>,
                    );

                    return (
                      <article
                        key={order.id}
                        className="border border-[#D4A64A]/25 bg-[#2B0912] p-6 space-y-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4A64A]/15 pb-4">
                          <div>
                            <p className="font-mono-tabular text-xs text-[#D4A64A] font-semibold">
                              Order #{order.orderNumber}
                            </p>
                            <p className="text-xs text-[#B59E8C] mt-0.5">
                              {new Date(order.createdAtIso).toLocaleString('en-IN')} ·{' '}
                              {order.paymentMethod}
                            </p>
                          </div>

                          <div className="flex items-center gap-4">
                            <span className="font-mono-tabular text-base font-semibold text-[#FAF5EE]">
                              {formatINR(order.totalAmount)}
                            </span>
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => onCancelOrder(order.id)}
                                className="inline-flex items-center gap-1.5 border border-[#D4A64A]/45 px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase text-[#FAF5EE] hover:bg-[#D4A64A] hover:text-[#1B050B] transition-colors cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Cancel Pre-Dispatch</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {isCancelled ? (
                          <div className="border border-[#D4A64A]/35 bg-[#3B0E1A] px-4 py-3 text-xs text-[#FAF5EE] font-medium">
                            Order Cancelled Prior to Dispatch
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {ORDER_STAGES.map((stage, idx) => {
                              const reached = idx <= activeStageIndex;
                              return (
                                <div
                                  key={stage}
                                  className={`p-3 border text-xs ${
                                    reached
                                      ? 'border-[#D4A64A] bg-[#3B0E1A] text-[#FAF5EE] font-semibold'
                                      : 'border-[#D4A64A]/15 bg-[#1B050B] text-[#B59E8C]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-mono-tabular text-[10px] text-[#D4A64A]">
                                      0{idx + 1}
                                    </span>
                                    {reached && <PackageCheck className="w-3.5 h-3.5 text-[#D4A64A]" />}
                                  </div>
                                  <p>{stage}</p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="space-y-1.5 text-xs text-[#DECDB8]">
                          {order.items.map((item) => (
                            <div
                              key={item.key}
                              className="flex justify-between py-1 border-b border-[#D4A64A]/10 last:border-none"
                            >
                              <span>
                                {item.quantity} × {item.name} ({item.doriLength})
                              </span>
                              <span className="font-mono-tabular text-[#FAF5EE]">
                                {formatINR(item.unitTotal * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'consultations' && (
              <div className="space-y-4">
                {consultations.length === 0 ? (
                  <div className="border border-[#D4A64A]/20 bg-[#2B0912] p-8 text-center space-y-2">
                    <p className="text-sm text-[#DECDB8]">
                      No private C-Scheme showroom appointments scheduled yet.
                    </p>
                    <a
                      href="#showroom"
                      className="inline-block text-xs tracking-[0.14em] uppercase text-[#D4A64A] underline underline-offset-4"
                    >
                      Book Private Salon Viewing
                    </a>
                  </div>
                ) : (
                  consultations.map((c) => (
                    <article
                      key={c.id}
                      className="border border-[#D4A64A]/25 bg-[#2B0912] p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#D4A64A] font-semibold uppercase tracking-[0.14em]">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{c.interest}</span>
                          <span className="text-[#FAF5EE]/30">·</span>
                          <span className="text-[#FAF5EE]">{c.status}</span>
                        </div>
                        <p className="font-display text-xl text-[#FAF5EE]">
                          {c.preferredDate} · {c.timeSlot}
                        </p>
                        <p className="text-xs text-[#DECDB8]">
                          {c.patronName} ({c.guestCount}{' '}
                          {c.guestCount === 1 ? 'Guest' : 'Guests'}) · {c.phone}
                        </p>
                      </div>
                      {c.status === 'Requested' && (
                        <button
                          type="button"
                          onClick={() => onCancelConsultation(c.id)}
                          className="border border-[#D4A64A]/40 px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase text-[#FAF5EE] hover:bg-[#D4A64A] hover:text-[#1B050B] cursor-pointer"
                        >
                          Cancel Appointment
                        </button>
                      )}
                    </article>
                  ))
                )}
              </div>
            )}

            {activeTab === 'profile' && (
              <form
                onSubmit={handleProfileSubmit}
                className="border border-[#D4A64A]/25 bg-[#2B0912] p-6 space-y-4 max-w-2xl"
              >
                <div className="flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-semibold text-[#D4A64A]">
                  <MapPin className="w-4 h-4" />
                  <span>Insured Delivery Vault Address</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Full Name</span>
                    <input
                      type="text"
                      required
                      value={draftProfile.fullName}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, fullName: e.target.value })
                      }
                      className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Phone (+91)</span>
                    <input
                      type="tel"
                      required
                      value={draftProfile.phone}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, phone: e.target.value })
                      }
                      className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#DECDB8]">Street Address</span>
                  <input
                    type="text"
                    required
                    value={draftProfile.addressLine1}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, addressLine1: e.target.value })
                    }
                    className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">City</span>
                    <input
                      type="text"
                      required
                      value={draftProfile.city}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, city: e.target.value })
                      }
                      className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">State</span>
                    <input
                      type="text"
                      required
                      value={draftProfile.state}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, state: e.target.value })
                      }
                      className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">PIN Code</span>
                    <input
                      type="text"
                      required
                      value={draftProfile.pincode}
                      onChange={(e) =>
                        setDraftProfile({ ...draftProfile, pincode: e.target.value })
                      }
                      className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-3 py-2.5 font-mono-tabular text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="bg-[#D4A64A] text-[#1B050B] px-5 py-3 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#FAF5EE] cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save Delivery Profile'}
                  </button>
                  {profileSavedMsg && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#D4A64A] font-medium">
                      <Check className="w-4 h-4" />
                      <span>{profileSavedMsg}</span>
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="border border-[#D4A64A]/20 bg-[#2B0912] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-2xl text-[#FAF5EE]">
                Sign in with Google to view cross-device orders &amp; consultations
              </p>
              <p className="text-xs text-[#DECDB8]">
                Order histories, delivery profiles, and private salon bookings are owner-isolated
                under <code className="font-mono-tabular">firestore.rules</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 bg-[#14452F] text-[#FAF5EE] border border-[#D4A64A]/40 px-5 py-3 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#D4A64A] hover:text-[#1B050B] shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Google Sign-In</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
