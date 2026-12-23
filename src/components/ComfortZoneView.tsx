import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Star, CheckCircle2, AlertCircle, SlidersHorizontal, ArrowLeftRight } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { ComfortPreference, ComfortRecommendation } from '../types/stayease';
import { calculateComfortRecommendations, calculateNights, formatCurrency } from '../utils/hotelLogic';
import { ModalDialog, SafeImage, SectionHeader, StatusLabel } from './ui/Primitives';

const DEFAULT_PREF: ComfortPreference = {
  id: 'pref-default',
  customerId: 'guest',
  noise: 'Quiet',
  temperature: 'Cool',
  lighting: 'Warm',
  view: 'Garden',
  bedType: 'King',
  preferredFloor: 'Low',
  cleanlinessImportance: 5,
  bedComfortImportance: 5,
  noiseSensitivity: 5,
};

export const ComfortZoneView: React.FC = () => {
  const { currentUser, state, saveComfortPreference, createBooking, notify } = useStayEase();
  const saved = (currentUser && state.comfortPreferences[currentUser.id]) || DEFAULT_PREF;
  const [pref, setPref] = useState<ComfortPreference>({
    ...saved,
    customerId: currentUser?.id || 'guest',
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [bookTarget, setBookTarget] = useState<ComfortRecommendation | null>(null);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const plusThree = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  const [checkIn, setCheckIn] = useState(tomorrow);
  const [checkOut, setCheckOut] = useState(plusThree);
  const [guests, setGuests] = useState(2);

  const recommendations = useMemo(
    () =>
      calculateComfortRecommendations(state.rooms, state.roomRatings, pref, state.bookings, {
        checkIn,
        checkOut,
        guests,
        onlyAvailable: true,
      }),
    [state.rooms, state.roomRatings, pref, state.bookings, checkIn, checkOut, guests]
  );

  const toggleCompare = (roomId: string) => {
    setCompareIds((prev) =>
      prev.includes(roomId)
        ? prev.filter((id) => id !== roomId)
        : prev.length >= 3
        ? (notify('info', 'Select up to 3 rooms to compare.'), prev)
        : [...prev, roomId]
    );
  };

  const comparedRooms = recommendations.filter((r) => compareIds.includes(r.room.id));
  const nights = calculateNights(checkIn, checkOut);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Comfort Zone — Personalized Room Finder"
        subtitle="Weighted 40% verified attribute ratings, 40% personal preference compatibility, and 20% overall verified rating. Missing reviews are treated neutrally, never poorly."
        action={
          compareIds.length >= 2 && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              Compare ({compareIds.length})
            </button>
          )
        }
      />

      {/* Preference Panel */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#0D9488]" />
            <h2 className="text-sm font-semibold text-[#0B1F3A]">Your Stay &amp; Comfort Preferences</h2>
          </div>
          <button
            type="button"
            onClick={() => saveComfortPreference({ ...pref, customerId: currentUser?.id || 'guest' })}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            Save Preferences
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mt-4">
          <div>
            <label htmlFor="cz-in" className="block text-xs font-medium text-slate-600 mb-1">Check-in</label>
            <input id="cz-in" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="cz-out" className="block text-xs font-medium text-slate-600 mb-1">Checkout</label>
            <input id="cz-out" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="cz-guests" className="block text-xs font-medium text-slate-600 mb-1">Guests</label>
            <input id="cz-guests" type="number" min={1} max={6} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="cz-noise" className="block text-xs font-medium text-slate-600 mb-1">Environment</label>
            <select id="cz-noise" value={pref.noise} onChange={(e) => setPref({ ...pref, noise: e.target.value as ComfortPreference['noise'] })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Quiet">Quiet</option>
              <option value="Normal">Normal</option>
            </select>
          </div>
          <div>
            <label htmlFor="cz-temp" className="block text-xs font-medium text-slate-600 mb-1">Temperature</label>
            <select id="cz-temp" value={pref.temperature} onChange={(e) => setPref({ ...pref, temperature: e.target.value as ComfortPreference['temperature'] })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Cool">Cool</option>
              <option value="Moderate">Moderate</option>
              <option value="Warm">Warm</option>
            </select>
          </div>
          <div>
            <label htmlFor="cz-light" className="block text-xs font-medium text-slate-600 mb-1">Lighting</label>
            <select id="cz-light" value={pref.lighting} onChange={(e) => setPref({ ...pref, lighting: e.target.value as ComfortPreference['lighting'] })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Warm">Warm</option>
              <option value="Bright">Bright</option>
              <option value="Dim">Dim</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mt-3.5">
          <div>
            <label htmlFor="cz-view" className="block text-xs font-medium text-slate-600 mb-1">Preferred View</label>
            <select id="cz-view" value={pref.view} onChange={(e) => setPref({ ...pref, view: e.target.value as ComfortPreference['view'] })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Any">Any View</option>
              <option value="Garden">Garden View</option>
              <option value="City">City View</option>
              <option value="Pool">Pool View</option>
            </select>
          </div>
          <div>
            <label htmlFor="cz-bed" className="block text-xs font-medium text-slate-600 mb-1">Bed Type</label>
            <select id="cz-bed" value={pref.bedType} onChange={(e) => setPref({ ...pref, bedType: e.target.value as ComfortPreference['bedType'] })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Any">Any Bed</option>
              <option value="King">King</option>
              <option value="Queen">Queen</option>
              <option value="Double">Double</option>
              <option value="Single">Single</option>
            </select>
          </div>
          <div>
            <label htmlFor="cz-floor" className="block text-xs font-medium text-slate-600 mb-1">Floor</label>
            <select id="cz-floor" value={pref.preferredFloor} onChange={(e) => setPref({ ...pref, preferredFloor: e.target.value as ComfortPreference['preferredFloor'] })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Any">Any Floor</option>
              <option value="Low">Low (1–2)</option>
              <option value="Mid">Mid (3–4)</option>
              <option value="High">High (5+)</option>
            </select>
          </div>
          <div>
            <label htmlFor="cz-clean" className="block text-xs font-medium text-slate-600 mb-1">
              Cleanliness ({pref.cleanlinessImportance}/5)
            </label>
            <input id="cz-clean" type="range" min={1} max={5} value={pref.cleanlinessImportance} onChange={(e) => setPref({ ...pref, cleanlinessImportance: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })} className="w-full accent-[#0D9488]" />
          </div>
          <div>
            <label htmlFor="cz-bedimp" className="block text-xs font-medium text-slate-600 mb-1">
              Bed Comfort ({pref.bedComfortImportance}/5)
            </label>
            <input id="cz-bedimp" type="range" min={1} max={5} value={pref.bedComfortImportance} onChange={(e) => setPref({ ...pref, bedComfortImportance: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })} className="w-full accent-[#0D9488]" />
          </div>
          <div>
            <label htmlFor="cz-noisesens" className="block text-xs font-medium text-slate-600 mb-1">
              Noise Sensitivity ({pref.noiseSensitivity}/5)
            </label>
            <input id="cz-noisesens" type="range" min={1} max={5} value={pref.noiseSensitivity} onChange={(e) => setPref({ ...pref, noiseSensitivity: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })} className="w-full accent-[#0D9488]" />
          </div>
        </div>
      </section>

      {/* Ranked Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0B1F3A]">
            {recommendations.length} available room{recommendations.length === 1 ? '' : 's'} ranked for your comfort
          </h2>
          <span className="text-xs text-slate-500">Unavailable &amp; overlapping rooms excluded automatically</span>
        </div>

        {recommendations.map((rec, index) => (
          <article
            key={rec.room.id}
            className="bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
          >
            <div className="lg:col-span-4 relative">
              <SafeImage
                src={rec.room.imageUrl}
                alt={`Room ${rec.room.roomNumber} - ${rec.room.category}`}
                className="w-full h-56 lg:h-full object-cover"
              />
            </div>

            <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      #{index + 1} Match · Floor {rec.room.floor} · {rec.room.view} View · {rec.room.bedType} Bed
                    </p>
                    <h3 className="text-xl font-bold text-[#0B1F3A] mt-0.5">
                      Room {rec.room.roomNumber} — {rec.room.category} Room
                    </h3>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="text-xs font-medium text-slate-500">Comfort Match</p>
                    <p className="text-3xl font-bold font-mono tabular-nums text-[#0F766E] leading-tight">
                      {rec.score}<span className="text-sm font-medium text-slate-400">/100</span>
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {rec.averageRating !== null ? (
                    <span className="flex items-center gap-1 font-semibold text-[#0B1F3A]">
                      <Star className="w-3.5 h-3.5 text-[#C59B43] fill-[#C59B43]" />
                      {rec.averageRating.toFixed(1)}/5
                      <span className="font-normal text-slate-500">
                        ({rec.reviewCount} verified review{rec.reviewCount === 1 ? '' : 's'})
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-500 italic">No verified reviews yet</span>
                  )}
                  {rec.hasInsufficientReviews && (
                    <span className="text-amber-700 font-medium">
                      · Insufficient reviews for full confidence (treated neutrally)
                    </span>
                  )}
                  <span className="text-slate-400">
                    · Ratings {rec.ratingScoreComponent}/40 · Preferences {rec.preferenceScoreComponent}/40 · Overall {rec.overallScoreComponent}/20
                  </span>
                </div>

                <p className="mt-3 text-sm text-slate-700 leading-relaxed">{rec.explanation}</p>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B1F3A] mb-1.5">Matching attributes</p>
                    <ul className="space-y-1">
                      {rec.matchingAttributes.slice(0, 5).map((m) => (
                        <li key={m} className="flex items-center gap-1.5 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {rec.nonMatchingAttributes.length > 0 && (
                    <div>
                      <p className="font-semibold text-[#0B1F3A] mb-1.5">Differences from preference</p>
                      <ul className="space-y-1">
                        {rec.nonMatchingAttributes.slice(0, 3).map((nm) => (
                          <li key={nm} className="flex items-center gap-1.5 text-slate-600">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            {nm}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {rec.reviewHighlights.length > 0 && (
                  <p className="mt-3.5 text-xs text-slate-600 italic border-t border-slate-100 pt-3">
                    Verified guest note: “{rec.reviewHighlights[0]}”
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div>
                  <span className="text-lg font-bold font-mono tabular-nums text-[#0B1F3A]">
                    {formatCurrency(rec.room.pricePerNight)}
                  </span>
                  <span className="text-xs text-slate-500"> / night</span>
                  {nights > 0 && (
                    <span className="text-xs text-slate-500 ml-2 tabular-nums">
                      ({nights} nights = {formatCurrency(nights * rec.room.pricePerNight)})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(rec.room.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      compareIds.includes(rec.room.id)
                        ? 'bg-[#EFFAF9] border-[#0D9488] text-[#0F766E]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {compareIds.includes(rec.room.id) ? 'Selected to Compare' : 'Compare'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookTarget(rec)}
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] transition-colors cursor-pointer"
                  >
                    Proceed to Book
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Side-by-side comparison modal */}
      <ModalDialog open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare Selected Rooms" maxWidthClass="max-w-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 text-left font-medium">Metric</th>
                {comparedRooms.map((r) => (
                  <th key={r.room.id} className="py-2 px-3 text-left font-semibold text-[#0B1F3A]">
                    Room {r.room.roomNumber} ({r.room.category})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-2.5 pr-3 text-slate-500">Comfort Match</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3 font-mono font-bold text-[#0F766E]">{r.score}/100</td>)}</tr>
              <tr><td className="py-2.5 pr-3 text-slate-500">Verified Rating</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3 font-mono">{r.averageRating ? `${r.averageRating.toFixed(1)}/5 (${r.reviewCount})` : 'Insufficient'}</td>)}</tr>
              <tr><td className="py-2.5 pr-3 text-slate-500">Price / Night</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3 font-mono">{formatCurrency(r.room.pricePerNight)}</td>)}</tr>
              <tr><td className="py-2.5 pr-3 text-slate-500">Cleanliness Avg</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3 font-mono">{r.attributeAverages.cleanliness?.toFixed(1) ?? '—'}</td>)}</tr>
              <tr><td className="py-2.5 pr-3 text-slate-500">Bed Comfort Avg</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3 font-mono">{r.attributeAverages.bedComfort?.toFixed(1) ?? '—'}</td>)}</tr>
              <tr><td className="py-2.5 pr-3 text-slate-500">Noise / Light / AC</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3">{r.room.noiseLevel} · {r.room.lighting} · {r.room.acProfile}</td>)}</tr>
              <tr><td className="py-2.5 pr-3 text-slate-500">View &amp; Bed</td>{comparedRooms.map((r) => <td key={r.room.id} className="py-2.5 px-3">{r.room.view} · {r.room.bedType}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </ModalDialog>

      {/* Direct Booking Modal */}
      <ModalDialog open={Boolean(bookTarget)} onClose={() => setBookTarget(null)} title={bookTarget ? `Book Room ${bookTarget.room.roomNumber}` : 'Book Room'} maxWidthClass="max-w-md">
        {bookTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              Confirming <strong>Room {bookTarget.room.roomNumber} ({bookTarget.room.category})</strong> — Comfort Match{' '}
              <span className="font-mono font-semibold text-[#0F766E]">{bookTarget.score}/100</span>.
            </p>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
              <div className="flex justify-between"><span className="text-slate-500">Dates</span><span className="font-mono">{checkIn} → {checkOut}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Guests</span><span>{guests}</span></div>
              <div className="flex justify-between font-semibold text-[#0B1F3A] pt-1 border-t border-slate-200"><span>Estimated Total</span><span className="font-mono">{formatCurrency(Math.max(1, nights) * bookTarget.room.pricePerNight)}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBookTarget(null)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  await createBooking({ roomId: bookTarget.room.id, checkIn, checkOut, guests, notes: `Booked via Comfort Zone (Match ${bookTarget.score}/100)` });
                  setBookTarget(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer"
              >
                Confirm Reservation
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};

export const ReviewsView: React.FC = () => {
  const { currentUser, state, submitRoomRating, notify } = useStayEase();
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [ratings, setRatings] = useState({
    cleanliness: 5,
    bedComfort: 5,
    noiseLevel: 5,
    lighting: 4,
    ac: 5,
    bathroom: 5,
    roomView: 4,
    overall: 5,
  });
  const [comment, setComment] = useState('');

  const eligibleBookings = state.bookings.filter(
    (b) =>
      b.customerId === currentUser?.id &&
      b.status === 'Checked Out' &&
      !state.roomRatings.some((r) => r.bookingId === b.id)
  );
  const myReviews = state.roomRatings.filter((r) => r.customerId === currentUser?.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedBookingId || eligibleBookings[0]?.id;
    if (!targetId) {
      notify('error', 'No completed checkout stays eligible for review.');
      return;
    }
    try {
      await submitRoomRating({ bookingId: targetId, ...ratings, comment });
      setComment('');
      setSelectedBookingId('');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  const fields: Array<{ key: keyof typeof ratings; label: string }> = [
    { key: 'cleanliness', label: 'Cleanliness' },
    { key: 'bedComfort', label: 'Bed Comfort' },
    { key: 'noiseLevel', label: 'Noise Level (5 = quiet)' },
    { key: 'lighting', label: 'Lighting' },
    { key: 'ac', label: 'Air Conditioning' },
    { key: 'bathroom', label: 'Bathroom Facilities' },
    { key: 'roomView', label: 'Room View' },
    { key: 'overall', label: 'Overall Comfort' },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Verified Room Reviews"
        subtitle="Only verified guests who have completed checkout can submit ratings powering Comfort Zone recommendations."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A]">Rate a Completed Stay</h2>
          {eligibleBookings.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              All of your checked-out stays have already been reviewed, or you do not have a completed checkout yet. Once a stay reaches <strong>Checked Out</strong> status, it appears here automatically.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="rev-bkg" className="block text-xs font-medium text-slate-700 mb-1">Select Verified Stay</label>
                <select
                  id="rev-bkg"
                  value={selectedBookingId || eligibleBookings[0].id}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {eligibleBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookingCode} — Room {b.roomNumber} ({b.checkIn} to {b.checkOut})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {fields.map((f) => (
                  <div key={f.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-700 font-medium">{f.label}</span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${f.label} ${star} stars`}
                          onClick={() => setRatings((prev) => ({ ...prev, [f.key]: star }))}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= ratings[f.key] ? 'text-[#C59B43] fill-[#C59B43]' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="rev-comment" className="block text-xs font-medium text-slate-700 mb-1">Your Review</label>
                <textarea id="rev-comment" required rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share specific feedback on quietness, mattress comfort, lighting, or view..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>

              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] cursor-pointer">
                Submit Verified Review
              </button>
            </form>
          )}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A]">Your Submitted Reviews</h2>
          <div className="mt-4 space-y-3">
            {myReviews.length === 0 ? (
              <p className="text-sm text-slate-500">You have not submitted any room reviews yet.</p>
            ) : (
              myReviews.map((r) => (
                <div key={r.id} className="border-b border-slate-100 pb-3 last:border-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#0B1F3A]">Room {r.roomNumber}</p>
                    <span className="text-xs font-mono font-bold text-[#0F766E]">{r.overall}/5 Verified</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Cleanliness {r.cleanliness} · Bed {r.bedComfort} · Noise {r.noiseLevel} · AC {r.ac}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export const ComfortAnalyticsView: React.FC = () => {
  const { state } = useStayEase();

  const roomStats = useMemo(() => {
    return state.rooms
      .map((room) => {
        const revs = state.roomRatings.filter((r) => r.roomId === room.id && r.verified);
        const avgOverall = revs.length > 0 ? revs.reduce((a, b) => a + b.overall, 0) / revs.length : 0;
        const avgClean = revs.length > 0 ? revs.reduce((a, b) => a + b.cleanliness, 0) / revs.length : 0;
        const avgBed = revs.length > 0 ? revs.reduce((a, b) => a + b.bedComfort, 0) / revs.length : 0;
        return {
          room: `#${room.roomNumber}`,
          roomNumber: room.roomNumber,
          category: room.category,
          reviews: revs.length,
          overall: Number(avgOverall.toFixed(2)),
          cleanliness: Number(avgClean.toFixed(2)),
          bedComfort: Number(avgBed.toFixed(2)),
        };
      })
      .sort((a, b) => b.overall - a.overall);
  }, [state.rooms, state.roomRatings]);

  const rated = roomStats.filter((r) => r.reviews > 0);
  const avgComfort =
    rated.length > 0 ? (rated.reduce((a, b) => a + b.overall, 0) / rated.length).toFixed(2) : '—';
  const highest = rated[0];
  const lowest = rated[rated.length - 1];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Comfort Zone Analytics"
        subtitle="Derived strictly from stored verified guest reviews—unrated rooms are clearly distinguished."
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Average Verified Rating</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">{avgComfort} / 5</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Total Verified Reviews</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-1">{state.roomRatings.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Highest-Rated Room</p>
          <p className="text-lg font-bold text-[#0B1F3A] mt-1">{highest ? `Room ${highest.roomNumber} (${highest.overall}/5)` : '—'}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Lowest-Rated Room</p>
          <p className="text-lg font-bold text-[#936D21] mt-1">{lowest ? `Room ${lowest.roomNumber} (${lowest.overall}/5)` : '—'}</p>
        </div>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="text-sm font-semibold text-[#0B1F3A] mb-4">Room-Wise Rating Comparison</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rated} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="room" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="overall" name="Overall" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="cleanliness" name="Cleanliness" fill="#0D9488" radius={[4, 4, 0, 0]} />
              <Bar dataKey="bedComfort" name="Bed Comfort" fill="#C59B43" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3 text-left font-medium">Room</th>
              <th className="px-4 py-3 text-left font-medium">Category</th>
              <th className="px-4 py-3 text-right font-medium">Verified Reviews</th>
              <th className="px-4 py-3 text-right font-medium">Cleanliness</th>
              <th className="px-4 py-3 text-right font-medium">Bed Comfort</th>
              <th className="px-4 py-3 text-right font-medium">Overall</th>
              <th className="px-5 py-3 text-left font-medium">Data Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {roomStats.map((r) => (
              <tr key={r.roomNumber}>
                <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0B1F3A]">Room {r.roomNumber}</td>
                <td className="px-4 py-3 text-slate-600">{r.category}</td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{r.reviews}</td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{r.reviews > 0 ? r.cleanliness.toFixed(1) : '—'}</td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{r.reviews > 0 ? r.bedComfort.toFixed(1) : '—'}</td>
                <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums">{r.reviews > 0 ? `${r.overall.toFixed(2)}/5` : '—'}</td>
                <td className="px-5 py-3"><StatusLabel status={r.reviews >= 3 ? 'Ready' : r.reviews > 0 ? 'Pending' : 'Insufficient Data'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
