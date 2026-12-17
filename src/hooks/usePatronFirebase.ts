import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleAuthProvider,
  isFirebaseConfigured,
} from '../lib/firebase';
import type {
  BagItem,
  ConsultationInterest,
  ConsultationRecord,
  DeliveryProfile,
  OrderRecord,
  PaymentMethodId,
  ShippingMethodId,
} from '../types/commerce';

export interface PlaceOrderInput {
  items: BagItem[];
  subtotal: number;
  shippingFee: number;
  shippingMethod: ShippingMethodId;
  paymentMethod: PaymentMethodId;
  deliveryAddress: DeliveryProfile;
}

export interface BookConsultationInput {
  patronName: string;
  email: string;
  phone: string;
  preferredDate: string;
  timeSlot: string;
  interest: ConsultationInterest;
  guestCount: number;
  notes: string;
}

function timestampToIso(value: unknown, fallback?: string): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return fallback ?? new Date().toISOString();
}

export function usePatronFirebase() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<DeliveryProfile>({
    fullName: '',
    email: '',
    phone: '',
    addressLine1: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302001',
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (firebaseUser) {
        setProfile((prev) => ({
          ...prev,
          fullName: prev.fullName || firebaseUser.displayName || '',
          email: prev.email || firebaseUser.email || '',
        }));
      }
    });

    return () => unsubscribe();
  }, []);

  // Load delivery profile + subscribe to owner-isolated orders and consultations
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) {
      setOrders([]);
      setConsultations([]);
      return;
    }

    let cancelled = false;
    const profileRef = doc(db, 'users', user.uid);
    getDoc(profileRef)
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        const data = snap.data() as Partial<DeliveryProfile>;
        setProfile({
          fullName: data.fullName ?? user.displayName ?? '',
          email: data.email ?? user.email ?? '',
          phone: data.phone ?? '',
          addressLine1: data.addressLine1 ?? '',
          city: data.city ?? 'Jaipur',
          state: data.state ?? 'Rajasthan',
          pincode: data.pincode ?? '302001',
        });
      })
      .catch(() => {
        // Ignore transient profile read failures
      });

    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    );
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const mapped: OrderRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            orderNumber: String(d.orderNumber ?? docSnap.id.slice(0, 8).toUpperCase()),
            userId: String(d.userId),
            items: Array.isArray(d.items) ? (d.items as BagItem[]) : [],
            subtotal: Number(d.subtotal ?? 0),
            shippingFee: Number(d.shippingFee ?? 0),
            totalAmount: Number(d.totalAmount ?? 0),
            shippingMethod: d.shippingMethod as ShippingMethodId,
            paymentMethod: d.paymentMethod as PaymentMethodId,
            deliveryAddress: d.deliveryAddress as DeliveryProfile,
            status: d.status,
            createdAtIso: timestampToIso(d.createdAt, d.createdAtIso),
            cancelledAtIso: d.cancelledAt ? timestampToIso(d.cancelledAt) : undefined,
          };
        });
        setOrders(mapped);
      },
      (err) => {
        setAuthError(err.message);
      },
    );

    const consultQuery = query(
      collection(db, 'consultations'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    );
    const unsubConsultations = onSnapshot(
      consultQuery,
      (snapshot) => {
        const mapped: ConsultationRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId),
            patronName: String(d.patronName ?? ''),
            email: String(d.email ?? ''),
            phone: String(d.phone ?? ''),
            preferredDate: String(d.preferredDate ?? ''),
            timeSlot: String(d.timeSlot ?? ''),
            interest: d.interest as ConsultationInterest,
            guestCount: Number(d.guestCount ?? 1),
            notes: String(d.notes ?? ''),
            status: d.status ?? 'Requested',
            createdAtIso: timestampToIso(d.createdAt, d.createdAtIso),
          };
        });
        setConsultations(mapped);
      },
      (err) => {
        setAuthError(err.message);
      },
    );

    return () => {
      cancelled = true;
      unsubOrders();
      unsubConsultations();
    };
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'Firebase keys are not configured in .env yet. Add VITE_FIREBASE_* values to enable Google Sign-In.',
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  }, []);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
  }, []);

  const saveDeliveryProfile = useCallback(
    async (nextProfile: DeliveryProfile) => {
      if (!isFirebaseConfigured || !db || !user) {
        throw new Error('Sign in with Google to save your cross-device delivery profile.');
      }
      const cleanProfile: DeliveryProfile = {
        fullName: nextProfile.fullName.trim(),
        email: (nextProfile.email || user.email || '').trim(),
        phone: nextProfile.phone.trim(),
        addressLine1: nextProfile.addressLine1.trim(),
        city: nextProfile.city.trim(),
        state: nextProfile.state.trim(),
        pincode: nextProfile.pincode.trim(),
      };
      await setDoc(doc(db, 'users', user.uid), {
        ...cleanProfile,
        updatedAt: serverTimestamp(),
      });
      setProfile(cleanProfile);
    },
    [user],
  );

  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<string> => {
      if (!isFirebaseConfigured || !db || !user) {
        throw new Error('Please sign in with Google before placing an insured order.');
      }
      const orderNumber = `AMP-${Date.now().toString().slice(-6)}`;
      const docRef = await addDoc(collection(db, 'orders'), {
        orderNumber,
        userId: user.uid,
        items: input.items,
        subtotal: input.subtotal,
        shippingFee: input.shippingFee,
        totalAmount: input.subtotal + input.shippingFee,
        shippingMethod: input.shippingMethod,
        paymentMethod: input.paymentMethod,
        deliveryAddress: input.deliveryAddress,
        status: 'Confirmed',
        createdAt: serverTimestamp(),
        createdAtIso: new Date().toISOString(),
      });
      return orderNumber || docRef.id;
    },
    [user],
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      if (!isFirebaseConfigured || !db || !user) {
        throw new Error('Sign in with Google to manage your orders.');
      }
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'Cancelled',
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [user],
  );

  const bookConsultation = useCallback(
    async (input: BookConsultationInput) => {
      if (!isFirebaseConfigured || !db || !user) {
        throw new Error('Sign in with Google to save a private showroom consultation.');
      }
      await addDoc(collection(db, 'consultations'), {
        userId: user.uid,
        patronName: input.patronName.trim(),
        email: (input.email || user.email || '').trim(),
        phone: input.phone.trim(),
        preferredDate: input.preferredDate,
        timeSlot: input.timeSlot,
        interest: input.interest,
        guestCount: Math.max(1, Math.min(8, Math.trunc(input.guestCount))),
        notes: input.notes.trim(),
        status: 'Requested',
        createdAt: serverTimestamp(),
        createdAtIso: new Date().toISOString(),
      });
    },
    [user],
  );

  const cancelConsultation = useCallback(
    async (consultationId: string) => {
      if (!isFirebaseConfigured || !db || !user) return;
      await updateDoc(doc(db, 'consultations', consultationId), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    },
    [user],
  );

  return {
    isFirebaseConfigured,
    user,
    authLoading,
    authError,
    profile,
    orders,
    consultations,
    signInWithGoogle,
    signOutUser,
    saveDeliveryProfile,
    placeOrder,
    cancelOrder,
    bookConsultation,
    cancelConsultation,
  };
}
