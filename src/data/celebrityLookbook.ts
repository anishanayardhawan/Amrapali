export interface CelebrityLook {
  id: string;
  imagePath: string;
  occasion: string;
  headline: string;
  jewelleryTitle: string;
  catalogueProductId: string;
}

export const CELEBRITY_LOOKBOOK: CelebrityLook[] = [
  {
    id: 'look-film-gala',
    imagePath: '/images/celebrity-1.jpg',
    occasion: 'Evening Film Gala',
    headline: 'Kundan Polki & Velvet Silk',
    jewelleryTitle: 'Maharani Chandbali Kundan Haar',
    catalogueProductId: 'maharani-chandbali-haar',
  },
  {
    id: 'look-cannes-premiere',
    imagePath: '/images/celebrity-2.jpg',
    occasion: 'International Premiere',
    headline: 'Emerald & Polki Collar',
    jewelleryTitle: 'Jaigarh Panna Jadau Kanthi',
    catalogueProductId: 'jaigarh-panna-jadau-kanthi',
  },
  {
    id: 'look-palace-soiree',
    imagePath: '/images/celebrity-3.jpg',
    occasion: 'Jaipur Palace Soirée',
    headline: 'Panchranga Meenakari Choker',
    jewelleryTitle: 'Surya Meenakari Guluband Choker',
    catalogueProductId: 'surya-meenakari-guluband',
  },
  {
    id: 'look-heritage-salon',
    imagePath: '/images/celebrity-4.jpg',
    occasion: 'Heritage Couture Week',
    headline: 'Geru-Gold Jadau Torque',
    jewelleryTitle: 'Padmavati Jadau Bridal Hansli',
    catalogueProductId: 'padmavati-jadau-hansli',
  },
  {
    id: 'look-royal-awards',
    imagePath: '/images/celebrity-5.jpg',
    occasion: 'Jaipur Sandstone Salon',
    headline: 'Kundan Polki & Chandbali Suite',
    jewelleryTitle: 'Udaipur Dulhan Kundan Bridal Suite',
    catalogueProductId: 'udaipur-dulhan-choker-suite',
  },
];
