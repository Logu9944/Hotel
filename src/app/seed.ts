import {
  AdminUser,
  BookingQuotas,
  ContentPage,
  GalleryItem,
  PricingRule,
  PropertySettings,
  RoomCategory,
  RoomUnit,
} from './types';

export const defaultCategories: RoomCategory[] = [
  {
    id: 'cat-standard',
    slug: 'standard-room',
    name: 'Standard Room',
    description:
      'A calm, sunlit room with timber accents, cotton linens, and peaceful views of the native courtyard garden.',
    basePrice: 5800,
    bedType: 'Queen bed',
    maxAdults: 2,
    maxChildren: 1,
    maxGuests: 2,
    maxRoomsPerBooking: 4,
    facilities: ['Breakfast included', 'Garden view', 'Rain shower', 'High-speed Wi-Fi', 'Kettle & Nilgiri tea'],
    photos: ['/images/hill-house-room.png', '/images/hill-house-hero.png'],
    enabled: true,
  },
  {
    id: 'cat-deluxe',
    slug: 'deluxe-room',
    name: 'Deluxe Room',
    description:
      'Spacious and warmly appointed, opening onto quiet mist-filtered verandahs overlooking the Kotagiri tea slopes.',
    basePrice: 7400,
    bedType: 'King or Twin beds',
    maxAdults: 2,
    maxChildren: 1,
    maxGuests: 3,
    maxRoomsPerBooking: 4,
    facilities: ['Private sit-out', 'Tea slope view', 'Breakfast included', 'Rain shower', 'Room heater'],
    photos: ['/images/hill-house-hero.png', '/images/hill-house-room.png'],
    enabled: true,
  },
  {
    id: 'cat-premium',
    slug: 'premium-room',
    name: 'Premium Room',
    description:
      'Elevated hilltop quarters with tall windows, handcrafted teak furniture, and an intimate reading alcove.',
    basePrice: 9200,
    bedType: 'King bed',
    maxAdults: 3,
    maxChildren: 1,
    maxGuests: 3,
    maxRoomsPerBooking: 3,
    facilities: ['Valley balcony', 'Reading alcove', 'Breakfast included', 'Fireplace access', 'Artisan bath amenities'],
    photos: ['/images/hill-house-room.png', '/images/nilgiri-plate.png'],
    enabled: true,
  },
  {
    id: 'cat-family',
    slug: 'family-room',
    name: 'Family Room',
    description:
      'Two connected sleeping spaces designed for unhurried family stays, complete with a garden lounge and dining nook.',
    basePrice: 11800,
    bedType: '1 King + 2 Twin beds',
    maxAdults: 4,
    maxChildren: 2,
    maxGuests: 5,
    maxRoomsPerBooking: 2,
    facilities: ['2 Bedrooms', 'Garden lounge', 'Breakfast included', 'Board games', 'Private verandah'],
    photos: ['/images/hill-house-hero.png', '/images/hill-house-room.png'],
    enabled: true,
  },
  {
    id: 'cat-suite',
    slug: 'mountain-view-suite',
    name: 'Mountain View Suite',
    description:
      'Our signature sanctuary corner suite framed by panoramic Nilgiri ridges, a private mist-view deck, and bespoke hospitality.',
    basePrice: 13500,
    bedType: 'King canopy bed',
    maxAdults: 3,
    maxChildren: 2,
    maxGuests: 4,
    maxRoomsPerBooking: 2,
    facilities: ['Panoramic balcony', 'Living parlor', 'Soaking tub', 'Breakfast & high tea', 'Dedicated host'],
    photos: ['/images/hill-house-room.png', '/images/hill-house-hero.png'],
    enabled: true,
  },
];

