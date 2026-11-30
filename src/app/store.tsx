import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import {
  calculatePriceBreakdown,
  checkCategoryAvailability,
  generateBookingReference,
  isValidEmail,
  isValidPhone,
  nightsBetween,
  sanitizeText,
} from './engine';
import {
  defaultAdminUsers,
  defaultCategories,
  defaultExperiences,
  defaultGallery,
  defaultPricingRules,
  defaultQuotas,
  defaultRooms,
  defaultSettings,
  defaultStories,
} from './seed';
import {
  ActivityLog,
  AdminUser,
  AvailabilityBlock,
  Booking,
  BookingQuotas,
  BookingStatus,
  ContentPage,
  GalleryItem,
  GuestInquiry,
  NewsletterSubscription,
  PaymentStatus,
  PricingRule,
  PropertySettings,
  RoomCategory,
  RoomStatus,
  RoomUnit,
  WaitlistRequest,
  WaitlistStatus,
  PageComment,
} from './types';

const STORAGE_PREFIX = 'hillhouse:v2:';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    /* Storage may be full or restricted */
  }
}

function useSyncedState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readStorage(key, initial));

  const setSynced = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof updater === 'function' ? (updater as (p: T) => T)(prev) : updater;
        writeStorage(key, next);
        try {
          const ch = new BroadcastChannel('hillhouse-sync');
          ch.postMessage({ key });
          ch.close();
        } catch {
          /* BroadcastChannel not supported */
        }
        return next;
      });
    },
    [key],
  );

  useEffect(() => {
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel('hillhouse-sync');
      ch.onmessage = (ev) => {
        if (ev.data?.key === key) {
          setValue(readStorage(key, initial));
        }
      };
    } catch {
      /* ignore */
    }
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_PREFIX + key) {
        setValue(readStorage(key, initial));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      ch?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [key, initial]);

  return [value, setSynced] as const;
}

export type CreateBookingInput = {
  categoryId: string;
  checkIn: string;
  checkOut: string;
  roomsCount: number;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  requests: string;
  status?: BookingStatus;
  actor?: string;
};

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string; reasonCode?: string };

