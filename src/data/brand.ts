export const AMRAPALI_SHOWROOM = {
  storeName: 'Amrapali Jewels Jaipur',
  address: 'Amrapali Corporate Office, K-14, Ashok Marg, C-Scheme, Jaipur 302001, Rajasthan, India',
  shortAddress: 'K-14, Ashok Marg, C-Scheme, Jaipur 302001',
  hours: '11:00 AM to 6:30 PM (IST), Monday to Saturday',
  holidays: 'Closed on Sundays and Indian Public Holidays',
  phone: '+91-141-2822700 | +91-98288 75550',
  primaryPhoneTel: '+911412822700',
  mobilePhoneTel: '+919828875550',
  email: 'info@amrapalijewels.com',
  coordinates: {
    lat: 26.9124,
    lng: 75.8048,
  },
} as const;

export const PHASE_ROADMAP = [
  {
    phase: 'Phase 1',
    title: 'Design System & Server Entry',
    status: 'active',
    summary: 'Tailwind v4 heritage palette, editorial typography, verified Jaipur showroom data, and Express + Vite server entry.',
  },
  {
    phase: 'Phase 2',
    title: 'Interactive 3D Necklace Studio',
    status: 'active',
    summary: 'Three.js GLTFLoader + local DRACOLoader with procedural fallback, 22K gold finishes, Exploded Layer Anatomy, and 01–04 camera callouts.',
  },
  {
    phase: 'Phase 3',
    title: 'Heritage Catalogue & Product Details',
    status: 'active',
    summary: 'Filterable Kundan Polki, Meenakari, Jadau, Earrings, and Bridal catalogue with transparent INR pricing and BIS 916 specs.',
  },
  {
    phase: 'Phase 4',
    title: 'Bag, Checkout & Firebase Orders',
    status: 'active',
    summary: 'Slide-over bag, insured delivery options, Google Sign-In, Firestore order history, and owner-isolated firestore.rules.',
  },
  {
    phase: 'Phase 5',
    title: 'Jaipur Showroom Map & Appointments',
    status: 'active',
    summary: 'Google Maps Places & Routes API integration for K-14 Ashok Marg plus private bridal consultation bookings.',
  },
  {
    phase: 'Phase 6',
    title: 'AI Jaipur Concierge',
    status: 'active',
    summary: 'Server-side Gemini concierge grounded in Amrapali Jaipur hours, directions, craftsmanship, and gemstone care.',
  },
] as const;