export const defaultRooms: RoomUnit[] = [
  // Standard (4)
  { id: 'rm-101', roomNumber: '101', categoryId: 'cat-standard', floor: 'Ground Floor', status: 'Available', enabled: true },
  { id: 'rm-102', roomNumber: '102', categoryId: 'cat-standard', floor: 'Ground Floor', status: 'Available', enabled: true },
  { id: 'rm-103', roomNumber: '103', categoryId: 'cat-standard', floor: 'Ground Floor', status: 'Available', enabled: true },
  { id: 'rm-104', roomNumber: '104', categoryId: 'cat-standard', floor: 'Ground Floor', status: 'Maintenance', notes: 'Seasonal timber polish', enabled: true },
  // Deluxe (4)
  { id: 'rm-201', roomNumber: '201', categoryId: 'cat-deluxe', floor: 'First Floor', status: 'Available', enabled: true },
  { id: 'rm-202', roomNumber: '202', categoryId: 'cat-deluxe', floor: 'First Floor', status: 'Available', enabled: true },
  { id: 'rm-203', roomNumber: '203', categoryId: 'cat-deluxe', floor: 'First Floor', status: 'Available', enabled: true },
  { id: 'rm-204', roomNumber: '204', categoryId: 'cat-deluxe', floor: 'First Floor', status: 'Available', enabled: true },
  // Premium (4)
  { id: 'rm-301', roomNumber: '301', categoryId: 'cat-premium', floor: 'Second Floor', status: 'Available', enabled: true },
  { id: 'rm-302', roomNumber: '302', categoryId: 'cat-premium', floor: 'Second Floor', status: 'Available', enabled: true },
  { id: 'rm-303', roomNumber: '303', categoryId: 'cat-premium', floor: 'Second Floor', status: 'Available', enabled: true },
  { id: 'rm-304', roomNumber: '304', categoryId: 'cat-premium', floor: 'Second Floor', status: 'Available', enabled: true },
  // Family (2)
  { id: 'rm-401', roomNumber: '401', categoryId: 'cat-family', floor: 'Garden Wing', status: 'Available', enabled: true },
  { id: 'rm-402', roomNumber: '402', categoryId: 'cat-family', floor: 'Garden Wing', status: 'Available', enabled: true },
  // Mountain View Suite (2)
  { id: 'rm-501', roomNumber: '501', categoryId: 'cat-suite', floor: 'Ridge Top', status: 'Available', enabled: true },
  { id: 'rm-502', roomNumber: '502', categoryId: 'cat-suite', floor: 'Ridge Top', status: 'Available', enabled: true },
];

export const defaultQuotas: BookingQuotas = {
  maxRoomsPerBooking: 5,
  maxBookingsPerDay: 20,
  dailyRoomAllocation: 100,
  monthlyRoomAllocation: 2500,
  advanceBookingMaxDays: 365,
  minStayNights: 1,
  maxStayNights: 30,
  pendingHoldMinutes: 30,
  categoryQuotas: {},
  seasonalRestrictions: [],
};

export const defaultPricingRules: PricingRule[] = [
  {
    id: 'rule-weekend',
    name: 'Weekend Mountain Escape (Fri–Sat)',
    type: 'Weekend',
    daysOfWeek: [5, 6],
    adjustmentType: 'Multiplier',
    value: 1.15,
    enabled: true,
  },
  {
    id: 'rule-winter-holiday',
    name: 'Nilgiri Winter Peak Season',
    type: 'Seasonal',
    startDate: '2026-12-20',
    endDate: '2027-01-05',
    adjustmentType: 'Multiplier',
    value: 1.25,
    enabled: true,
  },
];

export const defaultSettings: PropertySettings = {
  propertyName: 'Hill House',
  tagline: 'A peaceful mountain sanctuary in Kotagiri, The Nilgiris.',
  location: 'Kotagiri · The Nilgiris, Tamil Nadu',
  address: 'Ridge Road, Near Elk Falls Estate, Kotagiri, The Nilgiris, Tamil Nadu 643217',
  email: 'stay@hillhousekotagiri.com',
  phone: '+91 4266 271 840',
  whatsappNumber: '919843071840',
  receptionHours: '7:00 AM – 10:30 PM IST (24/7 on-call host)',
  checkInTime: '2:00 PM',
  checkOutTime: '11:00 AM',
  taxName: 'GST',
  taxRatePercent: 12,
  serviceFeePerNight: 0,
  extraGuestChargePerNight: 1200,
  discountPercent: 0,
  paymentGatewayMode: 'Pay at Property',
  socialLinks: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
  },
};

export const defaultAdminUsers: AdminUser[] = [
  { id: 'adm-1', name: 'Aarav Menon', email: 'admin@hillhouse.in', role: 'Super Admin', pin: '2026' },
  { id: 'adm-2', name: 'Kavya Nair', email: 'frontdesk@hillhouse.in', role: 'Front Desk', pin: '1111' },
  { id: 'adm-3', name: 'Rohan Iyer', email: 'revenue@hillhouse.in', role: 'Revenue Manager', pin: '2222' },
];

