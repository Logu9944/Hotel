export type RoomStatus =
  | 'Available'
  | 'Booked'
  | 'Occupied'
  | 'Maintenance'
  | 'Temporarily Blocked';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked in'
  | 'Checked out'
  | 'Cancelled';

export type PaymentStatus =
  | 'Unpaid'
  | 'Pending Verification'
  | 'Paid'
  | 'Refunded';

export type WaitlistStatus =
  | 'Pending'
  | 'Contacted'
  | 'Approved'
  | 'Converted'
  | 'Rejected';

export type AdminRole = 'Super Admin' | 'Front Desk' | 'Revenue Manager';

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  pin: string; // hashed or demo pin for local auth
};

export type RoomCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  bedType: string;
  maxAdults: number;
  maxChildren: number;
  maxGuests: number;
  maxRoomsPerBooking: number;
  facilities: string[];
  photos: string[];
  enabled: boolean;
};

export type RoomUnit = {
  id: string;
  roomNumber: string;
  categoryId: string;
  floor: string;
  status: RoomStatus;
  priceOverride?: number;
  notes?: string;
  enabled: boolean;
};

export type AvailabilityBlock = {
  id: string;
  date: string; // YYYY-MM-DD
  roomId?: string; // if omitted, applies to category or whole property
  categoryId?: string;
  type: 'Blocked' | 'Maintenance' | 'Restricted';
  reason: string;
};

export type BookingQuotas = {
  maxRoomsPerBooking: number;
  maxBookingsPerDay: number;
  dailyRoomAllocation: number;
  monthlyRoomAllocation: number;
  advanceBookingMaxDays: number;
  minStayNights: number;
  maxStayNights: number;
  pendingHoldMinutes: number;
  categoryQuotas: Record<string, number>; // categoryId -> max rooms per day
  seasonalRestrictions: {
    id: string;
    name: string;
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
    minStayNights?: number;
    maxRoomsPerBooking?: number;
    blocked?: boolean;
  }[];
};

export type PricingRule = {
  id: string;
  name: string;
  type: 'Weekend' | 'Holiday' | 'Seasonal' | 'Category';
  categoryId?: string; // optional: applies to specific category
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  daysOfWeek?: number[]; // 0=Sun..6=Sat
  adjustmentType: 'Multiplier' | 'FixedAdd';
  value: number; // e.g., 1.2 for +20% or 1500 for +₹1500
  enabled: boolean;
};

export type PropertySettings = {
  propertyName: string;
  tagline: string;
  location: string;
  address: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  receptionHours: string;
  checkInTime: string;
  checkOutTime: string;
  taxName: string;
  taxRatePercent: number; // configurable, e.g. 12
  serviceFeePerNight: number;
  extraGuestChargePerNight: number;
  discountPercent: number;
  paymentGatewayMode: 'Pay at Property' | 'Manual Verification' | 'Configured Gateway';
  socialLinks: {
    instagram: string;
    facebook: string;
  };
};

export type PriceBreakdown = {
  baseNightlyRate: number;
  effectiveNightlyRate: number;
  nights: number;
  roomsCount: number;
  subtotal: number;
  extraGuestFee: number;
  serviceFee: number;
  additionalFees: number;
  discountAmount: number;
  taxRatePercent: number;
  taxAmount: number;
  finalTotal: number;
  appliedRules: string[];
};

export type Booking = {
  reference: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  roomIds: string[];
  roomNumbers: string[];
  roomsCount: number;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  requests: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  pricing: PriceBreakdown;
  modificationRequest?: string;
  createdAt: string;
  updatedAt: string;
  holdExpiresAt?: string;
};

export type WaitlistRequest = {
  id: string;
  name: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  roomsCount: number;
  adults: number;
  children: number;
  preferredCategoryId: string;
  preferredCategoryName: string;
  message: string;
  reason: string;
  status: WaitlistStatus;
  adminNotes?: string;
  convertedBookingRef?: string;
  createdAt: string;
};

export type ContentPage = {
  slug: string;
  title: string;
  summary: string;
  body: string;
  image: string;
};

export type GalleryItem = {
  id: string;
  title: string;
  category:
    | 'Exterior'
    | 'Bedrooms'
    | 'Interiors'
    | 'Mountain Views'
    | 'Gardens'
    | 'Dining'
    | 'Experiences';
  image: string;
  caption: string;
};

export type NewsletterSubscription = {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
};

export type GuestInquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied';
  createdAt: string;
};

export type PageComment = {
  id: string;
  pageSlug: string;
  author: string;
  body: string;
  createdAt: string;
};

export type ActivityLog = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  entityType: 'Booking' | 'Room' | 'Category' | 'Quota' | 'Pricing' | 'Waitlist' | 'Settings' | 'Auth';
  entityId?: string;
  details: string;
};
