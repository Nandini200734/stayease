import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Star, Upload } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import { ROOM_IMAGES } from '../data/demoData';
import type {
  AcProfile,
  BedType,
  LightingProfile,
  NoiseLevel,
  Room,
  RoomCategory,
  RoomStatus,
  RoomView,
} from '../types/stayease';
import { calculateNights, formatCurrency, hasBookingConflict } from '../utils/hotelLogic';
import { ConfirmModal, EmptyState, ModalDialog, SafeImage, SectionHeader, StatusLabel } from './ui/Primitives';

const CATEGORIES: RoomCategory[] = ['Standard', 'Deluxe', 'Executive', 'Suite', 'Premium'];
const BED_TYPES: BedType[] = ['Single', 'Double', 'Queen', 'King'];
const VIEWS: RoomView[] = ['Garden', 'City', 'Pool', 'Courtyard'];
const NOISE_LEVELS: NoiseLevel[] = ['Quiet', 'Moderate', 'Lively'];
const LIGHTING_PROFILES: LightingProfile[] = ['Bright', 'Warm', 'Dim'];
const AC_PROFILES: AcProfile[] = ['Cool', 'Moderate', 'Warm'];
const ROOM_STATUSES: RoomStatus[] = ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'];

const DEFAULT_IMAGE_BY_CATEGORY: Record<RoomCategory, string> = {
  Standard: ROOM_IMAGES.standard,
  Deluxe: ROOM_IMAGES.deluxe,
  Executive: ROOM_IMAGES.executive,
  Suite: ROOM_IMAGES.suite,
  Premium: ROOM_IMAGES.premium,
};