export const defaultStories: ContentPage[] = [
  {
    slug: 'a-house-in-the-hills',
    title: 'A House in the Hills',
    summary: 'A quiet home shaped by Kotagiri, restored as a place for unhurried stays.',
    body: 'Hill House began with a simple idea: to preserve the feeling of an old mountain home while creating a thoughtful sanctuary for today. Set in Kotagiri, the gentler heart of the Nilgiris, the house draws its character from timber, stone, tea country and generations of hill hospitality.\n\nEvery room is designed to feel calm and personal. Mornings arrive with mist at the windows, afternoons move at the pace of the gardens, and evenings gather around warm food and conversation.',
    image: '/images/hill-house-hero.png',
  },
  {
    slug: 'the-kotagiri-way',
    title: 'The Kotagiri Way',
    summary: 'Cool air, long walks, generous tables, and a landscape that asks you to slow down.',
    body: 'Kotagiri has always offered a quieter rhythm. At 1,800 metres above sea level, surrounded by shola forests and heritage tea estates, our approach to hospitality follows that same spirit: warm rather than formal, attentive without intrusion, and deeply connected to place.',
    image: '/images/hill-house-room.png',
  },
];

export const defaultExperiences: ContentPage[] = [
  {
    slug: 'mountain-views',
    title: 'Mountain Views & Mist Terrace',
    summary: 'Tea, books and changing mountain light from our quietest ridge-facing corner.',
    body: 'Our terrace faces the layered ridges beyond Kotagiri. It is open throughout the day for slow breakfasts, afternoon single-estate tea, or simply watching weather move across the Nilgiri valley.',
    image: '/images/hill-house-hero.png',
  },
  {
    slug: 'nature-walks',
    title: 'Shola & Nature Walks',
    summary: 'Guided morning walks along forested trails, birding paths, and hidden streams.',
    body: 'Step out at dawn with our resident naturalist to explore Kotagiri’s shola-grassland edges, spot Nilgiri flycatchers, and breathe in eucalyptus and wild-fern air.',
    image: '/images/hill-house-room.png',
  },
  {
    slug: 'tea-garden-experiences',
    title: 'Tea Garden Experiences',
    summary: 'Walk the green contours of a working Nilgiri tea estate with a local planter.',
    body: 'Follow old planter paths through rolling tea fields while learning about the leaf, the land, and the people who shape every harvest. The walk ends with a guided tasting back at Hill House.',
    image: '/images/hill-house-hero.png',
  },
  {
    slug: 'bonfire-evenings',
    title: 'Bonfire Evenings',
    summary: 'Warm conversations and local stories beneath a clear, star-filled hill sky.',
    body: 'On cool evenings, we light the garden fire and gather with spiced Nilgiri tea, roasted snacks, and stories from the mountains.',
    image: '/images/hill-house-hero.png',
  },
  {
    slug: 'local-sightseeing',
    title: 'Local Sightseeing',
    summary: 'Curated drives to Catherine Falls, Kodanad Viewpoint, and John Sullivan’s Bungalow.',
    body: 'Discover Kotagiri’s quietest viewpoints and heritage landmarks at your own pace, with picnic hampers prepared in our kitchen.',
    image: '/images/hill-house-room.png',
  },
  {
    slug: 'local-dining',
    title: 'Relaxation & Local Dining',
    summary: 'Seasonal food inspired by the gardens, estates, and kitchens of the Nilgiris.',
    body: 'Our dining room celebrates local Nilgiri produce, Badaga-inspired comfort dishes, and fresh-baked breads served generously at unhurried hours.',
    image: '/images/nilgiri-plate.png',
  },
];

export const defaultGallery: GalleryItem[] = [
  { id: 'gal-1', title: 'Ridge-Top Exterior', category: 'Exterior', image: '/images/hill-house-hero.png', caption: 'Hill House nestled above the morning mist in Kotagiri.' },
  { id: 'gal-2', title: 'Mountain View Suite', category: 'Bedrooms', image: '/images/hill-house-room.png', caption: 'Warm timber ceilings and linen-draped sanctuary beds.' },
  { id: 'gal-3', title: 'Nilgiri Table', category: 'Dining', image: '/images/nilgiri-plate.png', caption: 'Seasonal estate breakfast and local Nilgiri flavours.' },
  { id: 'gal-4', title: 'Tea Estate Horizon', category: 'Mountain Views', image: '/images/hill-house-hero.png', caption: 'Layered green valleys at sunrise.' },
  { id: 'gal-5', title: 'Fireside Lounge', category: 'Interiors', image: '/images/hill-house-room.png', caption: 'Quiet reading corners designed for unhurried afternoons.' },
  { id: 'gal-6', title: 'Native Courtyard', category: 'Gardens', image: '/images/hill-house-hero.png', caption: 'Eucalyptus shade and wild mountain flora.' },
  { id: 'gal-7', title: 'Evening Tea Ritual', category: 'Experiences', image: '/images/nilgiri-plate.png', caption: 'Freshly brewed Kotagiri orthodox tea on the terrace.' },
];
