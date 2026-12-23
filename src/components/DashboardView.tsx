import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { ArrowRight, Sparkles, Bell, SearchCheck, Plus, CalendarCheck, ClipboardCheck } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import { buildMonthlyRevenueSeries, formatCurrency } from '../utils/hotelLogic';
import { MetricCard, SectionHeader, StatusLabel } from './ui/Primitives';

const PIE_COLORS = ['#0D9488', '#0B1F3A', '#C59B43', '#94A3B8', '#E11D48'];

export const DashboardView: React.FC = () => {
  const { currentUser, state, setActiveView } = useStayEase();
  if (!currentUser) return null;

  const today = new Date().toISOString().slice(0, 10);
  const totalRooms = state.rooms.length;
  const availableRooms = state.rooms.filter((r) => r.status === 'Available').length;
  const occupiedRooms = state.rooms.filter((r) => r.status === 'Occupied').length;
  const reservedRooms = state.rooms.filter((r) => r.status === 'Reserved').length;
  const todayCheckIns = state.bookings.filter((b) => b.checkIn === today && b.status !== 'Cancelled').length;
  const todayCheckOuts = state.bookings.filter((b) => b.checkOut === today && b.status !== 'Cancelled').length;
  const totalRevenue = state.invoices
    .filter((i) => i.paymentStatus === 'Paid')
    .reduce((acc, i) => acc + i.totalAmount, 0);
  const pendingServices = state.serviceRequests.filter(
    (s) => !['Completed', 'Cancelled'].includes(s.status)
  ).length;
  const pendingLostClaims = state.lostFoundMatches.filter((m) =>
    ['Possible Match Found', 'Verification Pending'].includes(m.status)
  ).length;

  const occupancyData = [
    { name: 'Available', value: availableRooms },
    { name: 'Occupied', value: occupiedRooms },
    { name: 'Reserved', value: reservedRooms },
    { name: 'Cleaning', value: state.rooms.filter((r) => r.status === 'Cleaning').length },
    { name: 'Maintenance', value: state.rooms.filter((r) => r.status === 'Maintenance').length },
  ].filter((d) => d.value > 0);

  const revenueSeries = buildMonthlyRevenueSeries(state.invoices);

  const serviceByCategory = Object.entries(
    state.serviceRequests.reduce<Record<string, number>>((acc, s) => {
      acc[s.category] = (acc[s.category] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([category, count]) => ({ category: category.split(' ')[0], count }))
    .slice(0, 6);

  // Customer Dashboard
  if (currentUser.role === 'customer') {
    const myBookings = state.bookings.filter((b) => b.customerId === currentUser.id);
    const activeStay = myBookings.find((b) => b.status === 'Checked In' || b.status === 'Confirmed');
    const myRequests = state.serviceRequests.filter((s) => s.customerId === currentUser.id);
    const myReports = state.lostReports.filter((r) => r.customerId === currentUser.id);
    const reviewable = myBookings.filter(
      (b) => b.status === 'Checked Out' && !state.roomRatings.some((r) => r.bookingId === b.id)
    );

    return (
      <div className="space-y-6">
        <SectionHeader
          title={`Welcome back, ${currentUser.name.split(' ')[0]}`}
          subtitle="Your stays, Comfort Zone recommendations, digital SilentService requests, and lost item recovery."
          action={
            <button
              type="button"
              onClick={() => setActiveView('comfort-zone')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#ECDBA8]" />
              Find My Comfort Room
            </button>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard label="My Bookings" value={myBookings.length} hint={activeStay ? `Active: Room ${activeStay.roomNumber}` : 'Ready for your next stay'} />
          <MetricCard label="Active SilentService" value={myRequests.filter((r) => r.status !== 'Completed' && r.status !== 'Cancelled').length} hint="Real-time digital tracking" tone="teal" />
          <MetricCard label="Lost & Found Reports" value={myReports.length} hint={myReports.some((r) => r.status.includes('Match') || r.status === 'Verification Pending') ? 'Possible match awaiting review' : 'No open matches'} tone="gold" />
          <MetricCard label="Pending Verified Reviews" value={reviewable.length} hint="Post-checkout stays ready to rate" />
        </div>

        {/* Highlight the three core StayEase innovations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setActiveView('comfort-zone')}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-[#0D9488] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C59B43]" />
                01. Comfort Zone
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F766E]" />
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Match rooms by verified guest ratings for cleanliness, bed comfort, quietness, lighting, and AC preferences.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('silent-service')}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-[#0D9488] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0D9488]" />
                02. SilentService
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F766E]" />
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Request water, extra towels, housekeeping, dining, or maintenance quietly with step-by-step live status tracking.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('lost-found')}
            className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-[#0D9488] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
                <SearchCheck className="w-4 h-4 text-[#0B1F3A]" />
                03. Smart Lost &amp; Found
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F766E]" />
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Report missing belongings and let Gemini AI surface possible matches for secure administrator verification.
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">Recent Bookings</h2>
              <button
                type="button"
                onClick={() => setActiveView('bookings')}
                className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-medium">Booking</th>
                    <th className="px-4 py-2.5 text-left font-medium">Room</th>
                    <th className="px-4 py-2.5 text-left font-medium">Dates</th>
                    <th className="px-4 py-2.5 text-left font-medium">Status</th>
                    <th className="px-5 py-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myBookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                        No bookings yet. Browse rooms to reserve your stay.
                      </td>
                    </tr>
                  ) : (
                    myBookings.slice(0, 5).map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs font-medium text-[#0B1F3A]">{b.bookingCode}</td>
                        <td className="px-4 py-3 text-slate-700">Room {b.roomNumber} · {b.roomCategory}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">{b.checkIn} → {b.checkOut}</td>
                        <td className="px-4 py-3"><StatusLabel status={b.status} /></td>
                        <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">{formatCurrency(b.totalPrice)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">Recent SilentService Requests</h2>
              <button
                type="button"
                onClick={() => setActiveView('silent-service')}
                className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                Track live
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {myRequests.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">No service requests submitted yet.</p>
              ) : (
                myRequests.slice(0, 4).map((r) => (
                  <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#0B1F3A]">
                        {r.category} <span className="text-xs font-mono text-slate-400 ml-1">{r.requestCode}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">Room {r.roomNumber} · {r.priority} priority</p>
                    </div>
                    <StatusLabel status={r.status} />
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Staff Dashboard
  if (currentUser.role === 'staff') {
    const pendingHk = state.housekeepingTasks.filter((t) => t.status !== 'Ready').length;
    const assignedRequests = state.serviceRequests.filter((s) => s.status !== 'Completed' && s.status !== 'Cancelled');
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Staff Operations Dashboard"
          subtitle="Manage incoming SilentService requests, housekeeping schedules, and found item registration."
          action={
            <button
              type="button"
              onClick={() => setActiveView('silent-service')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              Open Request Queue
            </button>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard label="Open Service Requests" value={assignedRequests.length} hint="Awaiting staff completion" tone="teal" />
          <MetricCard label="Pending Housekeeping" value={pendingHk} hint="Rooms scheduled for turnaround" tone="gold" />
          <MetricCard label="Found Items Logged" value={state.foundItems.length} hint="Stored safely on property" />
          <MetricCard label="Ready Rooms" value={availableRooms} hint={`Out of ${totalRooms} total rooms`} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">Incoming SilentService Queue</h2>
              <button type="button" onClick={() => setActiveView('silent-service')} className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer">
                Manage all
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {assignedRequests.slice(0, 6).map((req) => (
                <div key={req.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#0B1F3A]">
                      {req.category} <span className="text-xs font-mono text-slate-400">· {req.requestCode}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Room {req.roomNumber} · {req.priority} · {req.assignedStaffName || 'Unassigned'}
                    </p>
                  </div>
                  <StatusLabel status={req.status} />
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">Housekeeping Tasks</h2>
              <button type="button" onClick={() => setActiveView('housekeeping')} className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer">
                Update statuses
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {state.housekeepingTasks.slice(0, 6).map((task) => (
                <div key={task.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#0B1F3A]">
                      Room {task.roomNumber} · {task.taskType}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{task.notes}</p>
                  </div>
                  <StatusLabel status={task.status} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Admin & Receptionist Dashboard
  return (
    <div className="space-y-6">
      <SectionHeader
        title={currentUser.role === 'admin' ? 'Executive Operations Overview' : 'Front Desk Dashboard'}
        subtitle="Live occupancy, reservation activity, guest comfort insights, and service request queues."
        action={
          <>
            <button
              type="button"
              onClick={() => setActiveView('bookings')}
              className="px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              New Booking
            </button>
            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveView('rooms')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Manage Rooms
              </button>
            )}
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <MetricCard label="Total Rooms" value={totalRooms} />
        <MetricCard label="Available" value={availableRooms} tone="teal" />
        <MetricCard label="Occupied" value={occupiedRooms} />
        <MetricCard label="Reserved" value={reservedRooms} tone="gold" />
        <MetricCard label="Check-ins Today" value={todayCheckIns} />
        <MetricCard label="Checkouts Today" value={todayCheckOuts} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MetricCard label="Total Customers" value={state.customers.length} />
        <MetricCard label="Total Bookings" value={state.bookings.length} />
        <MetricCard label="Collected Revenue" value={formatCurrency(totalRevenue)} tone="teal" />
        <MetricCard label="Pending SilentService" value={pendingServices} tone={pendingServices > 0 ? 'gold' : 'navy'} />
        <MetricCard label="Pending Lost Claims" value={pendingLostClaims} tone={pendingLostClaims > 0 ? 'rose' : 'navy'} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B1F3A]">Monthly Revenue Trend</h2>
              <p className="text-xs text-slate-500">Collected invoice totals updated automatically</p>
            </div>
            <span className="text-xs font-mono text-[#0F766E] tabular-nums">USD</span>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="stayeaseRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(val) => [formatCurrency(Number(val) || 0), 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#0D9488" strokeWidth={2.5} fill="url(#stayeaseRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-[#0B1F3A]">Room Occupancy Mix</h2>
          <p className="text-xs text-slate-500 mb-3">Live inventory status breakdown</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={occupancyData} cx="50%" cy="50%" innerRadius={48} outerRadius={74} paddingAngle={3} dataKey="value">
                  {occupancyData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
            {occupancyData.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  {d.name}
                </span>
                <span className="font-mono font-medium text-[#0B1F3A] tabular-nums">{d.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Activity + Service Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B1F3A]">Recent Booking Activity</h2>
            <button type="button" onClick={() => setActiveView('bookings')} className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer">
              Manage bookings
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 text-left font-medium">ID</th>
                  <th className="px-4 py-2.5 text-left font-medium">Guest</th>
                  <th className="px-4 py-2.5 text-left font-medium">Room</th>
                  <th className="px-4 py-2.5 text-left font-medium">Stay Dates</th>
                  <th className="px-4 py-2.5 text-left font-medium">Status</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.bookings.slice(0, 6).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-[#0B1F3A]">{b.bookingCode}</td>
                    <td className="px-4 py-3 text-slate-800">{b.customerName}</td>
                    <td className="px-4 py-3 text-slate-600">#{b.roomNumber} · {b.roomCategory}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">{b.checkIn} → {b.checkOut}</td>
                    <td className="px-4 py-3"><StatusLabel status={b.status} /></td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">{formatCurrency(b.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#0B1F3A]">SilentService Breakdown</h2>
            <button type="button" onClick={() => setActiveView('silent-service')} className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer">
              Open
            </button>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceByCategory} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => setActiveView('comfort-analytics')}
              className="w-full flex items-center justify-between text-xs font-medium text-[#0B1F3A] hover:text-[#0F766E] py-1 cursor-pointer"
            >
              <span className="flex items-center gap-2"><Sparkles className="w-3.5 h-3.5 text-[#C59B43]" /> Comfort Zone Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveView('lost-found')}
              className="w-full flex items-center justify-between text-xs font-medium text-[#0B1F3A] hover:text-[#0F766E] py-1 cursor-pointer"
            >
              <span className="flex items-center gap-2"><SearchCheck className="w-3.5 h-3.5 text-[#0D9488]" /> Verify Lost &amp; Found Claims ({pendingLostClaims})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveView('housekeeping')}
              className="w-full flex items-center justify-between text-xs font-medium text-[#0B1F3A] hover:text-[#0F766E] py-1 cursor-pointer"
            >
              <span className="flex items-center gap-2"><ClipboardCheck className="w-3.5 h-3.5 text-slate-600" /> Housekeeping Schedule</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
