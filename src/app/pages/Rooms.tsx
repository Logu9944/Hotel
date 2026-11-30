import { Link, useParams } from 'react-router';
import { ArrowLeft, Check, Users } from 'lucide-react';
import { addDaysStr, assetUrl, checkCategoryAvailability, todayStr } from '../engine';
import { useHotel } from '../store';
import { NotFound, PageHero } from '../components/Layout';

export function Rooms() {
  const { categories, rooms, bookings, blocks, quotas } = useHotel();
  const checkIn = addDaysStr(todayStr(), 1);
  const checkOut = addDaysStr(todayStr(), 2);

  return (
    <>
      <PageHero
        eyebrow="Rooms & Suites"
        title="Rest easy. Wake gently."
        intro="Five distinct room categories across our Kotagiri sanctuary, each crafted with warm natural materials and live inventory availability."
      />
      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto grid max-w-[1240px] gap-6 md:grid-cols-2">
          {categories
            .filter((c) => c.enabled)
            .map((cat) => {
              const avail = checkCategoryAvailability({
                category: cat,
                rooms,
                bookings,
                blocks,
                quotas,
                checkIn,
                checkOut,
                roomsRequested: 1,
                adults: 1,
                children: 0,
              });
              const totalInCat = rooms.filter((r) => r.categoryId === cat.id && r.enabled).length;

              return (
                <div
                  key={cat.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-sm"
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
                          ? 'bg-cream text-forest'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      {avail.availableCount > 0
                        ? `${avail.availableCount} of ${totalInCat} rooms available`
                        : 'Currently unavailable'}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-serif text-3xl text-forest">{cat.name}</h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal/55">
                          <Users size={13} /> {cat.bedType} · Max {cat.maxGuests} guests (
                          {cat.maxAdults}A / {cat.maxChildren}C)
                        </p>
                      </div>
                      <p className="text-right font-serif text-2xl text-forest">
                        ₹{cat.basePrice.toLocaleString('en-IN')}
                        <span className="block font-sans text-[9px] text-charcoal/40">
                          starting / night
                        </span>
                      </p>
                    </div>
                    <p className="mt-4 text-xs leading-6 text-charcoal/60">{cat.description}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {cat.facilities.map((f) => (
                        <span
                          key={f}
                          className="rounded-full bg-beige/55 px-3 py-1.5 text-[10px] text-charcoal/70"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex gap-3 pt-6">
                      <Link
                        to={`/rooms/${cat.slug}`}
                        className="flex-1 rounded-full border border-forest/20 py-3 text-center text-xs font-medium text-forest transition hover:bg-beige/40"
                      >
                        View Room
                      </Link>
                      <Link
                        to={`/booking?category=${cat.slug}`}
                        className="flex-1 rounded-full bg-forest py-3 text-center text-xs font-medium text-white transition hover:bg-olive"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </section>
    </>
  );
}

export function RoomDetail() {
  const { slug } = useParams();
  const { categories, rooms, bookings, blocks, quotas } = useHotel();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return <NotFound />;

  const checkIn = addDaysStr(todayStr(), 1);
  const checkOut = addDaysStr(todayStr(), 2);
  const avail = checkCategoryAvailability({
    category: cat,
    rooms,
    bookings,
    blocks,
    quotas,
    checkIn,
    checkOut,
    roomsRequested: 1,
    adults: 1,
    children: 0,
  });

  return (
    <section className="px-6 py-10 md:py-16">
      <div className="mx-auto max-w-[1240px]">
        <Link to="/rooms" className="inline-flex items-center gap-2 text-xs text-charcoal/55 hover:text-forest">
          <ArrowLeft size={14} /> All rooms
        </Link>
        <div className="mt-7 grid gap-10 lg:grid-cols-[1.15fr_.85fr]">
          <div className="space-y-4">
            <img
              src={assetUrl(cat.photos[0] || '/images/hill-house-room.png')}
              alt={cat.name}
              className="aspect-[4/3] w-full rounded-3xl object-cover"
            />
            {cat.photos.length > 1 && (
              <div className="grid grid-cols-2 gap-4">
                {cat.photos.slice(1).map((p, idx) => (
                  <img
                    key={idx}
                    src={assetUrl(p)}
                    alt={`${cat.name} ${idx + 2}`}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col justify-center">
            <p className="eyebrow">
              {avail.availableCount > 0
                ? `${avail.availableCount} rooms available`
                : 'Currently sold out'}
            </p>
            <h1 className="mt-4 font-serif text-5xl text-forest md:text-6xl">{cat.name}</h1>
            <p className="mt-5 text-sm leading-7 text-charcoal/65">{cat.description}</p>

            <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-white p-4">
                <p className="text-[10px] uppercase tracking-wider text-charcoal/45">Capacity</p>
                <p className="mt-1 font-medium text-forest">
                  Up to {cat.maxGuests} guests ({cat.maxAdults} Adults, {cat.maxChildren} Children)
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4">
                <p className="text-[10px] uppercase tracking-wider text-charcoal/45">Bedding</p>
                <p className="mt-1 font-medium text-forest">{cat.bedType}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {cat.facilities.map((a) => (
                <div key={a} className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs">
                  <Check size={14} className="shrink-0 text-gold" />
                  <span>{a}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-forest/10 pt-6">
              <div>
                <p className="font-serif text-3xl text-forest">
                  ₹{cat.basePrice.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-charcoal/45">
                  starting per night · max {cat.maxRoomsPerBooking} rooms/booking
                </p>
              </div>
              <Link
                to={`/booking?category=${cat.slug}`}
                className="rounded-full bg-forest px-7 py-3.5 text-sm font-medium text-white transition hover:bg-olive"
              >
                Book this room
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
