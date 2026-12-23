import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { PriorityLevel, ServiceCategory, ServiceStatus } from '../types/stayease';
import { EmptyState, SectionHeader, StatusLabel } from './ui/Primitives';

const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Drinking Water',
  'Extra Towels',
  'Housekeeping',
  'Room Cleaning',
  'Food & Beverages',
  'Maintenance Assistance',
  'Extra Pillows',
  'Toiletries',
  'Laundry Service',
  'Other Special Request',
];

const FLOW_STEPS: ServiceStatus[] = ['Submitted', 'Accepted', 'Assigned', 'In Progress', 'Completed'];

export const SilentServiceView: React.FC = () => {
  const { currentUser, state, createServiceRequest, updateServiceRequest } = useStayEase();
  const isStaff = currentUser?.role !== 'customer';

  const activeBooking = state.bookings.find(
    (b) => b.customerId === currentUser?.id && ['Checked In', 'Confirmed'].includes(b.status)
  );

  const [category, setCategory] = useState<ServiceCategory>('Extra Towels');
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [roomNumber, setRoomNumber] = useState(activeBooking?.roomNumber || state.rooms[0]?.roomNumber || '204');
  const [description, setDescription] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [prioFilter, setPrioFilter] = useState('All');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const visibleRequests = useMemo(() => {
    return state.serviceRequests.filter((r) => {
      if (!isStaff && r.customerId !== currentUser?.id) return false;
      if (catFilter !== 'All' && r.category !== catFilter) return false;
      if (prioFilter !== 'All' && r.priority !== prioFilter) return false;
      return true;
    });
  }, [state.serviceRequests, isStaff, currentUser, catFilter, prioFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createServiceRequest({
      bookingId: activeBooking?.id,
      roomNumber: activeBooking?.roomNumber || roomNumber,
      category,
      priority,
      description: description.trim() || `${category} requested for Room ${activeBooking?.roomNumber || roomNumber}.`,
    });
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="SilentService — Digital Guest Requests"
        subtitle={
          isStaff
            ? 'Accept, assign, and complete guest service requests with full audit timeline. Requests remain open until staff mark them Completed.'
            : 'Request anything for your room quietly without calling reception and track progress live.'
        }
      />

      {!isStaff && (
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A]">Submit a SilentService Request</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SERVICE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                    category === c
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#0D9488]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="ss-room" className="block text-xs font-medium text-slate-700 mb-1">
                  Room Number {activeBooking ? '(Auto-linked)' : ''}
                </label>
                <input
                  id="ss-room"
                  required
                  value={activeBooking?.roomNumber || roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  readOnly={Boolean(activeBooking)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50"
                />
              </div>
              <div>
                <label htmlFor="ss-prio" className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select id="ss-prio" value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                  <option value="Low">Low</option>
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label htmlFor="ss-desc" className="block text-xs font-medium text-slate-700 mb-1">Details</label>
                <input id="ss-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Quantity, timing, or special notes..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center gap-2 cursor-pointer">
                <Plus className="w-4 h-4" />
                Submit Request
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Filter by category" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg">
          <option value="All">All Categories</option>
          {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Filter by priority" value={prioFilter} onChange={(e) => setPrioFilter(e.target.value)} className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg">
          <option value="All">All Priorities</option>
          {(['Low', 'Normal', 'High', 'Urgent'] as PriorityLevel[]).map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {visibleRequests.length === 0 ? (
        <EmptyState title="No service requests yet" description="New SilentService requests will appear here with a live visual tracking timeline." />
      ) : (
        <div className="space-y-4">
          {visibleRequests.map((req) => {
            const currentIdx = FLOW_STEPS.indexOf(req.status);
            return (
              <article key={req.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F3A]">{req.requestCode}</span>
                      <span className="text-slate-300">·</span>
                      <h3 className="text-base font-semibold text-[#0B1F3A]">{req.category}</h3>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-600">Room {req.roomNumber}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{req.description}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Guest: {req.customerName} · Priority: {req.priority} · Assigned: {req.assignedStaffName || 'Unassigned'}
                    </p>
                  </div>
                  <StatusLabel status={req.status} />
                </div>

                {/* Visual Timeline */}
                {req.status !== 'Cancelled' && (
                  <div className="grid grid-cols-5 gap-2 pt-2">
                    {FLOW_STEPS.map((step, idx) => {
                      const done = currentIdx >= idx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div className={`h-1.5 rounded-full ${done ? 'bg-[#0D9488]' : 'bg-slate-200'}`} />
                          <p className={`text-[11px] font-medium flex items-center gap-1 ${done ? 'text-[#0B1F3A]' : 'text-slate-400'}`}>
                            {done && <CheckCircle2 className="w-3 h-3 text-[#0D9488] shrink-0 hidden sm:inline" />}
                            <span className="truncate">{step}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {req.completionNotes && (
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    Staff note: {req.completionNotes}
                  </p>
                )}

                {/* Staff Controls */}
                {isStaff && req.status !== 'Completed' && req.status !== 'Cancelled' && (
                  <div className="flex flex-col md:flex-row md:items-center gap-2.5 pt-3 border-t border-slate-100">
                    <select
                      aria-label={`Assign staff to ${req.requestCode}`}
                      value={req.assignedStaffId || ''}
                      onChange={(e) => {
                        const member = state.staff.find((s) => s.id === e.target.value);
                        updateServiceRequest(req.id, {
                          assignedStaffId: member?.id,
                          assignedStaffName: member?.fullName,
                          status: req.status === 'Submitted' || req.status === 'Accepted' ? 'Assigned' : req.status,
                          note: member ? `Assigned to ${member.fullName}` : 'Unassigned',
                        });
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Assign Staff...</option>
                      {state.staff.map((s) => (
                        <option key={s.id} value={s.id}>{s.fullName} ({s.department})</option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={noteDrafts[req.id] || ''}
                      onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Optional staff / completion note..."
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />

                    <div className="flex items-center gap-1.5">
                      {req.status === 'Submitted' && (
                        <button type="button" onClick={() => updateServiceRequest(req.id, { status: 'Accepted', note: noteDrafts[req.id] })} className="px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                          Accept
                        </button>
                      )}
                      {['Accepted', 'Assigned'].includes(req.status) && (
                        <button type="button" onClick={() => updateServiceRequest(req.id, { status: 'In Progress', note: noteDrafts[req.id] })} className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132E52] rounded-lg cursor-pointer">
                          Start Progress
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => updateServiceRequest(req.id, { status: 'Completed', completionNotes: noteDrafts[req.id] || 'Service completed and verified.' })}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    </div>
                  </div>
                )}

                {!isStaff && req.status === 'Submitted' && (
                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => updateServiceRequest(req.id, { status: 'Cancelled', note: 'Cancelled by guest' })}
                      className="text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                    >
                      Cancel Request
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
