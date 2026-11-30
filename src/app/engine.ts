import hillHouseHeroImg from '../assets/images/hill-house-hero.png';
import hillHouseRoomImg from '../assets/images/hill-house-room.png';
import nilgiriPlateImg from '../assets/images/nilgiri-plate.png';
import {
  AvailabilityBlock,
  Booking,
  BookingQuotas,
  PriceBreakdown,
  PricingRule,
  PropertySettings,
  RoomCategory,
  RoomUnit,
} from './types';

// --- Timezone-safe YYYY-MM-DD utilities ---

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

export function parseDateStr(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysStr(str: string, days: number): string {
  const dt = parseDateStr(str);
  dt.setDate(dt.getDate() + days);
  return toDateStr(dt);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const a = parseDateStr(checkIn).getTime();
  const b = parseDateStr(checkOut).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function enumerateStayDates(checkIn: string, checkOut: string): string[] {
  const nights = nightsBetween(checkIn, checkOut);
  if (nights <= 0) return [];
  const dates: string[] = [];
  for (let i = 0; i < nights; i++) {
    dates.push(addDaysStr(checkIn, i));
  }
  return dates;
}

export function datesOverlap(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && aOut > bIn;
}

export function isBookingHoldingInventory(booking: Booking, nowMs = Date.now()): boolean {
  if (booking.status === 'Cancelled' || booking.status === 'Checked out') return false;
  if (booking.status === 'Pending' && booking.holdExpiresAt) {
    return new Date(booking.holdExpiresAt).getTime() > nowMs;
  }
  return true;
}

// --- Inventory & Availability ---

export type AvailabilityResult = {
  availableRooms: RoomUnit[];
  availableCount: number;
  totalCategoryRooms: number;
  eligible: boolean;
  reason?: string;
  reasonCode?:
    | 'INVALID_DATES'
    | 'PAST_DATE'
    | 'MIN_STAY'
    | 'MAX_STAY'
    | 'ADVANCE_LIMIT'
    | 'RESTRICTED_DATE'
    | 'MAX_ROOMS_EXCEEDED'
    | 'QUOTA_REACHED'
    | 'CAPACITY_EXCEEDED'
    | 'NO_ROOMS'
    | 'INSUFFICIENT_ROOMS';
};

export function isRoomBlockedOnDate(
  room: RoomUnit,
  date: string,
  blocks: AvailabilityBlock[],
): boolean {
  if (!room.enabled) return true;
  if (room.status === 'Maintenance' || room.status === 'Temporarily Blocked') return true;
  return blocks.some(
    (b) =>
      b.date === date &&
      (!b.roomId || b.roomId === room.id) &&
      (!b.categoryId || b.categoryId === room.categoryId),
  );
}

export function isRoomAvailableForRange(
  room: RoomUnit,
  checkIn: string,
  checkOut: string,
  bookings: Booking[],
  blocks: AvailabilityBlock[],
  nowMs = Date.now(),
): boolean {
  if (!room.enabled) return false;
  if (room.status === 'Maintenance' || room.status === 'Temporarily Blocked') return false;

  const stayDates = enumerateStayDates(checkIn, checkOut);
  if (stayDates.length === 0) return false;

  // Check date-specific blocks
  for (const d of stayDates) {
    if (isRoomBlockedOnDate(room, d, blocks)) return false;
  }

  // Check overlapping active bookings
  const hasOverlap = bookings.some(
    (b) =>
      isBookingHoldingInventory(b, nowMs) &&
      b.roomIds.includes(room.id) &&
      datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut),
  );

  return !hasOverlap;
}

export function checkCategoryAvailability(params: {
  category: RoomCategory;
  rooms: RoomUnit[];
  bookings: Booking[];
  blocks: AvailabilityBlock[];
  quotas: BookingQuotas;
  checkIn: string;
  checkOut: string;
  roomsRequested: number;
  adults: number;
  children: number;
}): AvailabilityResult {
  const {
    category,
    rooms,
    bookings,
    blocks,
    quotas,
    checkIn,
    checkOut,
    roomsRequested,
    adults,
    children,
  } = params;

  const categoryRooms = rooms.filter((r) => r.categoryId === category.id && r.enabled);
  const today = todayStr();
  const nights = nightsBetween(checkIn, checkOut);

  if (!checkIn || !checkOut || nights <= 0) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: 'Please select valid check-in and check-out dates.',
      reasonCode: 'INVALID_DATES',
    };
  }

  if (checkIn < today) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: 'Check-in date cannot be in the past.',
      reasonCode: 'PAST_DATE',
    };
  }

  const advanceDays = nightsBetween(today, checkIn);
  if (advanceDays > quotas.advanceBookingMaxDays) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: `Bookings can only be made up to ${quotas.advanceBookingMaxDays} days in advance.`,
      reasonCode: 'ADVANCE_LIMIT',
    };
  }

  // Seasonal restrictions
  let effectiveMinStay = quotas.minStayNights;
  let effectiveMaxRooms = Math.min(quotas.maxRoomsPerBooking, category.maxRoomsPerBooking);

  const stayDates = enumerateStayDates(checkIn, checkOut);
  for (const sr of quotas.seasonalRestrictions) {
    const overlaps = stayDates.some((d) => d >= sr.startDate && d <= sr.endDate);
    if (overlaps) {
      if (sr.blocked) {
        return {
          availableRooms: [],
          availableCount: 0,
          totalCategoryRooms: categoryRooms.length,
          eligible: false,
          reason: `Selected dates are restricted (${sr.name}).`,
          reasonCode: 'RESTRICTED_DATE',
        };
      }
      if (sr.minStayNights && sr.minStayNights > effectiveMinStay) {
        effectiveMinStay = sr.minStayNights;
      }
      if (sr.maxRoomsPerBooking && sr.maxRoomsPerBooking < effectiveMaxRooms) {
        effectiveMaxRooms = sr.maxRoomsPerBooking;
      }
    }
  }

  if (nights < effectiveMinStay) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: `Minimum stay of ${effectiveMinStay} night${effectiveMinStay > 1 ? 's' : ''} is required for these dates.`,
      reasonCode: 'MIN_STAY',
    };
  }

  if (nights > quotas.maxStayNights) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: `Maximum stay allowed is ${quotas.maxStayNights} nights.`,
      reasonCode: 'MAX_STAY',
    };
  }

  if (roomsRequested > effectiveMaxRooms) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: `Maximum ${effectiveMaxRooms} rooms allowed per booking for ${category.name}.`,
      reasonCode: 'MAX_ROOMS_EXCEEDED',
    };
  }

  // Capacity check
  const totalGuests = adults + children;
  if (
    adults > category.maxAdults * roomsRequested ||
    children > category.maxChildren * roomsRequested ||
    totalGuests > category.maxGuests * roomsRequested
  ) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: `Guest count exceeds capacity for ${roomsRequested} ${category.name}${roomsRequested > 1 ? 's' : ''} (max ${category.maxGuests * roomsRequested} guests).`,
      reasonCode: 'CAPACITY_EXCEEDED',
    };
  }

  // Quota checks per stay date
  const nowMs = Date.now();
  const activeBookings = bookings.filter((b) => isBookingHoldingInventory(b, nowMs));

  const bookingsOnCheckIn = activeBookings.filter((b) => b.checkIn === checkIn).length;
  if (bookingsOnCheckIn >= quotas.maxBookingsPerDay) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: 'Daily booking quota reached for the selected check-in date.',
      reasonCode: 'QUOTA_REACHED',
    };
  }

  for (const d of stayDates) {
    const nextD = addDaysStr(d, 1);
    const bookedRoomsOnDay = activeBookings
      .filter((b) => datesOverlap(d, nextD, b.checkIn, b.checkOut))
      .reduce((sum, b) => sum + b.roomsCount, 0);

    if (bookedRoomsOnDay + roomsRequested > quotas.dailyRoomAllocation) {
      return {
        availableRooms: [],
        availableCount: 0,
        totalCategoryRooms: categoryRooms.length,
        eligible: false,
        reason: 'Daily room allocation quota reached for selected dates.',
        reasonCode: 'QUOTA_REACHED',
      };
    }

    const catQuota = quotas.categoryQuotas[category.id];
    if (catQuota !== undefined && catQuota > 0) {
      const catBookedOnDay = activeBookings
        .filter((b) => b.categoryId === category.id && datesOverlap(d, nextD, b.checkIn, b.checkOut))
        .reduce((sum, b) => sum + b.roomsCount, 0);
      if (catBookedOnDay + roomsRequested > catQuota) {
        return {
          availableRooms: [],
          availableCount: 0,
          totalCategoryRooms: categoryRooms.length,
          eligible: false,
          reason: `Category booking quota reached for ${category.name}.`,
          reasonCode: 'QUOTA_REACHED',
        };
      }
    }

    // Monthly allocation check
    const monthPrefix = d.slice(0, 7);
    const bookedRoomNightsInMonth = activeBookings.reduce((sum, b) => {
      const bDates = enumerateStayDates(b.checkIn, b.checkOut).filter((bd) =>
        bd.startsWith(monthPrefix),
      );
      return sum + bDates.length * b.roomsCount;
    }, 0);
    if (bookedRoomNightsInMonth + roomsRequested > quotas.monthlyRoomAllocation) {
      return {
        availableRooms: [],
        availableCount: 0,
        totalCategoryRooms: categoryRooms.length,
        eligible: false,
        reason: 'Monthly room allocation quota reached.',
        reasonCode: 'QUOTA_REACHED',
      };
    }
  }

  // Physical room availability for the entire stay
  const availableRooms = categoryRooms.filter((r) =>
    isRoomAvailableForRange(r, checkIn, checkOut, bookings, blocks, nowMs),
  );

  if (availableRooms.length === 0) {
    return {
      availableRooms: [],
      availableCount: 0,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: 'No rooms available in this category for the selected dates.',
      reasonCode: 'NO_ROOMS',
    };
  }

  if (availableRooms.length < roomsRequested) {
    return {
      availableRooms,
      availableCount: availableRooms.length,
      totalCategoryRooms: categoryRooms.length,
      eligible: false,
      reason: `Only ${availableRooms.length} room${availableRooms.length > 1 ? 's' : ''} available, but ${roomsRequested} requested.`,
      reasonCode: 'INSUFFICIENT_ROOMS',
    };
  }

  return {
    availableRooms,
    availableCount: availableRooms.length,
    totalCategoryRooms: categoryRooms.length,
    eligible: true,
  };
}

