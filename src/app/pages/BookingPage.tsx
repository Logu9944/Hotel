import { FormEvent, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  MessageCircle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  addDaysStr,
  assetUrl,
  calculatePriceBreakdown,
  checkCategoryAvailability,
  nightsBetween,
  todayStr,
} from '../engine';
import { useHotel } from '../store';
import { Booking, RoomCategory } from '../types';
import { AvailabilityCalendar } from '../components/AvailabilityCalendar';
import { NotFound, PageHero } from '../components/Layout';
import { useToast } from '../components/Toast';

type Step = 1 | 2 | 3 | 4;

export function BookingPage() {
  const {
    categories,
    rooms,
    bookings,
    blocks,
    quotas,
    pricingRules,
    settings,
    createBookingAtomic,
    addWaitlistRequest,
  } = useHotel();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  const initialCatSlug = params.get('category') || params.get('room') || '';
  const initialCheckIn = params.get('checkIn') || addDaysStr(todayStr(), 1);
  const initialCheckOut = params.get('checkOut') || addDaysStr(todayStr(), 3);
  const initialAdults = Number(params.get('adults')) || 2;
  const initialChildren = Number(params.get('children')) || 0;
  const initialRooms = Number(params.get('rooms')) || 1;

  const [step, setStep] = useState<Step>(params.get('checkIn') ? 2 : 1);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(
    initialCheckOut > initialCheckIn ? initialCheckOut : addDaysStr(initialCheckIn, 1),
  );
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);
  const [roomsCount, setRoomsCount] = useState(initialRooms);

  const preselectedCat = categories.find((c) => c.slug === initialCatSlug);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(preselectedCat?.id || '');

  // Guest Details (Step 3)
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [requests, setRequests] = useState('');

  // Waitlist Modal
  const [waitlistTarget, setWaitlistTarget] = useState<{
    category: RoomCategory;
    reason: string;
  } | null>(null);

  const nights = nightsBetween(checkIn, checkOut);
  const enabledCategories = useMemo(() => categories.filter((c) => c.enabled), [categories]);

  const categoryResults = useMemo(() => {
    return enabledCategories.map((cat) => {
      const availability = checkCategoryAvailability({
        category: cat,
        rooms,
        bookings,
        blocks,
        quotas,
        checkIn,
        checkOut,
        roomsRequested: roomsCount,
        adults,
        children,
      });
      const previewRooms = availability.availableRooms.slice(0, roomsCount);
      const pricing = calculatePriceBreakdown({
        category: cat,
        selectedRooms: previewRooms,
        checkIn,
        checkOut,
        roomsCount,
        adults,
        children,
        rules: pricingRules,
        settings,
      });
      return { category: cat, availability, pricing };
    });
  }, [
    enabledCategories,
    rooms,
    bookings,
    blocks,
    quotas,
    checkIn,
    checkOut,
    roomsCount,
    adults,
    children,
    pricingRules,
    settings,
  ]);

  const selectedResult = categoryResults.find((r) => r.category.id === selectedCategoryId);
  const anyEligible = categoryResults.some((r) => r.availability.eligible);

  function handleSearchContinue(e: FormEvent) {
    e.preventDefault();
    if (!checkIn || !checkOut || nights <= 0) {
      toast('Please select valid check-in and check-out dates.', 'error');
      return;
    }
    setStep(2);
  }

  function handleSelectCategory(catId: string) {
    setSelectedCategoryId(catId);
    setStep(3);
  }

  function handleGuestSubmit(e: FormEvent) {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
      toast('Please complete all required guest details.', 'error');
      return;
    }
    setStep(4);
  }

  function handleConfirmBooking() {
    if (!selectedResult || !selectedResult.availability.eligible) {
      toast('Selected room is no longer available. Please re-check availability.', 'error');
      setStep(2);
      return;
    }

    const res = createBookingAtomic({
      categoryId: selectedResult.category.id,
      checkIn,
      checkOut,
      roomsCount,
      adults,
      children,
      guestName,
      guestEmail,
      guestPhone,
      requests,
      status: 'Pending',
    });

    if (!res.ok) {
      toast(res.error, 'error');
      setStep(2);
      return;
    }

    sessionStorage.setItem('hillhouse:lastBooking', JSON.stringify(res.booking));
    toast(`Reservation ${res.booking.reference} created!`, 'success');
    navigate('/booking/confirmation', { state: res.booking });
  }

  function handleWaitlistSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!waitlistTarget) return;
    const data = new FormData(e.currentTarget);
    const created = addWaitlistRequest({
      name: String(data.get('name')),
      phone: String(data.get('phone')),
      email: String(data.get('email')),
      checkIn: String(data.get('checkIn')),
      checkOut: String(data.get('checkOut')),
      roomsCount: Number(data.get('roomsCount')),
      adults: Number(data.get('adults')),
      children: Number(data.get('children')),
      preferredCategoryId: waitlistTarget.category.id,
      preferredCategoryName: waitlistTarget.category.name,
      message: String(data.get('message')),
      reason: waitlistTarget.reason,
    });
    toast(`Waitlist request ${created.id} submitted. Our team will contact you if inventory opens.`, 'success');
    setWaitlistTarget(null);
  }

  const steps = [
    { num: 1, label: 'Search & Dates' },
    { num: 2, label: 'Availability' },
    { num: 3, label: 'Guest Details' },
    { num: 4, label: 'Price Summary' },
  ] as const;

  return (
    <>
      <PageHero
        eyebrow="Direct Reservations"
        title="Plan your stay."
        intro="Live room inventory, transparent pricing, and instant reservation holding for your Kotagiri sanctuary."
      />

      <section className="px-6 py-10 md:py-14">
        <div className="mx-auto max-w-[1240px]">
          {/* Progress Stepper */}
          <div className="mb-10 flex flex-wrap items-center gap-2 rounded-2xl border border-forest/10 bg-white p-3">
            {steps.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={s.num > step && !(s.num === 2 && nights > 0)}
                  onClick={() => {
                    if (s.num <= step || (s.num === 2 && nights > 0)) setStep(s.num);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium transition ${
                    active
                      ? 'bg-forest text-white'
                      : done
                        ? 'bg-emerald-50 text-emerald-900'
                        : 'text-charcoal/45'
                  }`}
                >
                  <span
                    className={`grid size-5 place-items-center rounded-full text-[10px] ${
                      active
                        ? 'bg-gold text-forest'
                        : done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-beige text-charcoal/60'
                    }`}
                  >
                    {done ? <Check size={12} /> : s.num}
                  </span>
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* STEP 1: SEARCH & LIVE CALENDAR */}
          {step === 1 && (
            <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
              <AvailabilityCalendar
                checkIn={checkIn}
                checkOut={checkOut}
                onSelectRange={(ci, co) => {
                  setCheckIn(ci);
                  setCheckOut(co);
                }}
              />

              <form
                onSubmit={handleSearchContinue}
                className="flex flex-col justify-between rounded-3xl border border-forest/12 bg-white p-7 shadow-sm"
              >
                <div>
                  <p className="eyebrow">Step 1 · Stay Parameters</p>
                  <h2 className="mt-2 font-serif text-3xl text-forest">Select dates & guests</h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="field">
                      <span>Check-in Date</span>
                      <input
                        type="date"
                        required
                        min={todayStr()}
                        value={checkIn}
                        onChange={(e) => {
                          setCheckIn(e.target.value);
                          if (checkOut && checkOut <= e.target.value) {
                            setCheckOut(addDaysStr(e.target.value, 1));
                          }
                        }}
                      />
                    </label>
                    <label className="field">
                      <span>Check-out Date</span>
                      <input
                        type="date"
                        required
                        min={checkIn ? addDaysStr(checkIn, 1) : todayStr()}
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>Adults</span>
                      <select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Adult' : 'Adults'}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Children</span>
                      <select value={children} onChange={(e) => setChildren(Number(e.target.value))}>
                        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Child' : 'Children'}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field sm:col-span-2">
                      <span>Number of Rooms</span>
                      <select
                        value={roomsCount}
                        onChange={(e) => setRoomsCount(Number(e.target.value))}
                      >
                        {Array.from(
                          { length: Math.max(1, quotas.maxRoomsPerBooking) },
                          (_, i) => i + 1,
                        ).map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Room' : 'Rooms'}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="mt-8 border-t border-forest/10 pt-6">
                  <div className="mb-4 flex items-center justify-between text-xs text-charcoal/60">
                    <span>Duration</span>
                    <strong className="text-forest">
                      {nights > 0 ? `${nights} night${nights > 1 ? 's' : ''}` : 'Select check-out'}
                    </strong>
                  </div>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 text-sm font-medium text-white transition hover:bg-olive"
                  >
                    Search Available Rooms <ArrowRight size={15} />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2: AVAILABILITY RESULTS */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white px-6 py-4 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    <strong className="text-forest">Dates:</strong> {checkIn} → {checkOut} ({nights}{' '}
                    nights)
                  </span>
                  <span>
                    <strong className="text-forest">Guests:</strong> {adults} Adults
                    {children > 0 ? `, ${children} Children` : ''}
                  </span>
                  <span>
                    <strong className="text-forest">Rooms:</strong> {roomsCount}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 px-4 py-2 text-xs font-medium text-forest hover:bg-beige/40"
                >
                  <ArrowLeft size={13} /> Modify Search
                </button>
              </div>

              {!anyEligible && (
                <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 shrink-0 text-amber-700" size={20} />
                    <div>
                      <h3 className="font-serif text-2xl">Currently Not Available</h3>
                      <p className="mt-1 text-xs leading-6 text-amber-900/80">
                        None of our room categories can accommodate your exact selection right now.
                        You may adjust your dates/guest count or join the waitlist below for priority
                        manual review.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-6">
                {categoryResults.map(({ category, availability, pricing }) => (
                  <div
                    key={category.id}
                    className="grid overflow-hidden rounded-3xl border border-forest/12 bg-white shadow-sm md:grid-cols-[320px_1fr]"
                  >
                    <img
                      src={assetUrl(category.photos[0] || '/images/hill-house-room.png')}
                      alt={category.name}
                      className="h-full min-h-[220px] w-full object-cover"
                    />
                    <div className="flex flex-col justify-between p-6 md:p-7">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <h3 className="font-serif text-3xl text-forest">{category.name}</h3>
                              {availability.eligible ? (
                                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-800">
                                  {availability.availableCount} available
                                </span>
                              ) : (
                                <span className="rounded-full bg-red-50 px-3 py-1 text-[10px] font-semibold text-red-800">
                                  Currently Not Available
                                </span>
                              )}
                            </div>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal/55">
                              <Users size={13} /> {category.bedType} · Max {category.maxGuests}{' '}
                              guests/room ({category.maxAdults}A / {category.maxChildren}C)
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="font-serif text-3xl text-forest">
                              ₹{pricing.effectiveNightlyRate.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[10px] text-charcoal/45">
                              per room / night
                              {pricing.appliedRules.length > 0 && ' · Seasonal/Weekend rate'}
                            </p>
                          </div>
                        </div>

                        <p className="mt-3 text-xs leading-6 text-charcoal/60">
                          {category.description}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {category.facilities.map((f) => (
                            <span
                              key={f}
                              className="rounded-full bg-beige/55 px-3 py-1 text-[10px] text-charcoal/70"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-forest/10 pt-5">
                        {availability.eligible ? (
                          <>
                            <div className="text-xs text-charcoal/60">
                              Est. Subtotal ({roomsCount} room × {nights} nights):{' '}
                              <strong className="text-forest">
                                ₹{pricing.subtotal.toLocaleString('en-IN')}
                              </strong>{' '}
                              <span className="text-[10px]">(+ taxes)</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectCategory(category.id)}
                              className="rounded-full bg-forest px-6 py-3 text-xs font-semibold text-white transition hover:bg-olive"
                            >
                              Select & Continue
                            </button>
                          </>
                        ) : (
                          <>
                            <p className="text-xs font-medium text-red-700">
                              Reason: {availability.reason}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setWaitlistTarget({
                                  category,
                                  reason: availability.reason || 'Unavailable',
                                })
                              }
                              className="rounded-full border border-forest px-5 py-2.5 text-xs font-semibold text-forest transition hover:bg-forest hover:text-white"
                            >
                              Request Availability / Join Waitlist
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: GUEST DETAILS */}
          {step === 3 && selectedResult && (
            <form
              onSubmit={handleGuestSubmit}
              className="mx-auto max-w-3xl rounded-3xl border border-forest/12 bg-white p-7 shadow-sm md:p-10"
            >
              <div className="flex items-center justify-between border-b border-forest/10 pb-5">
                <div>
                  <p className="eyebrow">Step 3 · Guest Details</p>
                  <h2 className="mt-1 font-serif text-3xl text-forest">
                    {selectedResult.category.name}
                  </h2>
                  <p className="mt-1 text-xs text-charcoal/55">
                    {checkIn} → {checkOut} · {roomsCount} room(s) · {adults} Adults
                    {children > 0 ? `, ${children} Children` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs text-forest underline"
                >
                  Change room
                </button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <label className="field sm:col-span-2">
                  <span>Full Name *</span>
                  <input
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g., Ananya Krishnan"
                  />
                </label>
                <label className="field">
                  <span>Email Address *</span>
                  <input
                    required
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
                <label className="field">
                  <span>Phone / WhatsApp Number *</span>
                  <input
                    required
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+91 98..."
                  />
                </label>
                <label className="field sm:col-span-2">
                  <span>Special Requests (Optional)</span>
                  <textarea
                    rows={3}
                    value={requests}
                    onChange={(e) => setRequests(e.target.value)}
                    placeholder="Arrival time, dietary preferences, cot request, bonfire interest..."
                  />
                </label>
              </div>

              <div className="mt-8 flex justify-between border-t border-forest/10 pt-6">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-full border border-forest/20 px-5 py-3 text-xs text-forest"
                >
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3 text-xs font-semibold text-white hover:bg-olive"
                >
                  Review Price Summary <ArrowRight size={14} />
                </button>
              </div>
            </form>
          )}

          {/* STEP 4: PRICE SUMMARY & CONFIRM */}
          {step === 4 && selectedResult && (
            <div className="mx-auto max-w-3xl rounded-3xl border border-forest/12 bg-white p-7 shadow-sm md:p-10">
              <p className="eyebrow">Step 4 · Price Summary & Confirmation</p>
              <h2 className="mt-2 font-serif text-3xl text-forest">Review your reservation</h2>

              <div className="mt-6 grid gap-4 rounded-2xl bg-cream/75 p-5 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-charcoal/45">Guest</p>
                  <p className="mt-1 font-medium text-forest">{guestName}</p>
                  <p className="text-charcoal/60">{guestEmail} · {guestPhone}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-charcoal/45">Stay</p>
                  <p className="mt-1 font-medium text-forest">
                    {selectedResult.category.name} ({roomsCount} room{roomsCount > 1 ? 's' : ''})
                  </p>
                  <p className="text-charcoal/60">
                    {checkIn} → {checkOut} ({nights} nights)
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-forest/10 pt-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-charcoal/65">
                    Nightly Rate (₹{selectedResult.pricing.effectiveNightlyRate.toLocaleString('en-IN')} × {nights} nights × {roomsCount} room{roomsCount > 1 ? 's' : ''})
                  </span>
                  <span className="font-medium text-forest">
                    ₹{selectedResult.pricing.subtotal.toLocaleString('en-IN')}
                  </span>
                </div>

                {selectedResult.pricing.appliedRules.length > 0 && (
                  <p className="flex items-center gap-1.5 text-[11px] text-amber-800">
                    <Sparkles size={12} /> Applied pricing:{' '}
                    {selectedResult.pricing.appliedRules.join(', ')}
                  </p>
                )}

                {selectedResult.pricing.additionalFees > 0 && (
                  <div className="flex justify-between">
                    <span className="text-charcoal/65">Additional Guest / Service Fees</span>
                    <span className="font-medium text-forest">
                      ₹{selectedResult.pricing.additionalFees.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {selectedResult.pricing.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-₹{selectedResult.pricing.discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-charcoal/65">
                    {settings.taxName} ({selectedResult.pricing.taxRatePercent}%)
                  </span>
                  <span className="font-medium text-forest">
                    ₹{selectedResult.pricing.taxAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between border-t border-forest/15 pt-4 text-lg font-semibold text-forest">
                  <span>Final Estimated Total</span>
                  <span className="font-serif text-3xl">
                    ₹{selectedResult.pricing.finalTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-beige/45 p-4 text-xs text-charcoal/70">
                <Clock size={16} className="mt-0.5 shrink-0 text-gold" />
                <p>
                  Payment mode: <strong>{settings.paymentGatewayMode}</strong>. Your reservation is
                  held for {quotas.pendingHoldMinutes} minutes as Pending until verified by our
                  front desk. Bookings are never marked Paid until payment is verified.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-forest/10 pt-6">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-full border border-forest/20 px-5 py-3 text-xs text-forest"
                >
                  <ArrowLeft size={14} /> Edit Details
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBooking}
                  className="rounded-full bg-forest px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-olive"
                >
                  Confirm Reservation Request
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* WAITLIST MODAL */}
      {waitlistTarget && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-forest/75 p-4 backdrop-blur-sm"
          onMouseDown={() => setWaitlistTarget(null)}
        >
          <form
            onSubmit={handleWaitlistSubmit}
            onMouseDown={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-auto rounded-3xl bg-cream p-7"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow">Join Waitlist</p>
                <h2 className="mt-1 font-serif text-3xl text-forest">
                  Request Availability — {waitlistTarget.category.name}
                </h2>
                <p className="mt-1 text-xs text-red-700">{waitlistTarget.reason}</p>
              </div>
              <button type="button" onClick={() => setWaitlistTarget(null)}>
                <X />
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="field sm:col-span-2">
                <span>Full Name *</span>
                <input required name="name" defaultValue={guestName} />
              </label>
              <label className="field">
                <span>Email *</span>
                <input required type="email" name="email" defaultValue={guestEmail} />
              </label>
              <label className="field">
                <span>Phone Number *</span>
                <input required type="tel" name="phone" defaultValue={guestPhone} />
              </label>
              <label className="field">
                <span>Preferred Check-in *</span>
                <input required type="date" name="checkIn" defaultValue={checkIn} />
              </label>
              <label className="field">
                <span>Preferred Check-out *</span>
                <input required type="date" name="checkOut" defaultValue={checkOut} />
              </label>
              <label className="field">
                <span>Rooms Needed</span>
                <input required type="number" min={1} max={10} name="roomsCount" defaultValue={roomsCount} />
              </label>
              <label className="field">
                <span>Adults / Children</span>
                <div className="flex gap-2">
                  <input required type="number" min={1} name="adults" defaultValue={adults} />
                  <input required type="number" min={0} name="children" defaultValue={children} />
                </div>
              </label>
              <label className="field sm:col-span-2">
                <span>Additional Message</span>
                <textarea
                  name="message"
                  rows={3}
                  placeholder="Flexible dates, alternate room preference, special occasion..."
                />
              </label>
            </div>

            <button
              type="submit"
              className="mt-6 w-full rounded-full bg-forest py-3.5 text-sm font-semibold text-white hover:bg-olive"
            >
              Submit Waitlist Request
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export function Confirmation() {
  const location = useLocation();
  const { settings } = useHotel();
  let booking = location.state as Booking | null;
  if (!booking) {
    try {
      booking = JSON.parse(sessionStorage.getItem('hillhouse:lastBooking') || 'null');
    } catch {
      booking = null;
    }
  }
  if (!booking) return <NotFound />;

  return (
    <section className="grid min-h-[75vh] place-items-center px-6 py-16">
      <div className="w-full max-w-2xl rounded-3xl border border-forest/10 bg-white p-8 shadow-sm md:p-12">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-forest text-white">
            <Check />
          </span>
          <p className="mt-6 eyebrow">Step 5 · Reservation Recorded</p>
          <h1 className="mt-3 font-serif text-4xl text-forest md:text-5xl">
            Your hill stay is taking shape.
          </h1>
          <p className="mt-3 text-sm text-charcoal/60">
            Thank you, {booking.guestName}. A confirmation summary has been queued for{' '}
            <strong>{booking.guestEmail}</strong>.
          </p>
        </div>

        <div className="mt-8 rounded-2xl bg-beige/45 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-charcoal/45">
                Booking Reference
              </p>
              <p className="mt-1 font-serif text-3xl text-forest">{booking.reference}</p>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
                Status: {booking.status}
              </span>
              <p className="mt-1 text-[11px] text-charcoal/55">
                Payment: {booking.paymentStatus}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
            <div>
              <p className="text-charcoal/45">Room Category & Assigned Units</p>
              <p className="mt-1 font-medium text-forest">
                {booking.categoryName} ({booking.roomsCount} room{booking.roomsCount > 1 ? 's' : ''})
              </p>
              <p className="text-charcoal/60">Rooms: {booking.roomNumbers.join(', ')}</p>
            </div>
            <div>
              <p className="text-charcoal/45">Stay Dates</p>
              <p className="mt-1 font-medium text-forest">
                {booking.checkIn} → {booking.checkOut} ({booking.nights} nights)
              </p>
              <p className="text-charcoal/60">
                {booking.adults} Adults{booking.children > 0 ? `, ${booking.children} Children` : ''}
              </p>
            </div>
            <div>
              <p className="text-charcoal/45">Total Estimated Amount</p>
              <p className="mt-1 font-serif text-2xl text-forest">
                ₹{booking.pricing.finalTotal.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-charcoal/50">
                Includes {booking.pricing.taxRatePercent}% {settings.taxName}
              </p>
            </div>
            <div>
              <p className="text-charcoal/45">Guest Contact</p>
              <p className="mt-1 font-medium text-forest">{booking.guestPhone}</p>
              <p className="text-charcoal/60">{booking.guestEmail}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/lookup"
            className="rounded-full border border-forest/20 px-6 py-3 text-xs font-medium text-forest hover:bg-beige/40"
          >
            Manage / Lookup Booking
          </Link>
          <a
            href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
              `Hello Hill House, I just submitted booking ${booking.reference} for ${booking.checkIn} to ${booking.checkOut}.`,
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-700/25 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-900"
          >
            <MessageCircle size={14} /> Share on WhatsApp
          </a>
          <Link to="/" className="rounded-full bg-forest px-6 py-3 text-xs font-medium text-white">
            Return Home
          </Link>
        </div>
      </div>
    </section>
  );
}
