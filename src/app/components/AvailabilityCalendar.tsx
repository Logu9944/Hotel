import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getDayAvailabilitySummary, nightsBetween, parseDateStr, todayStr, toDateStr } from '../engine';
import { useHotel } from '../store';

type AvailabilityCalendarProps = {
  checkIn: string;
  checkOut: string;
  onSelectRange: (checkIn: string, checkOut: string) => void;
  compact?: boolean;
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function AvailabilityCalendar({
  checkIn,
  checkOut,
  onSelectRange,
  compact = false,
}: AvailabilityCalendarProps) {
  const { rooms, categories, bookings, blocks, quotas } = useHotel();
  const initialDate = checkIn ? parseDateStr(checkIn) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const today = todayStr();
  const nights = nightsBetween(checkIn, checkOut);

  const daysGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: ({ dateStr: string; day: number } | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: toDateStr(new Date(viewYear, viewMonth, d)),
        day: d,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleDayClick(dateStr: string, status: 'available' | 'full' | 'blocked') {
    if (dateStr < today) return;
    if (status === 'blocked') return;

    // If no checkIn or both checkIn & checkOut are set, start a new range
    if (!checkIn || (checkIn && checkOut)) {
      if (status === 'full') return;
      onSelectRange(dateStr, '');
      return;
    }

    // Selecting checkOut
    if (dateStr <= checkIn) {
      if (status === 'full') return;
      onSelectRange(dateStr, '');
    } else {
      onSelectRange(checkIn, dateStr);
    }
  }

  return (
    <div className={`rounded-3xl border border-forest/12 bg-white ${compact ? 'p-4' : 'p-6'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Live Availability Calendar</p>
          <h3 className="mt-1 font-serif text-2xl text-forest">
            {MONTHS[viewMonth]} {viewYear}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous month"
            className="grid size-9 place-items-center rounded-full border border-forest/15 text-forest transition hover:bg-beige/50"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next month"
            className="grid size-9 place-items-center rounded-full border border-forest/15 text-forest transition hover:bg-beige/50"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-forest/10 pb-3 text-[11px] text-charcoal/70">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-emerald-500" /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-red-500" /> Fully Booked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-stone-400" /> Unavailable / Blocked
        </span>
        <span className="ml-auto text-[10px] text-charcoal/50">
          Stay rules: {quotas.minStayNights}–{quotas.maxStayNights} nights
        </span>
      </div>

      {/* Weekday headers */}
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-charcoal/45">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1.5">
            {w}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {daysGrid.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const { dateStr, day } = cell;
          const summary = getDayAvailabilitySummary({
            date: dateStr,
            rooms,
            categories,
            bookings,
            blocks,
            quotas,
          });

          const isCheckIn = dateStr === checkIn;
          const isCheckOut = dateStr === checkOut;
          const inRange = Boolean(checkIn && checkOut && dateStr > checkIn && dateStr < checkOut);
          const isPast = dateStr < today;

          let bgClass = 'bg-emerald-50/70 text-emerald-950 border-emerald-200/80 hover:bg-emerald-100';
          let dotClass = 'bg-emerald-500';
          if (summary.status === 'full') {
            bgClass = 'bg-red-50 text-red-800 border-red-200';
            dotClass = 'bg-red-500';
          } else if (summary.status === 'blocked' || isPast) {
            bgClass = 'bg-stone-100 text-stone-400 border-stone-200/60 cursor-not-allowed';
            dotClass = 'bg-stone-400';
          }

          if (isCheckIn || isCheckOut) {
            bgClass = 'bg-forest text-white border-forest shadow-sm';
            dotClass = 'bg-gold';
          } else if (inRange) {
            bgClass = 'bg-forest/15 text-forest border-forest/30';
          }

          return (
            <button
              key={dateStr}
              type="button"
              disabled={isPast || summary.status === 'blocked'}
              onClick={() => handleDayClick(dateStr, summary.status)}
              title={
                isPast
                  ? 'Past date'
                  : summary.status === 'available'
                    ? `${summary.availableCount} rooms available`
                    : summary.status === 'full'
                      ? 'Fully Booked'
                      : 'Unavailable / Blocked'
              }
              className={`relative flex flex-col items-center justify-center rounded-xl border py-2 text-xs transition ${bgClass}`}
            >
              <span className="font-medium">{day}</span>
              <span className="mt-1 flex items-center gap-1 text-[9px] opacity-80">
                <span className={`size-1.5 rounded-full ${dotClass}`} />
                {!compact && !isPast && summary.status === 'available' && (
                  <span>{summary.availableCount}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-cream/80 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            <strong className="text-forest">Check-in:</strong>{' '}
            {checkIn || 'Select date'}
          </span>
          <span>
            <strong className="text-forest">Check-out:</strong>{' '}
            {checkOut || (checkIn ? 'Select check-out' : '—')}
          </span>
        </div>
        {nights > 0 && (
          <span className="rounded-full bg-forest px-3 py-1 text-[11px] font-medium text-white">
            {nights} {nights === 1 ? 'night' : 'nights'}
          </span>
        )}
      </div>
    </div>
  );
}