type HotelContextValue = {
  categories: RoomCategory[];
  rooms: RoomUnit[];
  blocks: AvailabilityBlock[];
  quotas: BookingQuotas;
  pricingRules: PricingRule[];
  settings: PropertySettings;
  bookings: Booking[];
  waitlist: WaitlistRequest[];
  stories: ContentPage[];
  experiences: ContentPage[];
  gallery: GalleryItem[];
  newsletters: NewsletterSubscription[];
  inquiries: GuestInquiry[];
  activityLogs: ActivityLog[];
  currentAdmin: AdminUser | null;

  // Auth
  loginAdmin: (email: string, pin: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;

  // Booking Engine (atomic)
  createBookingAtomic: (input: CreateBookingInput) => CreateBookingResult;
  updateBookingStatus: (reference: string, status: BookingStatus, actor?: string) => void;
  updatePaymentStatus: (reference: string, paymentStatus: PaymentStatus, actor?: string) => void;
  requestBookingModification: (reference: string, note: string) => void;
  lookupBooking: (reference: string, contact: string) => Booking | null;

  // Waitlist
  addWaitlistRequest: (
    req: Omit<WaitlistRequest, 'id' | 'status' | 'createdAt'>,
  ) => WaitlistRequest;
  updateWaitlistStatus: (
    id: string,
    status: WaitlistStatus,
    adminNotes?: string,
  ) => void;
  convertWaitlistToBooking: (id: string) => CreateBookingResult;

  // Inventory (10-100 rooms)
  saveCategory: (cat: RoomCategory) => void;
  deleteCategory: (id: string) => { ok: boolean; error?: string };
  saveRoom: (room: RoomUnit) => void;
  updateRoom: (id: string, patch: Partial<RoomUnit>) => void;
  deleteRoom: (id: string) => { ok: boolean; error?: string };
  bulkGenerateRooms: (categoryId: string, count: number, startNumber?: number) => { ok: boolean; added: number; error?: string };

  // Availability Blocks
  addAvailabilityBlock: (block: Omit<AvailabilityBlock, 'id'>) => void;
  removeAvailabilityBlock: (id: string) => void;

  // Quotas, Pricing, Settings
  updateQuotas: (quotas: BookingQuotas) => void;
  savePricingRule: (rule: PricingRule) => void;
  deletePricingRule: (id: string) => void;
  updateSettings: (settings: PropertySettings) => void;

  // Content & Guest Interactions
  saveStory: (page: ContentPage) => void;
  saveExperience: (page: ContentPage) => void;
  addGalleryItem: (item: Omit<GalleryItem, 'id'>) => void;
  removeGalleryItem: (id: string) => void;
  subscribeNewsletter: (email: string, name?: string) => { ok: boolean; error?: string };
  submitInquiry: (inquiry: Omit<GuestInquiry, 'id' | 'status' | 'createdAt'>) => GuestInquiry;
  markInquiryReplied: (id: string) => void;
  comments: PageComment[];
  addComment: (pageSlug: string, author: string, body: string) => PageComment;
};

const HotelContext = createContext<HotelContextValue | null>(null);

export function HotelProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useSyncedState<RoomCategory[]>('categories', defaultCategories);
  const [rooms, setRooms] = useSyncedState<RoomUnit[]>('rooms', defaultRooms);
  const [blocks, setBlocks] = useSyncedState<AvailabilityBlock[]>('blocks', []);
  const [quotas, setQuotas] = useSyncedState<BookingQuotas>('quotas', defaultQuotas);
  const [pricingRules, setPricingRules] = useSyncedState<PricingRule[]>('pricingRules', defaultPricingRules);
  const [settings, setSettings] = useSyncedState<PropertySettings>('settings', defaultSettings);
  const [bookings, setBookings] = useSyncedState<Booking[]>('bookings', []);
  const [waitlist, setWaitlist] = useSyncedState<WaitlistRequest[]>('waitlist', []);
  const [stories, setStories] = useSyncedState<ContentPage[]>('stories', defaultStories);
  const [experiences, setExperiences] = useSyncedState<ContentPage[]>('experiences', defaultExperiences);
  const [gallery, setGallery] = useSyncedState<GalleryItem[]>('gallery', defaultGallery);
  const [newsletters, setNewsletters] = useSyncedState<NewsletterSubscription[]>('newsletters', []);
  const [inquiries, setInquiries] = useSyncedState<GuestInquiry[]>('inquiries', []);
  const [comments, setComments] = useSyncedState<PageComment[]>('comments', []);
  const [activityLogs, setActivityLogs] = useSyncedState<ActivityLog[]>('logs', []);
  const [currentAdmin, setCurrentAdmin] = useSyncedState<AdminUser | null>('adminSession', null);

  const logActivity = useCallback(
    (
      action: string,
      entityType: ActivityLog['entityType'],
      details: string,
      entityId?: string,
      actor?: string,
    ) => {
      const entry: ActivityLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actor: actor || currentAdmin?.name || 'System',
        action,
        entityType,
        entityId,
        details,
      };
      setActivityLogs((prev) => [entry, ...prev].slice(0, 300));
    },
    [currentAdmin, setActivityLogs],
  );

  const loginAdmin = (email: string, pin: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const match = defaultAdminUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.pin === pin.trim(),
    );
    if (!match) {
      logActivity('Failed login attempt', 'Auth', `Email: ${cleanEmail}`, undefined, 'Guest');
      return { ok: false, error: 'Invalid email or security PIN.' };
    }
    setCurrentAdmin(match);
    logActivity('Admin signed in', 'Auth', `${match.name} (${match.role})`, match.id, match.name);
    return { ok: true };
  };

  const logoutAdmin = () => {
    if (currentAdmin) {
      logActivity('Admin signed out', 'Auth', currentAdmin.name, currentAdmin.id, currentAdmin.name);
    }
    setCurrentAdmin(null);
  };

  const createBookingAtomic = (input: CreateBookingInput): CreateBookingResult => {
    // Re-read latest persisted state to guard against simultaneous tab/requests
    const latestCategories = readStorage<RoomCategory[]>('categories', categories);
    const latestRooms = readStorage<RoomUnit[]>('rooms', rooms);
    const latestBookings = readStorage<Booking[]>('bookings', bookings);
    const latestBlocks = readStorage<AvailabilityBlock[]>('blocks', blocks);
    const latestQuotas = readStorage<BookingQuotas>('quotas', quotas);
    const latestRules = readStorage<PricingRule[]>('pricingRules', pricingRules);
    const latestSettings = readStorage<PropertySettings>('settings', settings);

    const guestName = sanitizeText(input.guestName, 120);
    const guestEmail = sanitizeText(input.guestEmail, 160);
    const guestPhone = sanitizeText(input.guestPhone, 30);
    const requests = sanitizeText(input.requests, 600);

    if (!guestName || guestName.length < 2) {
      return { ok: false, error: 'Please enter a valid full name.' };
    }
    if (!isValidEmail(guestEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!isValidPhone(guestPhone)) {
      return { ok: false, error: 'Please enter a valid phone number.' };
    }

    const category = latestCategories.find((c) => c.id === input.categoryId && c.enabled);
    if (!category) {
      return { ok: false, error: 'Selected room category is unavailable.' };
    }

    const check = checkCategoryAvailability({
      category,
      rooms: latestRooms,
      bookings: latestBookings,
      blocks: latestBlocks,
      quotas: latestQuotas,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      roomsRequested: input.roomsCount,
      adults: input.adults,
      children: input.children,
    });

    if (!check.eligible) {
      return {
        ok: false,
        error: check.reason || 'Selected rooms are no longer available.',
        reasonCode: check.reasonCode,
      };
    }

    const assignedRooms = check.availableRooms.slice(0, input.roomsCount);
    const pricing = calculatePriceBreakdown({
      category,
      selectedRooms: assignedRooms,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      roomsCount: input.roomsCount,
      adults: input.adults,
      children: input.children,
      rules: latestRules,
      settings: latestSettings,
    });

    const now = new Date();
    const status: BookingStatus = input.status || 'Pending';
    const holdExpiresAt =
      status === 'Pending'
        ? new Date(now.getTime() + latestQuotas.pendingHoldMinutes * 60 * 1000).toISOString()
        : undefined;

    const booking: Booking = {
      reference: generateBookingReference(),
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      roomIds: assignedRooms.map((r) => r.id),
      roomNumbers: assignedRooms.map((r) => r.roomNumber),
      roomsCount: input.roomsCount,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: nightsBetween(input.checkIn, input.checkOut),
      adults: input.adults,
      children: input.children,
      guestName,
      guestEmail,
      guestPhone,
      requests,
      status,
      paymentStatus: 'Unpaid',
      pricing,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      holdExpiresAt,
    };

    setBookings((prev) => [booking, ...prev]);
    logActivity(
      'Booking created',
      'Booking',
      `${booking.reference} · ${category.name} (${booking.roomNumbers.join(', ')}) · ${booking.checkIn}→${booking.checkOut}`,
      booking.reference,
      input.actor || guestName,
    );

    return { ok: true, booking };
  };

  const updateBookingStatus = (reference: string, status: BookingStatus, actor?: string) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.reference !== reference) return b;
        const updated: Booking = {
          ...b,
          status,
          updatedAt: new Date().toISOString(),
          holdExpiresAt: status === 'Pending' ? b.holdExpiresAt : undefined,
        };
        return updated;
      }),
    );

    const target = bookings.find((b) => b.reference === reference);
    if (target) {
      if (status === 'Checked in') {
        setRooms((prev) =>
          prev.map((r) => (target.roomIds.includes(r.id) ? { ...r, status: 'Occupied' } : r)),
        );
      } else if (status === 'Checked out' || status === 'Cancelled') {
        setRooms((prev) =>
          prev.map((r) =>
            target.roomIds.includes(r.id) && r.status === 'Occupied'
              ? { ...r, status: 'Available' }
              : r,
          ),
        );
      }
    }

    logActivity(
      `Booking ${status.toLowerCase()}`,
      'Booking',
      `${reference} status updated to ${status}`,
      reference,
      actor || currentAdmin?.name || 'Guest',
    );
  };

  const updatePaymentStatus = (reference: string, paymentStatus: PaymentStatus, actor?: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.reference === reference
          ? { ...b, paymentStatus, updatedAt: new Date().toISOString() }
          : b,
      ),
    );
    logActivity(
      'Payment status updated',
      'Booking',
      `${reference} payment marked as ${paymentStatus}`,
      reference,
      actor || currentAdmin?.name || 'Admin',
    );
  };

  const requestBookingModification = (reference: string, note: string) => {
    const clean = sanitizeText(note, 400);
    setBookings((prev) =>
      prev.map((b) =>
        b.reference === reference
          ? { ...b, modificationRequest: clean, updatedAt: new Date().toISOString() }
          : b,
      ),
    );
    logActivity('Modification requested', 'Booking', `${reference}: ${clean}`, reference, 'Guest');
  };

  const lookupBooking = (reference: string, contact: string): Booking | null => {
    const ref = reference.trim().toUpperCase();
    const c = contact.trim().toLowerCase();
    const digits = c.replace(/\D/g, '');
    return (
      bookings.find((b) => {
        if (b.reference.toUpperCase() !== ref) return false;
        const emailMatch = b.guestEmail.toLowerCase() === c;
        const phoneDigits = b.guestPhone.replace(/\D/g, '');
        const phoneMatch = digits.length >= 6 && phoneDigits.endsWith(digits.slice(-8));
        return emailMatch || phoneMatch;
      }) || null
    );
  };

  const addWaitlistRequest = (
    req: Omit<WaitlistRequest, 'id' | 'status' | 'createdAt'>,
  ): WaitlistRequest => {
    const item: WaitlistRequest = {
      ...req,
      name: sanitizeText(req.name, 120),
      email: sanitizeText(req.email, 160),
      phone: sanitizeText(req.phone, 30),
      message: sanitizeText(req.message, 500),
      id: `WL-${Date.now().toString(36).toUpperCase()}`,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    setWaitlist((prev) => [item, ...prev]);
    logActivity(
      'Waitlist request submitted',
      'Waitlist',
      `${item.name} · ${item.preferredCategoryName} (${item.checkIn}→${item.checkOut})`,
      item.id,
      item.name,
    );
    return item;
  };

  const updateWaitlistStatus = (id: string, status: WaitlistStatus, adminNotes?: string) => {
    setWaitlist((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, status, adminNotes: adminNotes !== undefined ? sanitizeText(adminNotes, 300) : w.adminNotes }
          : w,
      ),
    );
    logActivity('Waitlist updated', 'Waitlist', `${id} → ${status}`, id);
  };

  const convertWaitlistToBooking = (id: string): CreateBookingResult => {
    const req = waitlist.find((w) => w.id === id);
    if (!req) return { ok: false, error: 'Waitlist request not found.' };

    const result = createBookingAtomic({
      categoryId: req.preferredCategoryId,
      checkIn: req.checkIn,
      checkOut: req.checkOut,
      roomsCount: req.roomsCount,
      adults: req.adults,
      children: req.children,
      guestName: req.name,
      guestEmail: req.email,
      guestPhone: req.phone,
      requests: req.message ? `[From Waitlist ${req.id}] ${req.message}` : `Converted from Waitlist ${req.id}`,
      status: 'Confirmed',
      actor: currentAdmin?.name || 'Admin',
    });

    if (result.ok) {
      setWaitlist((prev) =>
        prev.map((w) =>
          w.id === id
            ? { ...w, status: 'Converted', convertedBookingRef: result.booking.reference }
            : w,
        ),
      );
      logActivity(
        'Waitlist converted',
        'Waitlist',
        `${req.id} converted to booking ${result.booking.reference}`,
        req.id,
      );
    }
    return result;
  };

  const saveCategory = (cat: RoomCategory) => {
    setCategories((prev) =>
      prev.some((c) => c.id === cat.id) ? prev.map((c) => (c.id === cat.id ? cat : c)) : [...prev, cat],
    );
    logActivity('Category saved', 'Category', `${cat.name} (₹${cat.basePrice}/night)`, cat.id);
  };

  const deleteCategory = (id: string) => {
    const hasRooms = rooms.some((r) => r.categoryId === id);
    if (hasRooms) {
      return { ok: false, error: 'Reassign or remove rooms in this category before deleting it.' };
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    logActivity('Category deleted', 'Category', id, id);
    return { ok: true };
  };

  const saveRoom = (room: RoomUnit) => {
    if (!rooms.some((r) => r.id === room.id) && rooms.length >= 100) {
      return;
    }
    setRooms((prev) =>
      prev.some((r) => r.id === room.id) ? prev.map((r) => (r.id === room.id ? room : r)) : [...prev, room],
    );
    logActivity('Room saved', 'Room', `Room ${room.roomNumber} (${room.status})`, room.id);
  };

  const updateRoom = (id: string, patch: Partial<RoomUnit>) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    logActivity('Room updated', 'Room', `Room ${id} updated`, id);
  };

  const deleteRoom = (id: string) => {
    if (rooms.length <= 10) {
      return { ok: false, error: 'Hill House inventory requires a minimum of 10 rooms.' };
    }
    const hasActiveBooking = bookings.some(
      (b) => b.status !== 'Cancelled' && b.status !== 'Checked out' && b.roomIds.includes(id),
    );
    if (hasActiveBooking) {
      return { ok: false, error: 'Cannot delete a room with active or upcoming bookings.' };
    }
    setRooms((prev) => prev.filter((r) => r.id !== id));
    logActivity('Room deleted', 'Room', `Room ${id} removed`, id);
    return { ok: true };
  };

  const bulkGenerateRooms = (categoryId: string, count: number, startNumber = 601) => {
    const availableCapacity = 100 - rooms.length;
    if (availableCapacity <= 0) {
      return { ok: false, added: 0, error: 'Maximum inventory limit of 100 rooms reached.' };
    }
    const toAdd = Math.min(count, availableCapacity);
    const existingNums = new Set(rooms.map((r) => r.roomNumber));
    const created: RoomUnit[] = [];
    let num = startNumber;
    while (created.length < toAdd) {
      const candidate = String(num);
      if (!existingNums.has(candidate)) {
        existingNums.add(candidate);
        created.push({
          id: `rm-${candidate}-${Date.now().toString(36).slice(-4)}`,
          roomNumber: candidate,
          categoryId,
          floor: num < 200 ? 'Ground Floor' : num < 300 ? 'First Floor' : 'Upper Wing',
          status: 'Available',
          enabled: true,
        });
      }
      num++;
    }
    setRooms((prev) => [...prev, ...created]);
    logActivity('Bulk rooms added', 'Room', `Added ${created.length} rooms to ${categoryId}`);
    return { ok: true, added: created.length };
  };

  const addAvailabilityBlock = (block: Omit<AvailabilityBlock, 'id'>) => {
    const newBlock: AvailabilityBlock = { ...block, id: `blk-${Date.now()}` };
    setBlocks((prev) => [newBlock, ...prev]);
    logActivity('Availability blocked', 'Room', `${block.date} (${block.type}): ${block.reason}`);
  };

  const removeAvailabilityBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    logActivity('Availability block removed', 'Room', id, id);
  };

  const updateQuotas = (next: BookingQuotas) => {
    setQuotas(next);
    logActivity('Quotas updated', 'Quota', `Max rooms/booking: ${next.maxRoomsPerBooking}, Min stay: ${next.minStayNights}`);
  };

  const savePricingRule = (rule: PricingRule) => {
    setPricingRules((prev) =>
      prev.some((r) => r.id === rule.id) ? prev.map((r) => (r.id === rule.id ? rule : r)) : [...prev, rule],
    );
    logActivity('Pricing rule saved', 'Pricing', rule.name, rule.id);
  };

  const deletePricingRule = (id: string) => {
    setPricingRules((prev) => prev.filter((r) => r.id !== id));
    logActivity('Pricing rule deleted', 'Pricing', id, id);
  };

  const updateSettings = (next: PropertySettings) => {
    setSettings(next);
    logActivity('Settings updated', 'Settings', `Tax: ${next.taxRatePercent}% ${next.taxName}`);
  };

  const saveStory = (page: ContentPage) => {
    setStories((prev) =>
      prev.some((p) => p.slug === page.slug) ? prev.map((p) => (p.slug === page.slug ? page : p)) : [page, ...prev],
    );
  };

  const saveExperience = (page: ContentPage) => {
    setExperiences((prev) =>
      prev.some((p) => p.slug === page.slug) ? prev.map((p) => (p.slug === page.slug ? page : p)) : [page, ...prev],
    );
  };

  const addGalleryItem = (item: Omit<GalleryItem, 'id'>) => {
    setGallery((prev) => [{ ...item, id: `gal-${Date.now()}` }, ...prev]);
  };

  const removeGalleryItem = (id: string) => {
    setGallery((prev) => prev.filter((g) => g.id !== id));
  };

  const subscribeNewsletter = (email: string, name?: string) => {
    const clean = email.trim().toLowerCase();
    if (!isValidEmail(clean)) return { ok: false, error: 'Please enter a valid email address.' };
    if (newsletters.some((n) => n.email.toLowerCase() === clean)) {
      return { ok: false, error: 'This email is already subscribed.' };
    }
    setNewsletters((prev) => [
      { id: `nl-${Date.now()}`, email: clean, name: name ? sanitizeText(name, 80) : undefined, createdAt: new Date().toISOString() },
      ...prev,
    ]);
    return { ok: true };
  };

  const submitInquiry = (inquiry: Omit<GuestInquiry, 'id' | 'status' | 'createdAt'>) => {
    const item: GuestInquiry = {
      ...inquiry,
      name: sanitizeText(inquiry.name, 100),
      email: sanitizeText(inquiry.email, 160),
      phone: sanitizeText(inquiry.phone, 30),
      subject: sanitizeText(inquiry.subject, 160),
      message: sanitizeText(inquiry.message, 800),
      id: `INQ-${Date.now().toString(36).toUpperCase()}`,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    setInquiries((prev) => [item, ...prev]);
    return item;
  };

  const markInquiryReplied = (id: string) => {
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'Replied' } : i)));
  };

  const addComment = (pageSlug: string, author: string, body: string): PageComment => {
    const comment: PageComment = {
      id: `cmt-${Date.now().toString(36)}`,
      pageSlug,
      author: sanitizeText(author, 80) || 'Guest',
      body: sanitizeText(body, 600),
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [comment, ...prev]);
    return comment;
  };

  return (
    <HotelContext.Provider
      value={{
        categories,
        rooms,
        blocks,
        quotas,
        pricingRules,
        settings,
        bookings,
        waitlist,
        stories,
        experiences,
        gallery,
        newsletters,
        inquiries,
        activityLogs,
        currentAdmin,
        loginAdmin,
        logoutAdmin,
        createBookingAtomic,
        updateBookingStatus,
        updatePaymentStatus,
        requestBookingModification,
        lookupBooking,
        addWaitlistRequest,
        updateWaitlistStatus,
        convertWaitlistToBooking,
        saveCategory,
        deleteCategory,
        saveRoom,
        updateRoom,
        deleteRoom,
        bulkGenerateRooms,
        addAvailabilityBlock,
        removeAvailabilityBlock,
        updateQuotas,
        savePricingRule,
        deletePricingRule,
        updateSettings,
        saveStory,
        saveExperience,
        addGalleryItem,
        removeGalleryItem,
        subscribeNewsletter,
        submitInquiry,
        markInquiryReplied,
        comments,
        addComment,
      }}
    >
      {children}
    </HotelContext.Provider>
  );
}

export function useHotel() {
  const ctx = useContext(HotelContext);
  if (!ctx) throw new Error('useHotel must be used within HotelProvider');
  return ctx;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
