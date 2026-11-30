import { FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  CalendarX,
  CheckCircle2,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { isBookingHoldingInventory, todayStr } from '../engine';
import { slugify, useHotel } from '../store';
import {
  BookingStatus,
  ContentPage,
  PaymentStatus,
  PricingRule,
  RoomCategory,
  RoomStatus,
  RoomUnit,
  WaitlistStatus,
} from '../types';
import { AvailabilityCalendar } from '../components/AvailabilityCalendar';
import { Empty } from '../components/Layout';
import { useToast } from '../components/Toast';
import { ContentForm } from './ContentPages';

type AdminTab =
  | 'Overview'
  | 'Bookings'
  | 'Rooms'
  | 'Availability'
  | 'Quotas'
  | 'Waitlist'
  | 'Pricing'
  | 'Reports & Content';

export function AdminPage() {
  const {
    currentAdmin,
    loginAdmin,
    logoutAdmin,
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
    inquiries,
    newsletters,
    activityLogs,
    updateBookingStatus,
    updatePaymentStatus,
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
    updateWaitlistStatus,
    convertWaitlistToBooking,
    markInquiryReplied,
  } = useHotel();

  const { toast } = useToast();
  const [tab, setTab] = useState<AdminTab>('Overview');

  // Auth form state
  const [loginEmail, setLoginEmail] = useState('admin@hillhouse.in');
  const [loginPin, setLoginPin] = useState('');

  // Booking filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('All');
  const [bookingCatFilter, setBookingCatFilter] = useState<string>('All');

  // Waitlist filter
  const [waitlistFilter, setWaitlistFilter] = useState<string>('All');

  // Modals
  const [addingRoom, setAddingRoom] = useState(false);
  const [bulkModal, setBulkModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<RoomCategory | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);
  const [editingContent, setEditingContent] = useState<{
    type: 'story' | 'experience';
    page: ContentPage;
  } | null>(null);

  // Availability calendar preview state
  const [calIn, setCalIn] = useState(todayStr());
  const [calOut, setCalOut] = useState('');

  const today = todayStr();
  const monthPrefix = today.slice(0, 7);

  const metrics = useMemo(() => {
    const totalRooms = rooms.length;
    const maintenanceRooms = rooms.filter(
      (r) => r.status === 'Maintenance' || r.status === 'Temporarily Blocked',
    ).length;
    const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
    const activeBookings = bookings.filter((b) => isBookingHoldingInventory(b));
    const bookedRoomIds = new Set(activeBookings.flatMap((b) => b.roomIds));
    const bookedRooms = bookedRoomIds.size;
    const availableRooms = Math.max(0, totalRooms - maintenanceRooms - Math.max(occupiedRooms, bookedRooms));

    const todaysCheckIns = bookings.filter(
      (b) => b.checkIn === today && b.status !== 'Cancelled',
    ).length;
    const todaysCheckOuts = bookings.filter(
      (b) => b.checkOut === today && b.status !== 'Cancelled',
    ).length;
    const upcomingReservations = bookings.filter(
      (b) => b.checkIn > today && b.status !== 'Cancelled',
    ).length;

    const monthlyRevenue = bookings
      .filter((b) => b.status !== 'Cancelled' && b.checkIn.startsWith(monthPrefix))
      .reduce((sum, b) => sum + b.pricing.finalTotal, 0);

    const operational = Math.max(1, totalRooms - maintenanceRooms);
    const occupancyPct = Math.min(100, Math.round((Math.max(occupiedRooms, bookedRooms) / operational) * 100));
    const pendingWaitlist = waitlist.filter((w) => w.status === 'Pending').length;

    return {
      totalRooms,
      availableRooms,
      bookedRooms,
      occupiedRooms,
      maintenanceRooms,
      todaysCheckIns,
      todaysCheckOuts,
      upcomingReservations,
      totalBookings: bookings.length,
      monthlyRevenue,
      occupancyPct,
      pendingWaitlist,
    };
  }, [rooms, bookings, waitlist, today, monthPrefix]);

  function handleLogin(e: FormEvent) {
    e.preventDefault();
    const res = loginAdmin(loginEmail, loginPin);
    if (!res.ok) {
      toast(res.error || 'Login failed', 'error');
    } else {
      toast('Signed in to Hill House Admin.', 'success');
      setLoginPin('');
    }
  }

  if (!currentAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#efeee8] px-6 py-12">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl border border-forest/15 bg-white p-8 shadow-lg"
        >
          <div className="flex items-center gap-3 text-forest">
            <span className="grid size-11 place-items-center rounded-full bg-forest text-white">
              <Lock size={18} />
            </span>
            <div>
              <p className="font-display text-2xl font-medium tracking-[.14em]">HILL HOUSE</p>
              <p className="text-[10px] uppercase tracking-widest text-charcoal/50">
                Property Management Sign-in
              </p>
            </div>
          </div>

          <div className="mt-7 space-y-4">
            <label className="field">
              <span>Staff Email</span>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Security PIN</span>
              <input
                type="password"
                required
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                placeholder="Enter 4-digit PIN"
              />
            </label>
          </div>

          <button
            type="submit"
            className="mt-6 w-full rounded-full bg-forest py-3.5 text-xs font-semibold text-white transition hover:bg-olive"
          >
            Sign In to Dashboard
          </button>

          <div className="mt-6 rounded-2xl bg-cream p-4 text-[11px] leading-5 text-charcoal/70">
            <p className="font-semibold text-forest">Configured Staff Accounts:</p>
            <p>Super Admin: admin@hillhouse.in · PIN: 2026</p>
            <p>Front Desk: frontdesk@hillhouse.in · PIN: 1111</p>
            <p>Revenue Manager: revenue@hillhouse.in · PIN: 2222</p>
          </div>

          <div className="mt-5 text-center">
            <Link to="/" className="text-xs text-forest underline">
              ← Return to public website
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => {
    const q = bookingSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.reference.toLowerCase().includes(q) ||
      b.guestName.toLowerCase().includes(q) ||
      b.guestPhone.toLowerCase().includes(q);
    const matchesStatus = bookingStatusFilter === 'All' || b.status === bookingStatusFilter;
    const matchesCat = bookingCatFilter === 'All' || b.categoryId === bookingCatFilter;
    return matchesSearch && matchesStatus && matchesCat;
  });

  const filteredWaitlist = waitlist.filter(
    (w) => waitlistFilter === 'All' || w.status === waitlistFilter,
  );

  function handleAddRoom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rooms.length >= 100) {
      toast('Maximum inventory of 100 rooms reached.', 'error');
      return;
    }
    const data = new FormData(e.currentTarget);
    const roomNumber = String(data.get('roomNumber')).trim();
    if (rooms.some((r) => r.roomNumber === roomNumber)) {
      toast(`Room ${roomNumber} already exists.`, 'error');
      return;
    }
    const unit: RoomUnit = {
      id: `rm-${roomNumber}-${Date.now().toString(36).slice(-4)}`,
      roomNumber,
      categoryId: String(data.get('categoryId')),
      floor: String(data.get('floor')) || 'Ground Floor',
      status: String(data.get('status')) as RoomStatus,
      priceOverride: data.get('priceOverride') ? Number(data.get('priceOverride')) : undefined,
      notes: String(data.get('notes') || ''),
      enabled: true,
    };
    saveRoom(unit);
    toast(`Room ${roomNumber} added.`, 'success');
    setAddingRoom(false);
  }

  function handleBulkGenerate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const res = bulkGenerateRooms(
      String(data.get('categoryId')),
      Number(data.get('count')),
      Number(data.get('startNumber')) || 601,
    );
    if (res.ok) {
      toast(`Added ${res.added} rooms to inventory.`, 'success');
      setBulkModal(false);
    } else {
      toast(res.error || 'Could not add rooms.', 'error');
    }
  }

  function handleSaveCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get('name')).trim();
    const facilities = String(data.get('facilities'))
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const photos = String(data.get('photos'))
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const cat: RoomCategory = {
      id: editingCategory?.id || `cat-${slugify(name)}-${Date.now().toString(36).slice(-3)}`,
      slug: editingCategory?.slug || slugify(name),
      name,
      description: String(data.get('description')),
      basePrice: Number(data.get('basePrice')),
      bedType: String(data.get('bedType')),
      maxAdults: Number(data.get('maxAdults')),
      maxChildren: Number(data.get('maxChildren')),
      maxGuests: Number(data.get('maxGuests')),
      maxRoomsPerBooking: Number(data.get('maxRoomsPerBooking')),
      facilities: facilities.length ? facilities : ['Breakfast included', 'Wi-Fi'],
      photos: photos.length ? photos : ['/images/hill-house-room.png'],
      enabled: true,
    };
    saveCategory(cat);
    toast(`Category "${cat.name}" saved.`, 'success');
    setEditingCategory(null);
    setAddingCategory(false);
  }

  function handleAddBlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const target = String(data.get('target'));
    addAvailabilityBlock({
      date: String(data.get('date')),
      type: String(data.get('type')) as 'Blocked' | 'Maintenance' | 'Restricted',
      reason: String(data.get('reason')),
      roomId: target.startsWith('room:') ? target.replace('room:', '') : undefined,
      categoryId: target.startsWith('cat:') ? target.replace('cat:', '') : undefined,
    });
    toast('Availability block added.', 'success');
    e.currentTarget.reset();
  }

  function handleSaveQuotas(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    updateQuotas({
      ...quotas,
      maxRoomsPerBooking: Number(data.get('maxRoomsPerBooking')),
      maxBookingsPerDay: Number(data.get('maxBookingsPerDay')),
      dailyRoomAllocation: Number(data.get('dailyRoomAllocation')),
      monthlyRoomAllocation: Number(data.get('monthlyRoomAllocation')),
      advanceBookingMaxDays: Number(data.get('advanceBookingMaxDays')),
      minStayNights: Number(data.get('minStayNights')),
      maxStayNights: Number(data.get('maxStayNights')),
      pendingHoldMinutes: Number(data.get('pendingHoldMinutes')),
    });
    toast('Booking quotas updated.', 'success');
  }

  function handleAddPricingRule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const rule: PricingRule = {
      id: `rule-${Date.now()}`,
      name: String(data.get('name')),
      type: String(data.get('type')) as PricingRule['type'],
      categoryId: String(data.get('categoryId')) || undefined,
      startDate: String(data.get('startDate')) || undefined,
      endDate: String(data.get('endDate')) || undefined,
      daysOfWeek:
        String(data.get('type')) === 'Weekend' ? [5, 6] : undefined,
      adjustmentType: String(data.get('adjustmentType')) as PricingRule['adjustmentType'],
      value: Number(data.get('value')),
      enabled: true,
    };
    savePricingRule(rule);
    toast('Pricing rule added.', 'success');
    e.currentTarget.reset();
  }

  function handleSaveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    updateSettings({
      ...settings,
      taxName: String(data.get('taxName')),
      taxRatePercent: Number(data.get('taxRatePercent')),
      extraGuestChargePerNight: Number(data.get('extraGuestChargePerNight')),
      serviceFeePerNight: Number(data.get('serviceFeePerNight')),
      discountPercent: Number(data.get('discountPercent')),
      paymentGatewayMode: String(data.get('paymentGatewayMode')) as typeof settings.paymentGatewayMode,
      phone: String(data.get('phone')),
      email: String(data.get('email')),
    });
    toast('Property & tax settings saved.', 'success');
  }

  const tabs: AdminTab[] = [
    'Overview',
    'Bookings',
    'Rooms',
    'Availability',
    'Quotas',
    'Waitlist',
    'Pricing',
    'Reports & Content',
  ];

  return (
    <div className="min-h-screen bg-[#efeee8] pb-20">
      <header className="bg-forest px-6 py-5 text-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-display text-2xl font-medium tracking-[.14em]">HILL HOUSE · ADMIN</p>
            <p className="mt-0.5 flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/60">
              <ShieldCheck size={12} className="text-gold" /> {currentAdmin.name} ({currentAdmin.role})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded-full border border-white/25 px-4 py-2 text-xs text-white hover:bg-white/10"
            >
              View Website
            </Link>
            <button
              type="button"
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs text-white hover:bg-white/20"
            >
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-6 py-8">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {tabs.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-medium transition ${
                tab === item
                  ? 'bg-forest text-white shadow-sm'
                  : 'bg-white text-forest hover:bg-beige/50'
              }`}
            >
              {item}
              {item === 'Waitlist' && metrics.pendingWaitlist > 0 && (
                <span className="ml-2 rounded-full bg-gold px-1.5 py-0.5 text-[10px] text-forest">
                  {metrics.pendingWaitlist}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 1. OVERVIEW */}
        {tab === 'Overview' && (
          <section className="mt-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Total Rooms', `${metrics.totalRooms} / 100`, 'Configured inventory'],
                ['Available Rooms', metrics.availableRooms, 'Operational & unbooked'],
                ['Booked / Occupied', `${metrics.bookedRooms} / ${metrics.occupiedRooms}`, `${metrics.occupancyPct}% occupancy`],
                ['Maintenance / Blocked', metrics.maintenanceRooms, 'Excluded from availability'],
                ["Today's Check-ins", metrics.todaysCheckIns, today],
                ["Today's Check-outs", metrics.todaysCheckOuts, today],
                ['Monthly Revenue', `₹${metrics.monthlyRevenue.toLocaleString('en-IN')}`, `${metrics.upcomingReservations} upcoming stays`],
                ['Pending Waitlist', metrics.pendingWaitlist, `${metrics.totalBookings} total bookings`],
              ].map(([label, val, sub]) => (
                <div key={String(label)} className="rounded-2xl border border-forest/10 bg-white p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-charcoal/45">
                    {label}
                  </p>
                  <p className="mt-2 font-serif text-4xl text-forest">{val}</p>
                  <p className="mt-1 text-[11px] text-charcoal/50">{sub}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-forest/10 bg-white p-6">
                <h2 className="font-serif text-2xl text-forest">Recent Reservations</h2>
                <div className="mt-4 space-y-3">
                  {bookings.length === 0 ? (
                    <p className="text-xs text-charcoal/50">No reservations recorded yet.</p>
                  ) : (
                    bookings.slice(0, 5).map((b) => (
                      <div
                        key={b.reference}
                        className="flex items-center justify-between border-t border-forest/8 pt-3 text-xs"
                      >
                        <div>
                          <p className="font-medium text-forest">
                            {b.guestName} · {b.reference}
                          </p>
                          <p className="text-charcoal/50">
                            {b.categoryName} ({b.roomNumbers.join(', ')}) · {b.checkIn} → {b.checkOut}
                          </p>
                        </div>
                        <span className="rounded-full bg-beige px-3 py-1 text-[10px] text-forest">
                          {b.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-forest/10 bg-white p-6">
                <h2 className="font-serif text-2xl text-forest">Pending Waitlist & Inquiries</h2>
                <div className="mt-4 space-y-3">
                  {waitlist.slice(0, 4).map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between border-t border-forest/8 pt-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-forest">{w.name}</p>
                        <p className="text-charcoal/50">
                          {w.preferredCategoryName} · {w.checkIn} → {w.checkOut}
                        </p>
                      </div>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] text-amber-800">
                        {w.status}
                      </span>
                    </div>
                  ))}
                  {waitlist.length === 0 && (
                    <p className="text-xs text-charcoal/50">No waitlist requests yet.</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 2. BOOKINGS */}
        {tab === 'Bookings' && (
          <section className="mt-7 space-y-5">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4">
              <div className="relative min-w-[220px] flex-1">
                <Search size={14} className="absolute left-3 top-3 text-charcoal/40" />
                <input
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search booking ID, guest name, phone..."
                  className="w-full rounded-xl border border-forest/15 py-2 pl-9 pr-3 text-xs focus:border-gold focus:outline-none"
                />
              </div>
              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value)}
                className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
              >
                <option value="All">All Statuses</option>
                {(['Pending', 'Confirmed', 'Checked in', 'Checked out', 'Cancelled'] as BookingStatus[]).map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
              <select
                value={bookingCatFilter}
                onChange={(e) => setBookingCatFilter(e.target.value)}
                className="rounded-xl border border-forest/15 px-3 py-2 text-xs"
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              {filteredBookings.length === 0 ? (
                <Empty text="No bookings match your filters." />
              ) : (
                filteredBookings.map((b) => (
                  <div
                    key={b.reference}
                    className="grid gap-4 rounded-2xl border border-forest/10 bg-white p-5 lg:grid-cols-[1.2fr_1fr_.8fr_auto] lg:items-center"
                  >
                    <div>
                      <p className="font-medium text-forest">
                        {b.guestName}{' '}
                        <span className="text-xs font-normal text-charcoal/50">({b.reference})</span>
                      </p>
                      <p className="mt-1 text-[11px] text-charcoal/55">
                        {b.guestEmail} · {b.guestPhone}
                      </p>
                      {b.requests && (
                        <p className="mt-1 text-[11px] italic text-charcoal/60">
                          Note: {b.requests}
                        </p>
                      )}
                      {b.modificationRequest && (
                        <p className="mt-1 text-[11px] font-medium text-amber-800">
                          Mod Request: {b.modificationRequest}
                        </p>
                      )}
                    </div>

                    <div className="text-xs">
                      <p className="font-medium text-forest">
                        {b.categoryName} ({b.roomsCount} rm: {b.roomNumbers.join(', ')})
                      </p>
                      <p className="text-charcoal/55">
                        {b.checkIn} → {b.checkOut} ({b.nights}N · {b.adults}A/{b.children}C)
                      </p>
                      <p className="mt-1 font-medium text-forest">
                        ₹{b.pricing.finalTotal.toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 text-xs">
                      <select
                        aria-label={`Booking status for ${b.reference}`}
                        value={b.status}
                        onChange={(e) =>
                          updateBookingStatus(b.reference, e.target.value as BookingStatus)
                        }
                        className="rounded-lg border border-forest/15 px-3 py-1.5 text-xs"
                      >
                        {(['Pending', 'Confirmed', 'Checked in', 'Checked out', 'Cancelled'] as BookingStatus[]).map(
                          (s) => (
                            <option key={s}>{s}</option>
                          ),
                        )}
                      </select>
                      <select
                        aria-label={`Payment status for ${b.reference}`}
                        value={b.paymentStatus}
                        onChange={(e) =>
                          updatePaymentStatus(b.reference, e.target.value as PaymentStatus)
                        }
                        className="rounded-lg border border-forest/15 px-3 py-1.5 text-xs"
                      >
                        {(['Unpaid', 'Pending Verification', 'Paid', 'Refunded'] as PaymentStatus[]).map(
                          (p) => (
                            <option key={p}>{p}</option>
                          ),
                        )}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* 3. ROOMS & CATEGORIES (10-100 ROOMS) */}
        {tab === 'Rooms' && (
          <section className="mt-7 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="eyebrow">Dynamic Inventory (10–100 Rooms)</p>
                <h2 className="mt-1 font-serif text-3xl text-forest">
                  {rooms.length} Rooms across {categories.length} Categories
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setAddingCategory(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest/25 bg-white px-4 py-2.5 text-xs font-medium text-forest"
                >
                  <Plus size={14} /> Add Category
                </button>
                <button
                  onClick={() => setBulkModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest/25 bg-white px-4 py-2.5 text-xs font-medium text-forest"
                >
                  <Plus size={14} /> Bulk Generate Rooms
                </button>
                <button
                  onClick={() => setAddingRoom(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2.5 text-xs font-medium text-white"
                >
                  <Plus size={14} /> Add Single Room
                </button>
              </div>
            </div>

            {/* Categories */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => {
                const count = rooms.filter((r) => r.categoryId === cat.id).length;
                return (
                  <div key={cat.id} className="rounded-2xl border border-forest/10 bg-white p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-2xl text-forest">{cat.name}</h3>
                        <p className="text-xs text-charcoal/55">
                          ₹{cat.basePrice.toLocaleString('en-IN')}/night · {count} rooms
                        </p>
                        <p className="mt-1 text-[11px] text-charcoal/50">
                          Max {cat.maxGuests} guests ({cat.maxAdults}A/{cat.maxChildren}C) · Max{' '}
                          {cat.maxRoomsPerBooking}/booking
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setEditingCategory(cat)}
                          className="rounded-lg border border-forest/15 px-2.5 py-1 text-[10px] text-forest"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            const res = deleteCategory(cat.id);
                            if (!res.ok) toast(res.error || 'Error', 'error');
                          }}
                          className="rounded-lg border border-red-200 px-2 py-1 text-[10px] text-red-700"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Individual Room Units */}
            <div className="rounded-3xl border border-forest/10 bg-white p-6">
              <h3 className="font-serif text-2xl text-forest">Individual Room Units</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {rooms.map((rm) => {
                  const cat = categories.find((c) => c.id === rm.categoryId);
                  return (
                    <div
                      key={rm.id}
                      className="rounded-2xl border border-forest/10 bg-cream/40 p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="font-serif text-xl text-forest">
                          Room {rm.roomNumber}
                        </strong>
                        <button
                          onClick={() => {
                            const res = deleteRoom(rm.id);
                            if (!res.ok) toast(res.error || 'Cannot delete', 'error');
                            else toast(`Room ${rm.roomNumber} removed.`, 'info');
                          }}
                          title="Delete room"
                          className="text-charcoal/40 hover:text-red-700"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <p className="text-[11px] text-charcoal/60">
                        {cat?.name || 'Uncategorized'} · {rm.floor}
                      </p>
                      <select
                        value={rm.status}
                        onChange={(e) => updateRoom(rm.id, { status: e.target.value as RoomStatus })}
                        className="mt-3 w-full rounded-lg border border-forest/15 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option>Available</option>
                        <option>Booked</option>
                        <option>Occupied</option>
                        <option>Maintenance</option>
                        <option>Temporarily Blocked</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 4. AVAILABILITY & BLOCKS */}
        {tab === 'Availability' && (
          <section className="mt-7 grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
            <AvailabilityCalendar
              checkIn={calIn}
              checkOut={calOut}
              onSelectRange={(ci, co) => {
                setCalIn(ci);
                setCalOut(co);
              }}
            />

            <div className="space-y-6">
              <form
                onSubmit={handleAddBlock}
                className="rounded-3xl border border-forest/10 bg-white p-6"
              >
                <h2 className="font-serif text-2xl text-forest">Block Dates / Maintenance</h2>
                <div className="mt-4 grid gap-3">
                  <label className="field">
                    <span>Date</span>
                    <input type="date" required name="date" defaultValue={calIn || today} />
                  </label>
                  <label className="field">
                    <span>Scope</span>
                    <select name="target">
                      <option value="all">Entire Property</option>
                      {categories.map((c) => (
                        <option key={c.id} value={`cat:${c.id}`}>
                          Category: {c.name}
                        </option>
                      ))}
                      {rooms.map((r) => (
                        <option key={r.id} value={`room:${r.id}`}>
                          Room {r.roomNumber}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Block Type</span>
                    <select name="type">
                      <option>Blocked</option>
                      <option>Maintenance</option>
                      <option>Restricted</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Reason</span>
                    <input required name="reason" placeholder="Private buyout, plumbing work..." />
                  </label>
                </div>
                <button className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3 text-xs font-semibold text-white">
                  <CalendarX size={14} /> Apply Date Block
                </button>
              </form>

              <div className="rounded-3xl border border-forest/10 bg-white p-6">
                <h3 className="font-serif text-2xl text-forest">Active Date Blocks</h3>
                <div className="mt-4 space-y-2.5">
                  {blocks.length === 0 ? (
                    <p className="text-xs text-charcoal/50">No date blocks configured.</p>
                  ) : (
                    blocks.map((blk) => (
                      <div
                        key={blk.id}
                        className="flex items-center justify-between rounded-xl bg-cream p-3 text-xs"
                      >
                        <div>
                          <p className="font-medium text-forest">
                            {blk.date} · {blk.type}
                          </p>
                          <p className="text-charcoal/60">{blk.reason}</p>
                        </div>
                        <button
                          onClick={() => removeAvailabilityBlock(blk.id)}
                          className="text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. QUOTAS */}
        {tab === 'Quotas' && (
          <section className="mt-7 grid gap-8 lg:grid-cols-2">
            <form
              onSubmit={handleSaveQuotas}
              className="rounded-3xl border border-forest/10 bg-white p-7"
            >
              <h2 className="font-serif text-3xl text-forest">Booking Quotas & Stay Rules</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="field">
                  <span>Max Rooms / Booking</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    name="maxRoomsPerBooking"
                    defaultValue={quotas.maxRoomsPerBooking}
                  />
                </label>
                <label className="field">
                  <span>Max Bookings / Day</span>
                  <input
                    type="number"
                    min={1}
                    name="maxBookingsPerDay"
                    defaultValue={quotas.maxBookingsPerDay}
                  />
                </label>
                <label className="field">
                  <span>Daily Room Allocation</span>
                  <input
                    type="number"
                    min={1}
                    name="dailyRoomAllocation"
                    defaultValue={quotas.dailyRoomAllocation}
                  />
                </label>
                <label className="field">
                  <span>Monthly Room Allocation</span>
                  <input
                    type="number"
                    min={1}
                    name="monthlyRoomAllocation"
                    defaultValue={quotas.monthlyRoomAllocation}
                  />
                </label>
                <label className="field">
                  <span>Min Stay (Nights)</span>
                  <input
                    type="number"
                    min={1}
                    name="minStayNights"
                    defaultValue={quotas.minStayNights}
                  />
                </label>
                <label className="field">
                  <span>Max Stay (Nights)</span>
                  <input
                    type="number"
                    min={1}
                    name="maxStayNights"
                    defaultValue={quotas.maxStayNights}
                  />
                </label>
                <label className="field">
                  <span>Advance Booking Max (Days)</span>
                  <input
                    type="number"
                    min={1}
                    name="advanceBookingMaxDays"
                    defaultValue={quotas.advanceBookingMaxDays}
                  />
                </label>
                <label className="field">
                  <span>Pending Hold Window (Min)</span>
                  <input
                    type="number"
                    min={5}
                    name="pendingHoldMinutes"
                    defaultValue={quotas.pendingHoldMinutes}
                  />
                </label>
              </div>
              <button className="mt-6 w-full rounded-full bg-forest py-3.5 text-xs font-semibold text-white">
                Save Quota Rules
              </button>
            </form>

            <div className="rounded-3xl border border-forest/10 bg-white p-7">
              <h2 className="font-serif text-3xl text-forest">Category Daily Quotas</h2>
              <p className="mt-1 text-xs text-charcoal/55">
                Limit maximum rooms booked per day per category (0 = unlimited up to inventory).
              </p>
              <div className="mt-6 space-y-4">
                {categories.map((cat) => (
                  <div key={cat.id} className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-forest">{cat.name}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={quotas.categoryQuotas[cat.id] ?? 0}
                      onChange={(e) =>
                        updateQuotas({
                          ...quotas,
                          categoryQuotas: {
                            ...quotas.categoryQuotas,
                            [cat.id]: Number(e.target.value),
                          },
                        })
                      }
                      className="w-24 rounded-xl border border-forest/15 px-3 py-2 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 6. WAITLIST */}
        {tab === 'Waitlist' && (
          <section className="mt-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif text-3xl text-forest">Waitlist & Exception Requests</h2>
              <select
                value={waitlistFilter}
                onChange={(e) => setWaitlistFilter(e.target.value)}
                className="rounded-xl border border-forest/15 bg-white px-4 py-2 text-xs"
              >
                <option value="All">All Waitlist Requests</option>
                {(['Pending', 'Contacted', 'Approved', 'Converted', 'Rejected'] as WaitlistStatus[]).map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </div>

            {filteredWaitlist.length === 0 ? (
              <Empty text="No waitlist requests found." />
            ) : (
              <div className="space-y-3">
                {filteredWaitlist.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-5"
                  >
                    <div className="text-xs">
                      <p className="font-medium text-forest">
                        {w.name} <span className="text-charcoal/45">({w.id})</span>
                      </p>
                      <p className="text-charcoal/60">
                        {w.email} · {w.phone}
                      </p>
                      <p className="mt-1 text-forest">
                        {w.preferredCategoryName} · {w.roomsCount} rm · {w.checkIn} → {w.checkOut}
                      </p>
                      <p className="mt-1 text-[11px] text-red-700">Reason: {w.reason}</p>
                      {w.convertedBookingRef && (
                        <p className="mt-1 font-medium text-emerald-700">
                          Converted to Booking: {w.convertedBookingRef}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={w.status}
                        onChange={(e) =>
                          updateWaitlistStatus(w.id, e.target.value as WaitlistStatus)
                        }
                        className="rounded-lg border border-forest/15 px-3 py-2 text-xs"
                      >
                        {(['Pending', 'Contacted', 'Approved', 'Converted', 'Rejected'] as WaitlistStatus[]).map(
                          (s) => (
                            <option key={s}>{s}</option>
                          ),
                        )}
                      </select>

                      {w.status !== 'Converted' && w.status !== 'Rejected' && (
                        <button
                          onClick={() => {
                            const res = convertWaitlistToBooking(w.id);
                            if (res.ok) {
                              toast(
                                `Waitlist converted to confirmed booking ${res.booking.reference}!`,
                                'success',
                              );
                            } else {
                              toast(res.error || 'Inventory still unavailable.', 'error');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-medium text-white hover:bg-olive"
                        >
                          <CheckCircle2 size={13} /> Convert to Booking
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 7. PRICING & TAX SETTINGS */}
        {tab === 'Pricing' && (
          <section className="mt-7 grid gap-8 lg:grid-cols-2">
            <div className="space-y-6">
              <form
                onSubmit={handleAddPricingRule}
                className="rounded-3xl border border-forest/10 bg-white p-6"
              >
                <h2 className="font-serif text-2xl text-forest">Add Pricing Rule</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="field sm:col-span-2">
                    <span>Rule Name</span>
                    <input required name="name" placeholder="e.g., Summer Tea Harvest Peak" />
                  </label>
                  <label className="field">
                    <span>Type</span>
                    <select name="type">
                      <option>Seasonal</option>
                      <option>Holiday</option>
                      <option>Weekend</option>
                      <option>Category</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Category (Optional)</span>
                    <select name="categoryId">
                      <option value="">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Start Date</span>
                    <input type="date" name="startDate" />
                  </label>
                  <label className="field">
                    <span>End Date</span>
                    <input type="date" name="endDate" />
                  </label>
                  <label className="field">
                    <span>Adjustment</span>
                    <select name="adjustmentType">
                      <option value="Multiplier">Multiplier (e.g. 1.2 = +20%)</option>
                      <option value="FixedAdd">Fixed Add (₹)</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Value</span>
                    <input type="number" step="0.01" required name="value" defaultValue={1.15} />
                  </label>
                </div>
                <button className="mt-4 w-full rounded-full bg-forest py-3 text-xs font-semibold text-white">
                  Add Pricing Rule
                </button>
              </form>

              <div className="rounded-3xl border border-forest/10 bg-white p-6">
                <h3 className="font-serif text-2xl text-forest">Active Pricing Rules</h3>
                <div className="mt-4 space-y-3">
                  {pricingRules.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl bg-cream p-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-forest">{r.name}</p>
                        <p className="text-charcoal/60">
                          {r.type} ·{' '}
                          {r.adjustmentType === 'Multiplier'
                            ? `×${r.value}`
                            : `+₹${r.value}`}
                          {r.startDate ? ` (${r.startDate} → ${r.endDate})` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => deletePricingRule(r.id)}
                        className="text-red-700 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="h-fit rounded-3xl border border-forest/10 bg-white p-7"
            >
              <h2 className="font-serif text-3xl text-forest">Tax, Fees & Property Settings</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="field">
                  <span>Tax Label</span>
                  <input required name="taxName" defaultValue={settings.taxName} />
                </label>
                <label className="field">
                  <span>Tax Rate (%)</span>
                  <input
                    required
                    type="number"
                    step="0.1"
                    min={0}
                    name="taxRatePercent"
                    defaultValue={settings.taxRatePercent}
                  />
                </label>
                <label className="field">
                  <span>Extra Guest Charge / Night (₹)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    name="extraGuestChargePerNight"
                    defaultValue={settings.extraGuestChargePerNight}
                  />
                </label>
                <label className="field">
                  <span>Service Fee / Night (₹)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    name="serviceFeePerNight"
                    defaultValue={settings.serviceFeePerNight}
                  />
                </label>
                <label className="field">
                  <span>Global Discount (%)</span>
                  <input
                    required
                    type="number"
                    min={0}
                    max={90}
                    name="discountPercent"
                    defaultValue={settings.discountPercent}
                  />
                </label>
                <label className="field">
                  <span>Payment Gateway Mode</span>
                  <select name="paymentGatewayMode" defaultValue={settings.paymentGatewayMode}>
                    <option>Pay at Property</option>
                    <option>Manual Verification</option>
                    <option>Configured Gateway</option>
                  </select>
                </label>
                <label className="field">
                  <span>Property Phone</span>
                  <input required name="phone" defaultValue={settings.phone} />
                </label>
                <label className="field">
                  <span>Property Email</span>
                  <input required type="email" name="email" defaultValue={settings.email} />
                </label>
              </div>
              <button className="mt-6 w-full rounded-full bg-forest py-3.5 text-xs font-semibold text-white">
                Save Tax & Property Settings
              </button>
            </form>
          </section>
        )}

        {/* 8. REPORTS, CONTENT & LOGS */}
        {tab === 'Reports & Content' && (
          <section className="mt-7 space-y-8">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-forest/10 bg-white p-5">
                <p className="eyebrow">Cancellations</p>
                <p className="mt-2 font-serif text-3xl text-forest">
                  {bookings.filter((b) => b.status === 'Cancelled').length}
                </p>
              </div>
              <div className="rounded-2xl border border-forest/10 bg-white p-5">
                <p className="eyebrow">Newsletter Subscribers</p>
                <p className="mt-2 font-serif text-3xl text-forest">{newsletters.length}</p>
              </div>
              <div className="rounded-2xl border border-forest/10 bg-white p-5">
                <p className="eyebrow">Guest Inquiries</p>
                <p className="mt-2 font-serif text-3xl text-forest">{inquiries.length}</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-forest/10 bg-white p-6">
                <h2 className="font-serif text-2xl text-forest">Stories & Experiences</h2>
                <div className="mt-4 space-y-2.5 text-xs">
                  {stories.map((p) => (
                    <div key={p.slug} className="flex justify-between border-t border-forest/8 pt-2.5">
                      <span>Story: {p.title}</span>
                      <button
                        onClick={() => setEditingContent({ type: 'story', page: p })}
                        className="text-forest underline"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                  {experiences.map((p) => (
                    <div key={p.slug} className="flex justify-between border-t border-forest/8 pt-2.5">
                      <span>Experience: {p.title}</span>
                      <button
                        onClick={() => setEditingContent({ type: 'experience', page: p })}
                        className="text-forest underline"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-forest/10 bg-white p-6">
                <h2 className="font-serif text-2xl text-forest">Guest Inquiries</h2>
                <div className="mt-4 space-y-3 text-xs">
                  {inquiries.length === 0 ? (
                    <p className="text-charcoal/50">No inquiries yet.</p>
                  ) : (
                    inquiries.map((inq) => (
                      <div key={inq.id} className="rounded-xl bg-cream p-3">
                        <div className="flex justify-between">
                          <strong>{inq.name} · {inq.subject}</strong>
                          <button
                            onClick={() => markInquiryReplied(inq.id)}
                            className="text-forest underline"
                          >
                            {inq.status === 'Replied' ? 'Replied' : 'Mark Replied'}
                          </button>
                        </div>
                        <p className="mt-1 text-charcoal/65">{inq.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-forest/10 bg-white p-6">
              <h2 className="font-serif text-2xl text-forest">Booking & System Activity Logs</h2>
              <div className="mt-4 max-h-80 space-y-2 overflow-auto text-xs">
                {activityLogs.length === 0 ? (
                  <p className="text-charcoal/50">No activity recorded yet.</p>
                ) : (
                  activityLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap justify-between gap-2 border-t border-forest/8 pt-2"
                    >
                      <span>
                        <strong className="text-forest">[{log.entityType}]</strong> {log.action} —{' '}
                        {log.details}
                      </span>
                      <span className="text-charcoal/45">
                        {log.actor} · {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* ADD SINGLE ROOM MODAL */}
      {addingRoom && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-forest/75 p-4"
          onMouseDown={() => setAddingRoom(false)}
        >
          <form
            onSubmit={handleAddRoom}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-cream p-7"
          >
            <div className="flex justify-between">
              <h2 className="font-serif text-3xl text-forest">Add Room Unit</h2>
              <button type="button" onClick={() => setAddingRoom(false)}>
                <X />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <label className="field">
                <span>Room Number</span>
                <input required name="roomNumber" placeholder="e.g. 205" />
              </label>
              <label className="field">
                <span>Category</span>
                <select name="categoryId">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Floor / Wing</span>
                <input name="floor" defaultValue="First Floor" />
              </label>
              <label className="field">
                <span>Initial Status</span>
                <select name="status">
                  <option>Available</option>
                  <option>Maintenance</option>
                  <option>Temporarily Blocked</option>
                </select>
              </label>
            </div>
            <button className="mt-6 w-full rounded-full bg-forest py-3 text-xs font-semibold text-white">
              Save Room
            </button>
          </form>
        </div>
      )}

      {/* BULK GENERATE ROOMS MODAL */}
      {bulkModal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-forest/75 p-4"
          onMouseDown={() => setBulkModal(false)}
        >
          <form
            onSubmit={handleBulkGenerate}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-cream p-7"
          >
            <div className="flex justify-between">
              <h2 className="font-serif text-3xl text-forest">Bulk Generate Rooms</h2>
              <button type="button" onClick={() => setBulkModal(false)}>
                <X />
              </button>
            </div>
            <p className="mt-1 text-xs text-charcoal/60">
              Current total: {rooms.length} / 100 rooms.
            </p>
            <div className="mt-5 space-y-4">
              <label className="field">
                <span>Category</span>
                <select name="categoryId">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Number of Rooms to Add</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={100 - rooms.length}
                  name="count"
                  defaultValue={5}
                />
              </label>
              <label className="field">
                <span>Starting Room Number</span>
                <input required type="number" name="startNumber" defaultValue={601} />
              </label>
            </div>
            <button className="mt-6 w-full rounded-full bg-forest py-3 text-xs font-semibold text-white">
              Generate Rooms
            </button>
          </form>
        </div>
      )}

      {/* ADD / EDIT CATEGORY MODAL */}
      {(addingCategory || editingCategory) && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-forest/75 p-4"
          onMouseDown={() => {
            setAddingCategory(false);
            setEditingCategory(null);
          }}
        >
          <form
            onSubmit={handleSaveCategory}
            onMouseDown={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-auto rounded-3xl bg-cream p-7"
          >
            <div className="flex justify-between">
              <h2 className="font-serif text-3xl text-forest">
                {editingCategory ? 'Edit Room Category' : 'New Room Category'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAddingCategory(false);
                  setEditingCategory(null);
                }}
              >
                <X />
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="field sm:col-span-2">
                <span>Category Name</span>
                <input required name="name" defaultValue={editingCategory?.name} />
              </label>
              <label className="field">
                <span>Base Nightly Price (₹)</span>
                <input
                  required
                  type="number"
                  name="basePrice"
                  defaultValue={editingCategory?.basePrice ?? 7500}
                />
              </label>
              <label className="field">
                <span>Bed Type</span>
                <input
                  required
                  name="bedType"
                  defaultValue={editingCategory?.bedType ?? 'King bed'}
                />
              </label>
              <label className="field">
                <span>Max Adults</span>
                <input
                  required
                  type="number"
                  min={1}
                  name="maxAdults"
                  defaultValue={editingCategory?.maxAdults ?? 2}
                />
              </label>
              <label className="field">
                <span>Max Children</span>
                <input
                  required
                  type="number"
                  min={0}
                  name="maxChildren"
                  defaultValue={editingCategory?.maxChildren ?? 1}
                />
              </label>
              <label className="field">
                <span>Max Total Guests</span>
                <input
                  required
                  type="number"
                  min={1}
                  name="maxGuests"
                  defaultValue={editingCategory?.maxGuests ?? 3}
                />
              </label>
              <label className="field">
                <span>Max Rooms / Booking</span>
                <input
                  required
                  type="number"
                  min={1}
                  name="maxRoomsPerBooking"
                  defaultValue={editingCategory?.maxRoomsPerBooking ?? 4}
                />
              </label>
              <label className="field sm:col-span-2">
                <span>Description</span>
                <textarea
                  required
                  name="description"
                  rows={3}
                  defaultValue={editingCategory?.description}
                />
              </label>
              <label className="field sm:col-span-2">
                <span>Facilities (comma separated)</span>
                <input
                  name="facilities"
                  defaultValue={editingCategory?.facilities.join(', ')}
                />
              </label>
              <label className="field sm:col-span-2">
                <span>Photo URLs (comma separated)</span>
                <input
                  name="photos"
                  defaultValue={editingCategory?.photos.join(', ') || '/images/hill-house-room.png'}
                />
              </label>
            </div>
            <button className="mt-6 w-full rounded-full bg-forest py-3 text-xs font-semibold text-white">
              Save Category
            </button>
          </form>
        </div>
      )}

      {editingContent && (
        <ContentForm
          type={editingContent.type}
          initial={editingContent.page}
          onClose={() => setEditingContent(null)}
          onSaved={() => setEditingContent(null)}
        />
      )}
    </div>
  );
}