export const RoomsView: React.FC = () => {
  const { currentUser, state, saveRoom, deleteRoom, createBooking, notify } = useStayEase();
  const isAdmin = currentUser?.role === 'admin';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);
  const [bookingRoom, setBookingRoom] = useState<Room | null>(null);

  // Room form state
  const [roomNumber, setRoomNumber] = useState('');
  const [category, setCategory] = useState<RoomCategory>('Deluxe');
  const [pricePerNight, setPricePerNight] = useState('220');
  const [floor, setFloor] = useState('2');
  const [bedType, setBedType] = useState<BedType>('King');
  const [maxOccupancy, setMaxOccupancy] = useState('2');
  const [view, setView] = useState<RoomView>('Garden');
  const [noiseLevel, setNoiseLevel] = useState<NoiseLevel>('Quiet');
  const [lighting, setLighting] = useState<LightingProfile>('Warm');
  const [acProfile, setAcProfile] = useState<AcProfile>('Cool');
  const [facilitiesText, setFacilitiesText] = useState('High-Speed Wi-Fi, Smart TV, Espresso Bar, Climate AC');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(ROOM_IMAGES.deluxe);
  const [status, setStatus] = useState<RoomStatus>('Available');

  // Quick booking modal state
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const plusThree = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  const [checkIn, setCheckIn] = useState(tomorrow);
  const [checkOut, setCheckOut] = useState(plusThree);
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState('');
  const [bookingError, setBookingError] = useState('');

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.rooms.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.roomNumber.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.view.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  }, [state.rooms, search, categoryFilter, statusFilter]);

  const openAddRoom = () => {
    setEditingRoom(null);
    setRoomNumber('');
    setCategory('Deluxe');
    setPricePerNight('240');
    setFloor('2');
    setBedType('King');
    setMaxOccupancy('2');
    setView('Garden');
    setNoiseLevel('Quiet');
    setLighting('Warm');
    setAcProfile('Cool');
    setFacilitiesText('High-Speed Wi-Fi, Smart Climate AC, Espresso Bar, Plush Robes');
    setDescription('');
    setImageUrl(ROOM_IMAGES.deluxe);
    setStatus('Available');
    setEditModalOpen(true);
  };

  const openEditRoom = (room: Room) => {
    setEditingRoom(room);
    setRoomNumber(room.roomNumber);
    setCategory(room.category);
    setPricePerNight(String(room.pricePerNight));
    setFloor(String(room.floor));
    setBedType(room.bedType);
    setMaxOccupancy(String(room.maxOccupancy));
    setView(room.view);
    setNoiseLevel(room.noiseLevel);
    setLighting(room.lighting);
    setAcProfile(room.acProfile);
    setFacilitiesText(room.facilities.join(', '));
    setDescription(room.description);
    setImageUrl(room.imageUrl);
    setStatus(room.status);
    setEditModalOpen(true);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('error', 'Please upload an image under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = roomNumber.trim();
    if (!num) {
      notify('error', 'Room number is required.');
      return;
    }
    const duplicate = state.rooms.find(
      (r) => r.roomNumber.toLowerCase() === num.toLowerCase() && r.id !== editingRoom?.id
    );
    if (duplicate) {
      notify('error', `Room ${num} already exists.`);
      return;
    }
    const price = Number(pricePerNight);
    if (Number.isNaN(price) || price <= 0) {
      notify('error', 'Price per night must be greater than 0.');
      return;
    }
    await saveRoom({
      id: editingRoom?.id,
      roomNumber: num,
      category,
      pricePerNight: price,
      floor: Math.max(1, Number(floor) || 1),
      bedType,
      maxOccupancy: Math.max(1, Number(maxOccupancy) || 2),
      view,
      noiseLevel,
      lighting,
      acProfile,
      facilities: facilitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: description.trim() || `${category} room featuring ${view.toLowerCase()} views and ${noiseLevel.toLowerCase()} acoustics.`,
      imageUrl: imageUrl || DEFAULT_IMAGE_BY_CATEGORY[category],
      status,
    });
    setEditModalOpen(false);
  };

  const handleBookConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingRoom) return;
    setBookingError('');
    try {
      await createBooking({
        roomId: bookingRoom.id,
        checkIn,
        checkOut,
        guests,
        notes,
      });
      setBookingRoom(null);
      setNotes('');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to complete booking.');
    }
  };

  const getRoomRatingMeta = (roomId: string) => {
    const reviews = state.roomRatings.filter((r) => r.roomId === roomId && r.verified);
    if (reviews.length === 0) return { avg: null, count: 0 };
    const sum = reviews.reduce((a, b) => a + b.overall, 0);
    return { avg: sum / reviews.length, count: reviews.length };
  };

  const nights = calculateNights(checkIn, checkOut);
  const bookingConflict = bookingRoom
    ? hasBookingConflict(state.bookings, bookingRoom.id, checkIn, checkOut)
    : undefined;

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isAdmin ? 'Room Management' : 'Browse Rooms & Availability'}
        subtitle="Inspect room specifications, verified Comfort Zone ratings, pricing, and live availability."
        action={
          isAdmin && (
            <button
              type="button"
              onClick={openAddRoom}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Room
            </button>
          )
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by room number, category, or view..."
            aria-label="Search rooms"
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="All">All Statuses</option>
            {ROOM_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <EmptyState
          title="No rooms match your filters"
          description="Adjust your search or category selection to view available rooms."
          actionLabel={isAdmin ? 'Add First Room' : 'Clear Filters'}
          onAction={() => {
            if (isAdmin) openAddRoom();
            else {
              setSearch('');
              setCategoryFilter('All');
              setStatusFilter('All');
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredRooms.map((room) => {
            const ratingMeta = getRoomRatingMeta(room.id);
            return (
              <article
                key={room.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <div className="relative">
                  <SafeImage
                    src={room.imageUrl}
                    alt={`Room ${room.roomNumber} - ${room.category}`}
                    className="w-full h-48 object-cover"
                    fallbackLabel={`Room ${room.roomNumber} · ${room.category}`}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        Floor {room.floor} · {room.view} View · {room.bedType}
                      </p>
                      <h3 className="text-lg font-bold text-[#0B1F3A] mt-0.5">
                        Room {room.roomNumber} — {room.category}
                      </h3>
                    </div>
                    <StatusLabel status={room.status} />
                  </div>

                  <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {room.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span>{room.noiseLevel} acoustics</span>
                    <span aria-hidden="true">·</span>
                    <span>{room.lighting} lighting</span>
                    <span aria-hidden="true">·</span>
                    <span>{room.acProfile} AC</span>
                    <span aria-hidden="true">·</span>
                    <span>Up to {room.maxOccupancy} guests</span>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5 text-xs">
                    {ratingMeta.avg !== null ? (
                      <>
                        <Star className="w-3.5 h-3.5 text-[#C59B43] fill-[#C59B43]" />
                        <span className="font-semibold text-[#0B1F3A] tabular-nums">
                          {ratingMeta.avg.toFixed(1)}/5
                        </span>
                        <span className="text-slate-500">
                          ({ratingMeta.count} verified review{ratingMeta.count === 1 ? '' : 's'})
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-500 italic">No verified reviews yet</span>
                    )}
                  </div>

                  <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-lg font-bold text-[#0B1F3A] font-mono tabular-nums">
                        {formatCurrency(room.pricePerNight)}
                      </span>
                      <span className="text-xs text-slate-500"> / night</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditRoom(room)}
                            aria-label={`Edit Room ${room.roomNumber}`}
                            className="p-2 text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(room)}
                            aria-label={`Delete Room ${room.roomNumber}`}
                            className="p-2 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {room.status !== 'Maintenance' && (
                        <button
                          type="button"
                          onClick={() => {
                            setBookingRoom(room);
                            setGuests(Math.min(2, room.maxOccupancy));
                            setBookingError('');
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Book Room
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Room Modal */}
      <ModalDialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
        subtitle="Configure room attributes used by Comfort Zone recommendations."
      >
        <form onSubmit={handleSaveRoom} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="rm-number" className="block text-xs font-medium text-slate-700 mb-1">Room Number</label>
              <input id="rm-number" required value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="210" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label htmlFor="rm-cat" className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                id="rm-cat"
                value={category}
                onChange={(e) => {
                  const next = e.target.value as RoomCategory;
                  setCategory(next);
                  if (!editingRoom) setImageUrl(DEFAULT_IMAGE_BY_CATEGORY[next]);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rm-price" className="block text-xs font-medium text-slate-700 mb-1">Price / Night (USD)</label>
              <input id="rm-price" type="number" min="1" required value={pricePerNight} onChange={(e) => setPricePerNight(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="rm-floor" className="block text-xs font-medium text-slate-700 mb-1">Floor</label>
              <input id="rm-floor" type="number" min="1" required value={floor} onChange={(e) => setFloor(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label htmlFor="rm-bed" className="block text-xs font-medium text-slate-700 mb-1">Bed Type</label>
              <select id="rm-bed" value={bedType} onChange={(e) => setBedType(e.target.value as BedType)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {BED_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rm-occ" className="block text-xs font-medium text-slate-700 mb-1">Max Guests</label>
              <input id="rm-occ" type="number" min="1" max="12" required value={maxOccupancy} onChange={(e) => setMaxOccupancy(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label htmlFor="rm-status" className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select id="rm-status" value={status} onChange={(e) => setStatus(e.target.value as RoomStatus)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {ROOM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="rm-view" className="block text-xs font-medium text-slate-700 mb-1">View</label>
              <select id="rm-view" value={view} onChange={(e) => setView(e.target.value as RoomView)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {VIEWS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rm-noise" className="block text-xs font-medium text-slate-700 mb-1">Noise Level</label>
              <select id="rm-noise" value={noiseLevel} onChange={(e) => setNoiseLevel(e.target.value as NoiseLevel)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {NOISE_LEVELS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rm-light" className="block text-xs font-medium text-slate-700 mb-1">Lighting</label>
              <select id="rm-light" value={lighting} onChange={(e) => setLighting(e.target.value as LightingProfile)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {LIGHTING_PROFILES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="rm-ac" className="block text-xs font-medium text-slate-700 mb-1">AC Profile</label>
              <select id="rm-ac" value={acProfile} onChange={(e) => setAcProfile(e.target.value as AcProfile)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {AC_PROFILES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rm-facilities" className="block text-xs font-medium text-slate-700 mb-1">Facilities (comma-separated)</label>
            <input id="rm-facilities" value={facilitiesText} onChange={(e) => setFacilitiesText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label htmlFor="rm-desc" className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea id="rm-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe ambiance, layout, and signature comforts..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Room Photograph</label>
            <div className="flex items-center gap-4">
              <SafeImage src={imageUrl} alt="Room preview" className="w-24 h-16 rounded-lg object-cover border border-slate-200" />
              <label className="px-3.5 py-2 text-xs font-medium text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
                <input type="file" accept="image/*" onChange={handleImageFile} className="sr-only" />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] cursor-pointer">
              {editingRoom ? 'Save Changes' : 'Create Room'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Quick Booking Modal */}
      <ModalDialog
        open={Boolean(bookingRoom)}
        onClose={() => setBookingRoom(null)}
        title={bookingRoom ? `Reserve Room ${bookingRoom.roomNumber} — ${bookingRoom.category}` : 'Reserve Room'}
        subtitle="Dates are verified in real time to prevent overlapping reservations."
        maxWidthClass="max-w-lg"
      >
        {bookingRoom && (
          <form onSubmit={handleBookConfirm} className="space-y-4">
            <SafeImage src={bookingRoom.imageUrl} alt={`Room ${bookingRoom.roomNumber}`} className="w-full h-40 rounded-lg object-cover" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bk-in" className="block text-xs font-medium text-slate-700 mb-1">Check-in Date</label>
                <input id="bk-in" type="date" required value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label htmlFor="bk-out" className="block text-xs font-medium text-slate-700 mb-1">Checkout Date</label>
                <input id="bk-out" type="date" required value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div>
              <label htmlFor="bk-guests" className="block text-xs font-medium text-slate-700 mb-1">Number of Guests (max {bookingRoom.maxOccupancy})</label>
              <input id="bk-guests" type="number" min={1} max={bookingRoom.maxOccupancy} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label htmlFor="bk-notes" className="block text-xs font-medium text-slate-700 mb-1">Special Requests</label>
              <textarea id="bk-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Extra pillows, quiet floor, arrival time..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>

            {bookingConflict && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                Date conflict: already reserved from {bookingConflict.checkIn} to {bookingConflict.checkOut} ({bookingConflict.bookingCode}).
              </div>
            )}
            {bookingError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {bookingError}
              </div>
            )}

            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-slate-600">
                {nights > 0 ? `${nights} night${nights > 1 ? 's' : ''} × ${formatCurrency(bookingRoom.pricePerNight)}` : 'Select valid dates'}
              </span>
              <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                {nights > 0 ? formatCurrency(nights * bookingRoom.pricePerNight) : '$0.00'}
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setBookingRoom(null)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                disabled={nights <= 0 || Boolean(bookingConflict)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] disabled:opacity-50 cursor-pointer"
              >
                Confirm Reservation
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete Room ${deleteTarget?.roomNumber}?`}
        description="This permanently removes the room from inventory. Historical bookings remain preserved."
        confirmLabel="Delete Room"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteRoom(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
