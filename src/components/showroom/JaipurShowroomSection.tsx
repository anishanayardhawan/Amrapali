import { useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Lock,
  Navigation,
  Phone,
  Route as RouteIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AMRAPALI_SHOWROOM } from '../../data/brand';
import type { BookConsultationInput } from '../../hooks/usePatronFirebase';
import type { ConsultationInterest, DeliveryProfile } from '../../types/commerce';

interface JaipurShowroomSectionProps {
  user: User | null;
  isFirebaseConfigured: boolean;
  savedProfile: DeliveryProfile;
  onSignIn: () => Promise<void>;
  onBookConsultation: (input: BookConsultationInput) => Promise<void>;
}

interface TransitOrigin {
  id: 'airport' | 'railway' | 'johari';
  label: string;
  subtitle: string;
  location: google.maps.LatLngLiteral;
}

const TRANSIT_ORIGINS: TransitOrigin[] = [
  {
    id: 'airport',
    label: 'Jaipur International Airport',
    subtitle: 'Sanganer Terminal',
    location: { lat: 26.8242, lng: 75.8122 },
  },
  {
    id: 'railway',
    label: 'Jaipur Junction Railway Station',
    subtitle: 'Main Platform Gate',
    location: { lat: 26.9197, lng: 75.7878 },
  },
  {
    id: 'johari',
    label: 'Johari Bazaar',
    subtitle: 'Walled City Gem Market',
    location: { lat: 26.9212, lng: 75.8267 },
  },
];

const TIME_SLOTS = [
  '11:00 AM IST',
  '12:30 PM IST',
  '02:30 PM IST',
  '04:00 PM IST',
  '05:30 PM IST',
];

const INTEREST_OPTIONS: ConsultationInterest[] = [
  'Bridal Trousseau',
  'Kundan Polki',
  'Meenakari',
  'Jadau',
  'Bespoke Heirloom',
];

interface ResolvedPlaceState {
  name: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  resolvedViaPlacesApi: boolean;
}

interface ComputedRouteSummary {
  originLabel: string;
  distanceText: string;
  durationText: string;
}

function getNextOpenDateIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().split('T')[0];
}

function isSundayIso(dateStr: string): boolean {
  if (!dateStr) return false;
  const [y, m, day] = dateStr.split('-').map(Number);
  if (!y || !m || !day) return false;
  const localDate = new Date(y, m - 1, day);
  return localDate.getDay() === 0;
}