// --- Calendar Day Status ---

export type DayCalendarStatus = 'available' | 'full' | 'blocked';

export function getDayAvailabilitySummary(params: {
  date: string;
  rooms: RoomUnit[];
  categories: RoomCategory[];
  bookings: Booking[];
  blocks: AvailabilityBlock[];
  quotas: BookingQuotas;
}): { status: DayCalendarStatus; availableCount: number; totalOperational: number } {
  const { date, rooms, categories, bookings, blocks, quotas } = params;
  const today = todayStr();
  if (date < today) {
    return { status: 'blocked', availableCount: 0, totalOperational: 0 };
  }

  const isRestricted = quotas.seasonalRestrictions.some(
    (sr) => sr.blocked && date >= sr.startDate && date <= sr.endDate,
  );
  if (isRestricted) {
    return { status: 'blocked', availableCount: 0, totalOperational: 0 };
  }

  const enabledCategoryIds = new Set(categories.filter((c) => c.enabled).map((c) => c.id));
  const operationalRooms = rooms.filter(
    (r) =>
      r.enabled &&
      enabledCategoryIds.has(r.categoryId) &&
      r.status !== 'Maintenance' &&
      r.status !== 'Temporarily Blocked',
  );

  if (operationalRooms.length === 0) {
    return { status: 'blocked', availableCount: 0, totalOperational: 0 };
  }

  const nextDay = addDaysStr(date, 1);
  const nowMs = Date.now();
  const available = operationalRooms.filter((r) =>
    isRoomAvailableForRange(r, date, nextDay, bookings, blocks, nowMs),
  );

  if (available.length === 0) {
    // Distinguish between property-wide block vs booked out
    const propertyBlocked = blocks.some((b) => b.date === date && !b.roomId && !b.categoryId);
    return {
      status: propertyBlocked ? 'blocked' : 'full',
      availableCount: 0,
      totalOperational: operationalRooms.length,
    };
  }

  return {
    status: 'available',
    availableCount: available.length,
    totalOperational: operationalRooms.length,
  };
}

