import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { Booking, BookingStatus } from '../types/stayease';
import { calculateNights, formatCurrency, hasBookingConflict, isRoomAvailableForDates } from '../utils/hotelLogic';
import { ConfirmModal, EmptyState, ModalDialog, SectionHeader, StatusLabel } from './ui/Primitives';

export const BookingsView: React.FC<{ presetFilter?: 'All' | 'CheckIn' | 'CheckOut' }> = ({
  presetFilter = 'All',
}) => {
  const { currentUser, state, createBooking, updateBookingStatus } = useStayEase();
  const isStaffOps = currentUser?.role === 'admin' || currentUser?.role === 'receptionist';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const plusThree = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  const [checkIn, setCheckIn] = useState(tomorrow);
  const [checkOut, setCheckOut] = useState(plusThree);
  const [guests, setGuests] = useState(2);
  const [roomId, setRoomId] = useState(state.rooms[0]?.id || '');
  const [guestName, setGuestName] = useState(currentUser?.name || '');
  const [guestEmail, setGuestEmail] = useState(currentUser?.email || '');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const availableRooms = useMemo(
    () => state.rooms.filter((r) => isRoomAvailableForDates(r, state.bookings, checkIn, checkOut, guests)),
    [state.rooms, state.bookings, checkIn, checkOut, guests]
  );

  const visibleBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.bookings.filter((b) => {
      if (!isStaffOps && b.customerId !== currentUser?.id) return false;
      if (presetFilter === 'CheckIn' && !['Pending', 'Confirmed'].includes(b.status)) return false;
      if (presetFilter === 'CheckOut' && b.status !== 'Checked In') return false;
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.roomNumber.toLowerCase().includes(q)
      );
    });
  }, [state.bookings, isStaffOps, currentUser, presetFilter, statusFilter, search]);

  const selectedRoom = state.rooms.find((r) => r.id === roomId);
  const nights = calculateNights(checkIn, checkOut);
  const conflict = roomId ? hasBookingConflict(state.bookings, roomId, checkIn, checkOut) : undefined;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await createBooking({
        roomId,
        checkIn,
        checkOut,
        guests,
        notes,
        customerName: isStaffOps ? guestName.trim() || 'Walk-in Guest' : currentUser?.name,
        customerEmail: isStaffOps ? guestEmail.trim() : currentUser?.email,
      });
      setCreateOpen(false);
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create reservation.');
    }
  };

  const title =
    presetFilter === 'CheckIn'
      ? 'Guest Check-in Desk'
      : presetFilter === 'CheckOut'
      ? 'Guest Checkout Desk'
      : isStaffOps
      ? 'Booking Management'
      : 'My Bookings';

  const subtitle =
    presetFilter === 'CheckIn'
      ? 'Confirm arrivals and assign occupied status instantly.'
      : presetFilter === 'CheckOut'
      ? 'Complete departures and auto-schedule turnover housekeeping.'
      : 'Search reservations, prevent overlapping double bookings, and manage stay lifecycles.';

  return (
    <div className="space-y-6">
      <SectionHeader
        title={title}
        subtitle={subtitle}
        action={
          <button
            type="button"
            onClick={() => {
              setRoomId(availableRooms[0]?.id || state.rooms[0]?.id || '');
              setGuestName(isStaffOps ? '' : currentUser?.name || '');
              setGuestEmail(isStaffOps ? '' : currentUser?.email || '');
              setFormError('');
              setCreateOpen(true);
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Reservation
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking ID, guest, or room..."
            aria-label="Search bookings"
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30"
          />
        </div>
        {presetFilter === 'All' && (
          <select
            aria-label="Filter booking status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="All">All Statuses</option>
            {(['Pending', 'Confirmed', 'Checked In', 'Checked Out', 'Cancelled'] as BookingStatus[]).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}
      </div>

      {visibleBookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="There are no reservations matching the current view or filter."
          actionLabel="Create Reservation"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Booking ID</th>
                  <th className="px-4 py-3 text-left font-medium">Guest</th>
                  <th className="px-4 py-3 text-left font-medium">Room</th>
                  <th className="px-4 py-3 text-left font-medium">Check-in</th>
                  <th className="px-4 py-3 text-left font-medium">Checkout</th>
                  <th className="px-4 py-3 text-right font-medium">Nights</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0B1F3A]">{b.bookingCode}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{b.customerName}</p>
                      <p className="text-xs text-slate-500">{b.guests} guest{b.guests > 1 ? 's' : ''}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      Room {b.roomNumber} · {b.roomCategory}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600">{b.checkIn}</td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600">{b.checkOut}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{b.nights}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#0B1F3A]">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="px-4 py-3.5"><StatusLabel status={b.status} /></td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      {isStaffOps && b.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'Confirmed')}
                          className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                        >
                          Confirm
                        </button>
                      )}
                      {isStaffOps && ['Pending', 'Confirmed'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'Checked In')}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0D9488] rounded hover:bg-[#0F766E] cursor-pointer"
                        >
                          Check In
                        </button>
                      )}
                      {isStaffOps && b.status === 'Checked In' && (
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'Checked Out')}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0B1F3A] rounded hover:bg-[#132E52] cursor-pointer"
                        >
                          Check Out
                        </button>
                      )}
                      {['Pending', 'Confirmed'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Room Reservation"
        subtitle="Automatic night pricing and overlap guard enabled."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-in" className="block text-xs font-medium text-slate-700 mb-1">Check-in</label>
              <input id="res-in" type="date" required value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label htmlFor="res-out" className="block text-xs font-medium text-slate-700 mb-1">Checkout</label>
              <input id="res-out" type="date" required value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="res-room" className="block text-xs font-medium text-slate-700 mb-1">
                Room ({availableRooms.length} available for dates)
              </label>
              <select id="res-room" required value={roomId} onChange={(e) => setRoomId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {state.rooms.map((r) => {
                  const isConflict = Boolean(hasBookingConflict(state.bookings, r.id, checkIn, checkOut));
                  return (
                    <option key={r.id} value={r.id} disabled={r.status === 'Maintenance'}>
                      Room {r.roomNumber} · {r.category} ({formatCurrency(r.pricePerNight)}/night)
                      {isConflict ? ' — Occupied dates' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label htmlFor="res-guests" className="block text-xs font-medium text-slate-700 mb-1">Guests</label>
              <input id="res-guests" type="number" min={1} max={10} required value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>

          {isStaffOps && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-gname" className="block text-xs font-medium text-slate-700 mb-1">Guest Full Name</label>
                <input id="res-gname" required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Jordan Lee" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label htmlFor="res-gemail" className="block text-xs font-medium text-slate-700 mb-1">Guest Email</label>
                <input id="res-gemail" type="email" required value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="jordan@example.com" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="res-notes" className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea id="res-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Arrival preferences or requests..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>

          {conflict && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              Room {selectedRoom?.roomNumber} already has booking {conflict.bookingCode} ({conflict.checkIn} to {conflict.checkOut}). Pick another room or dates.
            </div>
          )}
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-slate-600">
              {nights > 0 && selectedRoom
                ? `${nights} night${nights > 1 ? 's' : ''} × ${formatCurrency(selectedRoom.pricePerNight)}`
                : 'Select valid check-in & checkout dates'}
            </span>
            <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
              {nights > 0 && selectedRoom ? formatCurrency(nights * selectedRoom.pricePerNight) : '$0.00'}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={nights <= 0 || Boolean(conflict)} className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] disabled:opacity-50 cursor-pointer">
              Confirm Booking
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Cancel booking ${cancelTarget?.bookingCode}?`}
        description="The reservation will be marked Cancelled and the room will become available again."
        confirmLabel="Cancel Booking"
        onCancel={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (cancelTarget) await updateBookingStatus(cancelTarget.id, 'Cancelled');
          setCancelTarget(null);
        }}
      />
    </div>
  );
};
