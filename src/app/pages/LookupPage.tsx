import { FormEvent, useState } from 'react';
import { Search, XCircle } from 'lucide-react';
import { useHotel } from '../store';
import { Booking } from '../types';
import { PageHero } from '../components/Layout';
import { useToast } from '../components/Toast';

export function LookupPage() {
  const { lookupBooking, updateBookingStatus, requestBookingModification } = useHotel();
  const { toast } = useToast();
  const [reference, setReference] = useState('');
  const [contact, setContact] = useState('');
  const [found, setFound] = useState<Booking | null>(null);
  const [searched, setSearched] = useState(false);
  const [modNote, setModNote] = useState('');

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const res = lookupBooking(reference, contact);
    setFound(res);
    setSearched(true);
    if (!res) {
      toast('No matching booking found. Please verify your reference and email/phone.', 'error');
    }
  }

  function handleCancel() {
    if (!found) return;
    updateBookingStatus(found.reference, 'Cancelled', found.guestName);
    setFound({ ...found, status: 'Cancelled' });
    toast('Your booking has been cancelled and room inventory has been released.', 'success');
  }

  function handleModification(e: FormEvent) {
    e.preventDefault();
    if (!found || !modNote.trim()) return;
    requestBookingModification(found.reference, modNote);
    setFound({ ...found, modificationRequest: modNote });
    setModNote('');
    toast('Modification request sent to the Hill House front desk.', 'success');
  }

  return (
    <>
      <PageHero
        eyebrow="Guest Services"
        title="Manage your reservation."
        intro="Look up your booking using your reference ID and registered email or phone number."
      />
      <section className="px-6 py-12">
        <div className="mx-auto max-w-2xl space-y-8">
          <form
            onSubmit={handleSearch}
            className="grid gap-4 rounded-3xl border border-forest/12 bg-white p-6 shadow-sm sm:grid-cols-2"
          >
            <label className="field">
              <span>Booking Reference *</span>
              <input
                required
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g., HH-2026-1234AB"
              />
            </label>
            <label className="field">
              <span>Registered Email or Phone *</span>
              <input
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="email@example.com or phone"
              />
            </label>
            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-full bg-forest py-3 text-xs font-semibold text-white sm:col-span-2"
            >
              <Search size={14} /> Find My Booking
            </button>
          </form>

          {searched && !found && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-xs text-red-800">
              No reservation matched that reference and contact detail.
            </div>
          )}

          {found && (
            <div className="rounded-3xl border border-forest/12 bg-white p-7 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/10 pb-5">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-charcoal/45">
                    {found.reference}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl text-forest">{found.categoryName}</h2>
                  <p className="mt-1 text-xs text-charcoal/60">
                    Guest: {found.guestName} · Rooms: {found.roomNumbers.join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                      found.status === 'Cancelled'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {found.status}
                  </span>
                  <p className="mt-1 text-[11px] text-charcoal/50">
                    Payment: {found.paymentStatus}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-charcoal/45">Check-in</p>
                  <p className="mt-1 font-medium text-forest">{found.checkIn}</p>
                </div>
                <div>
                  <p className="text-charcoal/45">Check-out</p>
                  <p className="mt-1 font-medium text-forest">{found.checkOut}</p>
                </div>
                <div>
                  <p className="text-charcoal/45">Total Estimated</p>
                  <p className="mt-1 font-serif text-xl text-forest">
                    ₹{found.pricing.finalTotal.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {found.modificationRequest && (
                <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Modification Request Logged:</strong> {found.modificationRequest}
                </div>
              )}

              {found.status !== 'Cancelled' && found.status !== 'Checked out' && (
                <div className="mt-7 space-y-5 border-t border-forest/10 pt-6">
                  <form onSubmit={handleModification} className="flex flex-col gap-3 sm:flex-row">
                    <input
                      value={modNote}
                      onChange={(e) => setModNote(e.target.value)}
                      placeholder="Request date change, extra bed, or arrival time update..."
                      className="flex-1 rounded-xl border border-forest/15 px-4 py-2.5 text-xs focus:border-gold focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-full border border-forest/25 px-5 py-2.5 text-xs font-medium text-forest hover:bg-beige/40"
                    >
                      Request Modification
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <XCircle size={14} /> Cancel Reservation
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
