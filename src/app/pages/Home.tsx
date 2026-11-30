import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  Compass,
  Flame,
  Leaf,
  Mountain,
  Search,
  Sparkles,
  TreePine,
  Users,
} from 'lucide-react';
import { addDaysStr, assetUrl, checkCategoryAvailability, todayStr } from '../engine';
import { useHotel } from '../store';

export function Home() {
  const { categories, rooms, bookings, blocks, quotas, experiences, gallery } = useHotel();
  const navigate = useNavigate();

  const defaultIn = addDaysStr(todayStr(), 1);
  const defaultOut = addDaysStr(todayStr(), 3);

  const [heroCheckIn, setHeroCheckIn] = useState(defaultIn);
  const [heroCheckOut, setHeroCheckOut] = useState(defaultOut);

  const [searchCheckIn, setSearchCheckIn] = useState(defaultIn);
  const [searchCheckOut, setSearchCheckOut] = useState(defaultOut);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [roomsCount, setRoomsCount] = useState(1);

  function goToBooking(checkIn: string, checkOut: string, a = 2, c = 0, r = 1) {
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      adults: String(a),
      children: String(c),
      rooms: String(r),
    });
    navigate(`/booking?${params.toString()}`);
  }

  function handleHeroCheck(e: FormEvent) {
    e.preventDefault();
    goToBooking(heroCheckIn, heroCheckOut);
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    goToBooking(searchCheckIn, searchCheckOut, adults, children, roomsCount);
  }

  const enabledCategories = categories.filter((c) => c.enabled);

  const experienceIcons = [Mountain, TreePine, Leaf, Flame, Compass, Sparkles];

  return (
    <>
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[540px] overflow-hidden text-white lg:min-h-[620px]">
        <img
          src={assetUrl('/images/hill-house-hero.png')}
          className="absolute inset-0 h-full w-full object-cover"
          alt="Hill House overlooking the Nilgiris in Kotagiri"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,39,31,.88),rgba(15,39,31,.45),rgba(15,39,31,.12))]" />
        <div className="relative mx-auto flex min-h-[540px] max-w-[1380px] flex-col justify-center px-6 py-14 lg:min-h-[620px] lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl"
          >
            <p className="flex items-center gap-3 text-[10px] uppercase tracking-[.27em] text-[#ead8ad]">
              <span className="h-px w-9 bg-gold" /> Kotagiri · The Nilgiris
            </p>
            <h1 className="mt-5 font-display text-[clamp(3.2rem,6.8vw,6rem)] font-medium leading-[0.98] tracking-[-0.01em] text-white drop-shadow-[0_2px_18px_rgba(10,25,19,0.55)]">
              Find Your Peace in the Hills.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/80 md:text-lg">
              A peaceful mountain sanctuary in Kotagiri, The Nilgiris.
            </p>

            {/* Hero Date Selection + CTAs */}
            <form
              onSubmit={handleHeroCheck}
              className="mt-9 flex flex-col gap-3 rounded-3xl border border-white/15 bg-forest/70 p-4 backdrop-blur-md sm:flex-row sm:items-end"
            >
              <label className="flex flex-1 flex-col gap-1.5 text-[10px] uppercase tracking-widest text-white/70">
                <span>Check-in</span>
                <input
                  type="date"
                  required
                  min={todayStr()}
                  value={heroCheckIn}
                  onChange={(e) => {
                    setHeroCheckIn(e.target.value);
                    if (heroCheckOut <= e.target.value) {
                      setHeroCheckOut(addDaysStr(e.target.value, 1));
                    }
                  }}
                  className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs text-white focus:border-gold focus:outline-none"
                />
              </label>
              <label className="flex flex-1 flex-col gap-1.5 text-[10px] uppercase tracking-widest text-white/70">
                <span>Check-out</span>
                <input
                  type="date"
                  required
                  min={addDaysStr(heroCheckIn, 1)}
                  value={heroCheckOut}
                  onChange={(e) => setHeroCheckOut(e.target.value)}
                  className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs text-white focus:border-gold focus:outline-none"
                />
              </label>
              <div className="flex flex-wrap gap-2.5 pt-1 sm:pt-0">
                <button
                  type="submit"
                  className="rounded-full bg-gold px-6 py-3 text-xs font-semibold text-forest transition hover:bg-[#cbb07a]"
                >
                  Check Availability
                </button>
                <Link
                  to="/booking"
                  className="rounded-full border border-white/40 px-6 py-3 text-xs font-medium text-white transition hover:bg-white/10"
                >
                  Book Your Stay
                </Link>
              </div>
            </form>
          </motion.div>
        </div>
      </section>

      {/* 2. PROMINENT BOOKING AVAILABILITY SECTION */}
      <section className="relative z-10 -mt-10 px-6">
        <form
          onSubmit={handleSearchSubmit}
          className="mx-auto grid max-w-[1240px] gap-4 rounded-3xl border border-forest/12 bg-white p-6 shadow-xl md:grid-cols-6 md:items-end"
        >
          <label className="field">
            <span>Check-in Date</span>
            <input
              type="date"
              required
              min={todayStr()}
              value={searchCheckIn}
              onChange={(e) => {
                setSearchCheckIn(e.target.value);
                if (searchCheckOut <= e.target.value) {
                  setSearchCheckOut(addDaysStr(e.target.value, 1));
                }
              }}
            />
          </label>
          <label className="field">
            <span>Check-out Date</span>
            <input
              type="date"
              required
              min={addDaysStr(searchCheckIn, 1)}
              value={searchCheckOut}
              onChange={(e) => setSearchCheckOut(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Adults</span>
            <select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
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
          <label className="field">
            <span>Rooms</span>
            <select value={roomsCount} onChange={(e) => setRoomsCount(Number(e.target.value))}>
              {Array.from({ length: Math.min(quotas.maxRoomsPerBooking, 10) }, (_, i) => i + 1).map(
                (n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Room' : 'Rooms'}
                  </option>
                ),
              )}
            </select>
          </label>
          <button
            type="submit"
            className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-forest px-5 text-xs font-semibold text-white transition hover:bg-olive"
          >
            <Search size={15} /> Search Availability
          </button>
        </form>
      </section>

      {/* 3. OUR STORY */}
      <section className="px-6 py-12 md:py-16">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <p className="eyebrow">Our Story</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight text-forest md:text-6xl">
              A small mountain stay, made for slower days.
            </h2>
            <p className="mt-6 text-sm leading-7 text-charcoal/65 md:text-base">
              Perched at 1,800 metres in Kotagiri, Hill House preserves the warmth of a heritage
              Nilgiri home. Surrounded by rolling tea gardens, shola forests, and cool mountain
              mist, every corner is shaped for unhurried mornings, thoughtful dining, and genuine
              hill hospitality.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/story"
                className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3.5 text-xs font-medium text-white transition hover:bg-olive"
              >
                Discover Our Story <ArrowRight size={14} />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-forest/20 px-6 py-3.5 text-xs font-medium text-forest transition hover:bg-beige/40"
              >
                Location & Directions
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img
              src={assetUrl('/images/hill-house-hero.png')}
              alt="Hill House estate exterior"
              className="aspect-[4/5] w-full rounded-3xl object-cover shadow-sm"
            />
            <img
              src={assetUrl('/images/hill-house-room.png')}
              alt="Hill House serene interior"
              className="mt-8 aspect-[4/5] w-full rounded-3xl object-cover shadow-sm"
            />
          </div>
        </div>
      </section>

      {/* 4. ROOMS & SUITES */}
      <section className="border-y border-forest/10 bg-white/60 px-6 py-12 md:py-16">
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Rooms & Suites</p>
              <h2 className="mt-3 font-serif text-4xl text-forest md:text-5xl">
                Sanctuaries shaped by timber & mist.
              </h2>
            </div>
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 text-xs font-medium text-forest hover:underline"
            >
              View all rooms <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {enabledCategories.map((cat) => {
              const avail = checkCategoryAvailability({
                category: cat,
                rooms,
                bookings,
                blocks,
                quotas,
                checkIn: searchCheckIn,
                checkOut: searchCheckOut,
                roomsRequested: 1,
                adults: 1,
                children: 0,
              });

              return (
                <div
                  key={cat.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={assetUrl(cat.photos[0] || '/images/hill-house-room.png')}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                    />
                    <span
                      className={`absolute right-4 top-4 rounded-full px-3 py-1.5 text-[10px] font-medium ${
                        avail.availableCount > 0
                          ? 'bg-emerald-50/95 text-emerald-900'
                          : 'bg-red-50/95 text-red-800'
                      }`}
                    >
                      {avail.availableCount > 0
                        ? `${avail.availableCount} available`
                        : 'Sold out for dates'}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-3xl text-forest">{cat.name}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal/55">
                          <Users size={12} /> Up to {cat.maxGuests} guests · {cat.bedType}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-serif text-2xl text-forest">
                          ₹{cat.basePrice.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-charcoal/45">starting / night</p>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-2 text-xs leading-6 text-charcoal/60">
                      {cat.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {cat.facilities.slice(0, 3).map((f) => (
                        <span
                          key={f}
                          className="rounded-full bg-beige/60 px-3 py-1 text-[10px] text-charcoal/70"
                        >
                          {f}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex gap-2.5 pt-6">
                      <Link
                        to={`/rooms/${cat.slug}`}
                        className="flex-1 rounded-full border border-forest/20 py-2.5 text-center text-xs font-medium text-forest transition hover:bg-beige/40"
                      >
                        View Room
                      </Link>
                      <Link
                        to={`/booking?category=${cat.slug}&checkIn=${searchCheckIn}&checkOut=${searchCheckOut}`}
                        className="flex-1 rounded-full bg-forest py-2.5 text-center text-xs font-medium text-white transition hover:bg-olive"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. EXPERIENCES */}
      <section className="px-6 py-12 md:py-16">
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Experiences</p>
              <h2 className="mt-3 font-serif text-4xl text-forest md:text-5xl">
                Quiet rhythms of the Nilgiris.
              </h2>
            </div>
            <Link
              to="/experience"
              className="inline-flex items-center gap-2 text-xs font-medium text-forest hover:underline"
            >
              Explore all experiences <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {experiences.slice(0, 6).map((exp, idx) => {
              const Icon = experienceIcons[idx % experienceIcons.length];
              return (
                <Link
                  key={exp.slug}
                  to={`/experience/${exp.slug}`}
                  className="group rounded-3xl border border-forest/10 bg-white p-7 transition hover:-translate-y-1 hover:shadow-md"
                >
                  <Icon className="text-gold" size={22} strokeWidth={1.5} />
                  <h3 className="mt-7 font-serif text-2xl text-forest">{exp.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-charcoal/60">{exp.summary}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-forest">
                    Discover <ArrowRight size={13} className="transition group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. CURATED PHOTOGRAPHY */}
      <section className="border-t border-forest/10 bg-beige/35 px-6 py-12 md:py-16">
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Curated Photography</p>
              <h2 className="mt-3 font-serif text-4xl text-forest md:text-5xl">
                Glimpses of Hill House.
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 text-xs font-medium text-forest hover:underline"
            >
              Open full gallery <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-4">
            {gallery.slice(0, 6).map((item, idx) => (
              <Link
                key={item.id}
                to="/gallery"
                className={`group relative overflow-hidden rounded-2xl ${
                  idx === 0 || idx === 3 ? 'md:col-span-2 aspect-[16/10]' : 'aspect-[4/3]'
                }`}
              >
                <img
                  src={assetUrl(item.image)}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest/75 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white opacity-0 transition group-hover:opacity-100">
                  <p className="text-[10px] uppercase tracking-widest text-gold">{item.category}</p>
                  <p className="font-display text-2xl font-medium tracking-wide drop-shadow-sm">{item.title}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest px-8 py-8 text-white">
            <div>
              <p className="text-[10px] uppercase tracking-[.22em] text-gold">
                Live Availability & Direct Reservations
              </p>
              <h3 className="mt-2 font-serif text-3xl">Ready for a quieter pace in Kotagiri?</h3>
            </div>
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-xs font-semibold text-forest transition hover:bg-[#cbb07a]"
            >
              <CalendarDays size={15} /> Check Live Calendar
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