function ShowroomMapCanvas({
  mapId,
  selectedOrigin,
  onRouteSummary,
  onStatusNote,
}: {
  mapId: string;
  selectedOrigin: TransitOrigin | null;
  onRouteSummary: (summary: ComputedRouteSummary | null) => void;
  onStatusNote: (note: string | null) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');

  const [showroomPlace, setShowroomPlace] = useState<ResolvedPlaceState>({
    name: AMRAPALI_SHOWROOM.storeName,
    formattedAddress: AMRAPALI_SHOWROOM.address,
    location: AMRAPALI_SHOWROOM.coordinates,
    resolvedViaPlacesApi: false,
  });
  const [infoOpen, setInfoOpen] = useState<boolean>(true);

  useEffect(() => {
    if (!placesLib) return;
    let cancelled = false;

    placesLib.Place.searchByText({
      textQuery: 'Amrapali Jewels K-14 Ashok Marg C-Scheme Jaipur 302001',
      fields: ['displayName', 'formattedAddress', 'location', 'id'],
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (cancelled || !places || places.length === 0) return;
        const match = places[0];
        if (!match.location) return;

        setShowroomPlace({
          name: match.displayName || AMRAPALI_SHOWROOM.storeName,
          formattedAddress: match.formattedAddress || AMRAPALI_SHOWROOM.address,
          location: {
            lat: match.location.lat(),
            lng: match.location.lng(),
          },
          resolvedViaPlacesApi: true,
        });
      })
      .catch(() => {
        // Keep verified coordinates if Places API (New) is not enabled yet
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  useEffect(() => {
    if (!map || !routesLib || !selectedOrigin) {
      onRouteSummary(null);
      return;
    }

    let cancelled = false;
    let activePolylines: google.maps.Polyline[] = [];

    onStatusNote(null);

    routesLib.Route.computeRoutes({
      origin: selectedOrigin.location,
      destination: showroomPlace.location,
      travelMode: 'DRIVING',
      fields: ['distanceMeters', 'durationMillis', 'path', 'viewport', 'localizedValues'],
    })
      .then(({ routes }) => {
        if (cancelled || !routes || routes.length === 0) {
          if (!cancelled) {
            onRouteSummary(null);
            onStatusNote('Route unavailable from the selected transit origin.');
          }
          return;
        }

        const primaryRoute = routes[0];
        activePolylines = primaryRoute.createPolylines({
          polylineOptions: {
            strokeColor: '#8B1E2B',
            strokeOpacity: 0.92,
            strokeWeight: 5,
          },
        });
        activePolylines.forEach((pl) => pl.setMap(map));

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, { top: 48, right: 48, bottom: 48, left: 48 });
        }

        const distanceKm = primaryRoute.distanceMeters
          ? `${(primaryRoute.distanceMeters / 1000).toFixed(1)} km`
          : primaryRoute.localizedValues?.distance || '—';
        const durationMin = primaryRoute.durationMillis
          ? `${Math.max(1, Math.round(primaryRoute.durationMillis / 60000))} min`
          : primaryRoute.localizedValues?.duration || '—';

        onRouteSummary({
          originLabel: selectedOrigin.label,
          distanceText: distanceKm,
          durationText: durationMin,
        });
      })
      .catch(() => {
        if (!cancelled) {
          onRouteSummary(null);
          onStatusNote(
            'Enable Routes API & Places API (New) in Google Cloud Console for live driving polylines.',
          );
        }
      });

    return () => {
      cancelled = true;
      activePolylines.forEach((pl) => pl.setMap(null));
    };
  }, [map, routesLib, selectedOrigin, showroomPlace.location, onRouteSummary, onStatusNote]);

  return (
    <Map
      mapId={mapId}
      defaultCenter={AMRAPALI_SHOWROOM.coordinates}
      defaultZoom={14}
      gestureHandling="greedy"
      disableDefaultUI={false}
      className="w-full h-[420px]"
    >
      <AdvancedMarker
        position={showroomPlace.location}
        title={showroomPlace.name}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#2B0912" borderColor="#D4A64A" glyphColor="#FAF5EE" />
      </AdvancedMarker>

      {selectedOrigin && (
        <AdvancedMarker position={selectedOrigin.location} title={selectedOrigin.label}>
          <Pin background="#14452F" borderColor="#D4A64A" glyphColor="#FAF5EE" />
        </AdvancedMarker>
      )}

      {infoOpen && (
        <InfoWindow
          position={showroomPlace.location}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 max-w-[260px] text-[#181615] space-y-1">
            <p className="font-semibold text-xs uppercase tracking-wider text-[#7B1E2E]">
              {AMRAPALI_SHOWROOM.storeName}
            </p>
            <p className="text-[11px] leading-snug text-[#4A4540]">
              {AMRAPALI_SHOWROOM.address}
            </p>
            <p className="text-[11px] font-medium text-[#14452F]">
              {AMRAPALI_SHOWROOM.hours}
            </p>
            <p className="text-[10px] text-[#756D63]">
              {AMRAPALI_SHOWROOM.holidays}
              {showroomPlace.resolvedViaPlacesApi ? ' · Places API Verified' : ''}
            </p>
          </div>
        </InfoWindow>
      )}
    </Map>
  );
}

export function JaipurShowroomSection({
  user,
  isFirebaseConfigured,
  savedProfile,
  onSignIn,
  onBookConsultation,
}: JaipurShowroomSectionProps) {
  const googleMapsApiKey = (
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined
  )?.trim();
  const googleMapsMapId =
    (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined)?.trim() ||
    'DEMO_MAP_ID';

  const [selectedOriginId, setSelectedOriginId] = useState<TransitOrigin['id'] | null>(
    'airport',
  );
  const [routeSummary, setRouteSummary] = useState<ComputedRouteSummary | null>(null);
  const [mapStatusNote, setMapStatusNote] = useState<string | null>(null);

  const [patronName, setPatronName] = useState<string>(savedProfile.fullName);
  const [email, setEmail] = useState<string>(savedProfile.email);
  const [phone, setPhone] = useState<string>(savedProfile.phone);
  const [preferredDate, setPreferredDate] = useState<string>(getNextOpenDateIso);
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [interest, setInterest] = useState<ConsultationInterest>('Bridal Trousseau');
  const [guestCount, setGuestCount] = useState<number>(2);
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (savedProfile.fullName && !patronName) setPatronName(savedProfile.fullName);
    if (savedProfile.email && !email) setEmail(savedProfile.email);
    if (savedProfile.phone && !phone) setPhone(savedProfile.phone);
  }, [savedProfile, patronName, email, phone]);

  const selectedOrigin = useMemo(
    () => TRANSIT_ORIGINS.find((o) => o.id === selectedOriginId) ?? null,
    [selectedOriginId],
  );

  const sundaySelected = isSundayIso(preferredDate);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBookingSuccess(false);

    if (!user) {
      setFormError('Please sign in with Google to register your private appointment.');
      return;
    }
    if (sundaySelected) {
      setFormError(
        `${AMRAPALI_SHOWROOM.holidays}. Please select Monday through Saturday.`,
      );
      return;
    }
    if (patronName.trim().length < 2 || phone.trim().length < 8) {
      setFormError('Please provide your full name and a valid contact phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await onBookConsultation({
        patronName,
        email: email || user.email || '',
        phone,
        preferredDate,
        timeSlot,
        interest,
        guestCount,
        notes,
      });
      setBookingSuccess(true);
      setNotes('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to submit consultation request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="showroom" className="border-t border-[#D4A64A]/20 bg-[#2B0912]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D4A64A]/20 pb-6">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
              Flagship C-Scheme Salon
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#FAF5EE] mt-1">
              Jaipur Showroom Map &amp; Private Consultations
            </h2>
          </div>
          <p className="text-xs text-[#DECDB8] max-w-md">
            {AMRAPALI_SHOWROOM.hours} · {AMRAPALI_SHOWROOM.holidays}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Google Map + Driving Route Selector */}
          <div className="lg:col-span-7 space-y-4">
            <div className="border border-[#D4A64A]/25 bg-[#1B050B]">
              {googleMapsApiKey ? (
                <APIProvider apiKey={googleMapsApiKey} version="weekly">
                  <ShowroomMapCanvas
                    mapId={googleMapsMapId}
                    selectedOrigin={selectedOrigin}
                    onRouteSummary={setRouteSummary}
                    onStatusNote={setMapStatusNote}
                  />
                </APIProvider>
              ) : (
                <div className="p-8 space-y-4 min-h-[340px] flex flex-col justify-between bg-[#1B050B]">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#D4A64A] font-semibold">
                      <Compass className="w-4 h-4" />
                      <span>Google Maps Platform</span>
                    </div>
                    <h3 className="font-display text-2xl text-[#FAF5EE]">
                      {AMRAPALI_SHOWROOM.storeName}
                    </h3>
                    <p className="text-sm text-[#DECDB8]">{AMRAPALI_SHOWROOM.address}</p>
                    <p className="text-xs text-[#B59E8C] leading-relaxed">
                      Add <code className="font-mono-tabular">VITE_GOOGLE_MAPS_API_KEY</code> to{' '}
                      <code className="font-mono-tabular">.env</code> to render the live Places API
                      marker, InfoWindow, and Routes API driving polylines.
                    </p>
                  </div>
                  <div className="border-t border-[#D4A64A]/15 pt-4 flex flex-wrap gap-6 text-xs text-[#DECDB8]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#D4A64A]" />
                      {AMRAPALI_SHOWROOM.hours}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                      <Phone className="w-3.5 h-3.5 text-[#D4A64A]" />
                      {AMRAPALI_SHOWROOM.phone}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="border border-[#D4A64A]/25 bg-[#1B050B] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-semibold text-[#FAF5EE]">
                  <RouteIcon className="w-4 h-4 text-[#D4A64A]" />
                  <span>Driving Route to Flagship Salon</span>
                </span>
                {routeSummary && (
                  <span className="font-mono-tabular text-xs font-semibold text-[#D4A64A]">
                    {routeSummary.distanceText} · {routeSummary.durationText}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {TRANSIT_ORIGINS.map((origin) => {
                  const active = selectedOriginId === origin.id;
                  return (
                    <button
                      key={origin.id}
                      type="button"
                      onClick={() =>
                        setSelectedOriginId((prev) =>
                          prev === origin.id ? null : origin.id,
                        )
                      }
                      className={`p-3 border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4A64A] bg-[#3B0E1A]'
                          : 'border-[#D4A64A]/20 bg-[#2B0912] hover:border-[#D4A64A]/60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FAF5EE]">
                        <Navigation className="w-3.5 h-3.5 text-[#D4A64A] shrink-0" />
                        <span>{origin.label}</span>
                      </div>
                      <p className="text-[11px] text-[#B59E8C] mt-1">{origin.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              {mapStatusNote && (
                <p className="text-[11px] text-[#B59E8C]">{mapStatusNote}</p>
              )}
            </div>
          </div>

          {/* Right Column: Private Bridal & Bespoke Consultation Form */}
          <div className="lg:col-span-5 border border-[#D4A64A]/35 bg-[#1B050B] p-6 sm:p-7 space-y-5">
            <div className="border-b border-[#D4A64A]/15 pb-4 space-y-1">
              <div className="flex items-center gap-2 text-xs tracking-[0.18em] uppercase font-semibold text-[#D4A64A]">
                <Calendar className="w-4 h-4" />
                <span>Private Salon Appointment</span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#FAF5EE]">
                Book a Bridal or Bespoke Viewing
              </h3>
              <p className="text-xs text-[#DECDB8]">
                {AMRAPALI_SHOWROOM.hours} · {AMRAPALI_SHOWROOM.holidays}
              </p>
            </div>

            {bookingSuccess ? (
              <div className="border border-[#1E6B48] bg-[#2B0912] p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#D4A64A] text-xs tracking-[0.16em] uppercase font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Consultation Saved to Firestore</span>
                </div>
                <p className="text-sm text-[#FAF5EE]">
                  Your private viewing request for{' '}
                  <span className="font-mono-tabular font-semibold">{preferredDate}</span> at{' '}
                  <span className="font-mono-tabular font-semibold">{timeSlot}</span> has been
                  registered with our C-Scheme salon concierge.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href="#patron"
                    className="bg-[#D4A64A] text-[#1B050B] px-4 py-2.5 text-xs tracking-[0.14em] uppercase font-semibold"
                  >
                    View in Patron Portal
                  </a>
                  <button
                    type="button"
                    onClick={() => setBookingSuccess(false)}
                    className="border border-[#D4A64A]/40 px-4 py-2.5 text-xs tracking-[0.14em] uppercase text-[#FAF5EE] cursor-pointer"
                  >
                    Book Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Patron Name</span>
                    <input
                      type="text"
                      required
                      value={patronName}
                      onChange={(e) => setPatronName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Phone (+91)</span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Preferred Date (Mon–Sat)</span>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 font-mono-tabular text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Time Slot (IST)</span>
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A] cursor-pointer"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {sundaySelected && (
                  <p className="border border-[#D4A64A]/50 bg-[#3B0E1A] px-3 py-2 text-[#FAF5EE]">
                    {AMRAPALI_SHOWROOM.holidays}. Please pick a Monday–Saturday date.
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-2 space-y-1">
                    <span className="text-[#DECDB8]">Collection / Bespoke Interest</span>
                    <select
                      value={interest}
                      onChange={(e) =>
                        setInterest(e.target.value as ConsultationInterest)
                      }
                      className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A] cursor-pointer"
                    >
                      {INTEREST_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#DECDB8]">Guests</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value))}
                      className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 font-mono-tabular text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A]"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[#DECDB8]">Bespoke Notes or Piece SKUs</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="E.g., Bridal Kundan Polki haar matching emerald lehenga, custom 22-inch resham dori..."
                    className="w-full bg-[#2B0912] border border-[#D4A64A]/25 px-3 py-2.5 text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
                  />
                </label>

                {formError && (
                  <div className="border border-[#D4A64A] bg-[#3B0E1A] px-3.5 py-2.5 text-[#FAF5EE]">
                    {formError}
                  </div>
                )}

                {!user ? (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A64A] text-[#1B050B] py-3.5 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#FAF5EE] cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {isFirebaseConfigured
                        ? 'Sign In with Google to Book Consultation'
                        : 'Configure Firebase in .env to Book'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || sundaySelected}
                    className="w-full bg-[#14452F] text-[#FAF5EE] border border-[#D4A64A]/40 py-3.5 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#D4A64A] hover:text-[#1B050B] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting
                      ? 'Saving Private Appointment...'
                      : 'Request Private Salon Consultation'}
                  </button>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