// --- Pricing & Tax Engine ---

export function calculatePriceBreakdown(params: {
  category: RoomCategory;
  selectedRooms?: RoomUnit[];
  checkIn: string;
  checkOut: string;
  roomsCount: number;
  adults: number;
  children: number;
  rules: PricingRule[];
  settings: PropertySettings;
}): PriceBreakdown {
  const {
    category,
    selectedRooms,
    checkIn,
    checkOut,
    roomsCount,
    adults,
    children,
    rules,
    settings,
  } = params;

  const stayDates = enumerateStayDates(checkIn, checkOut);
  const nights = Math.max(stayDates.length, 1);

  // Use average room price override if specific rooms have overrides
  let baseNightlyRate = category.basePrice;
  if (selectedRooms && selectedRooms.length > 0) {
    const sum = selectedRooms.reduce((acc, r) => acc + (r.priceOverride ?? category.basePrice), 0);
    baseNightlyRate = Math.round(sum / selectedRooms.length);
  }

  const appliedRulesSet = new Set<string>();
  let totalPerRoom = 0;

  if (stayDates.length === 0) {
    totalPerRoom = baseNightlyRate;
  } else {
    for (const dateStr of stayDates) {
      const dayOfWeek = parseDateStr(dateStr).getDay();
      let nightRate = baseNightlyRate;

      for (const rule of rules) {
        if (!rule.enabled) continue;
        if (rule.categoryId && rule.categoryId !== category.id) continue;

        const matchesDateRange =
          (!rule.startDate || dateStr >= rule.startDate) &&
          (!rule.endDate || dateStr <= rule.endDate);
        const matchesDay = !rule.daysOfWeek || rule.daysOfWeek.includes(dayOfWeek);

        if (rule.type === 'Weekend' && rule.daysOfWeek?.includes(dayOfWeek)) {
          nightRate =
            rule.adjustmentType === 'Multiplier'
              ? Math.round(nightRate * rule.value)
              : nightRate + rule.value;
          appliedRulesSet.add(rule.name);
        } else if (
          (rule.type === 'Seasonal' || rule.type === 'Holiday' || rule.type === 'Category') &&
          matchesDateRange &&
          matchesDay
        ) {
          nightRate =
            rule.adjustmentType === 'Multiplier'
              ? Math.round(nightRate * rule.value)
              : nightRate + rule.value;
          appliedRulesSet.add(rule.name);
        }
      }
      totalPerRoom += nightRate;
    }
  }

  const effectiveNightlyRate = Math.round(totalPerRoom / nights);
  const subtotal = effectiveNightlyRate * nights * roomsCount;

  // Extra guest fee if total guests exceed 2 per room (standard double occupancy)
  const standardOccupancy = Math.min(2, category.maxGuests) * roomsCount;
  const extraGuests = Math.max(0, adults + children - standardOccupancy);
  const extraGuestFee = extraGuests * settings.extraGuestChargePerNight * nights;
  const serviceFee = settings.serviceFeePerNight * nights * roomsCount;
  const additionalFees = extraGuestFee + serviceFee;

  const discountAmount = Math.round(subtotal * (settings.discountPercent / 100));
  const taxableAmount = Math.max(0, subtotal + additionalFees - discountAmount);
  const taxAmount = Math.round(taxableAmount * (settings.taxRatePercent / 100));
  const finalTotal = taxableAmount + taxAmount;

  return {
    baseNightlyRate,
    effectiveNightlyRate,
    nights,
    roomsCount,
    subtotal,
    extraGuestFee,
    serviceFee,
    additionalFees,
    discountAmount,
    taxRatePercent: settings.taxRatePercent,
    taxAmount,
    finalTotal,
    appliedRules: Array.from(appliedRulesSet),
  };
}

// --- Sanitization & Validation ---

export function sanitizeText(input: string, maxLen = 500): string {
  return input.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function generateBookingReference(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `HH-${year}-${rand}${suffix}`;
}

const BUNDLED_IMAGES: Record<string, string> = {
  '/images/hill-house-hero.png': hillHouseHeroImg,
  'images/hill-house-hero.png': hillHouseHeroImg,
  '/images/hill-house-room.png': hillHouseRoomImg,
  'images/hill-house-room.png': hillHouseRoomImg,
  '/images/nilgiri-plate.png': nilgiriPlateImg,
  'images/nilgiri-plate.png': nilgiriPlateImg,
};

export function assetUrl(src: string): string {
  if (!src) return src;
  if (BUNDLED_IMAGES[src]) return BUNDLED_IMAGES[src];
  if (/^(https?:|data:|blob:)/i.test(src)) return src;
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanSrc = src.startsWith('/') ? src.slice(1) : src;
  return `${cleanBase}${cleanSrc}`;
}
