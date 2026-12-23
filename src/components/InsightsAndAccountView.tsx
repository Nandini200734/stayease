import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { Download, RotateCcw, Database } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import { buildMonthlyRevenueSeries, exportToCsv, formatCurrency } from '../utils/hotelLogic';
import { ConfirmModal, MetricCard, SectionHeader } from './ui/Primitives';

export const ReportsView: React.FC = () => {
  const { state, notify } = useStayEase();
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');

  const revenueData = buildMonthlyRevenueSeries(state.invoices);
  const staffPerf = state.staff.map((s) => ({
    name: s.fullName.split(' ')[0],
    completed: s.completedTasks,
    dept: s.department,
  }));

  const recoveredCount = state.lostFoundMatches.filter((m) => m.status === 'Recovered').length;
  const completedServices = state.serviceRequests.filter((s) => s.status === 'Completed').length;

  const handleExportCsv = () => {
    exportToCsv(
      'stayease-bookings-report.csv',
      ['Booking Code', 'Guest', 'Room', 'Check-in', 'Checkout', 'Nights', 'Total (USD)', 'Status'],
      state.bookings.map((b) => [
        b.bookingCode,
        b.customerName,
        b.roomNumber,
        b.checkIn,
        b.checkOut,
        b.nights,
        b.totalPrice,
        b.status,
      ])
    );
    notify('success', 'CSV report downloaded.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Reports & Analytics"
        subtitle="Operational metrics across bookings, revenue, Comfort Zone ratings, SilentService, Lost & Found, and staff completion."
        action={
          <div className="flex items-center gap-2">
            <select aria-label="Report period" value={period} onChange={(e) => setPeriod(e.target.value as 'monthly' | 'annual')} className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg">
              <option value="monthly">Last 6 Months</option>
              <option value="annual">Annual Snapshot</option>
            </select>
            <button type="button" onClick={handleExportCsv} className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Bookings Logged" value={state.bookings.length} />
        <MetricCard label="Annualized Revenue" value={formatCurrency(revenueData.reduce((a, b) => a + b.revenue, 0) * (period === 'annual' ? 2 : 1))} tone="teal" />
        <MetricCard label="Completed SilentService" value={completedServices} hint={`of ${state.serviceRequests.length} total`} />
        <MetricCard label="Recovered Lost Items" value={recoveredCount} hint={`of ${state.lostReports.length} reports`} tone="gold" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-[#0B1F3A] mb-4">Revenue Trajectory</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val) => [formatCurrency(Number(val) || 0), 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#0B1F3A" fill="#0B1F3A" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-[#0B1F3A] mb-4">Staff Task Completion</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={staffPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="completed" name="Completed Tasks" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};

export const ProfileView: React.FC = () => {
  const { currentUser, updateCurrentUserProfile } = useStayEase();
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.address || '');

  if (!currentUser) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <SectionHeader title="My Profile" subtitle={`Signed in as ${currentUser.email} · Role: ${currentUser.role.toUpperCase()}`} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateCurrentUserProfile({ name: name.trim(), phone: phone.trim(), address: address.trim() });
        }}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <div>
          <label htmlFor="pf-name" className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
          <input id="pf-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label htmlFor="pf-email" className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
          <input id="pf-email" readOnly value={currentUser.email} className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-500" />
        </div>
        <div>
          <label htmlFor="pf-phone" className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
          <input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label htmlFor="pf-addr" className="block text-xs font-medium text-slate-700 mb-1">Address</label>
          <input id="pf-addr" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div className="pt-2">
          <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] cursor-pointer">
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const { mode, firebaseConnected, firebaseStatusMessage, resetDemoData, seedFirebaseDemoRooms, currentUser } = useStayEase();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl">
      <SectionHeader
        title="Settings & Database Status"
        subtitle="Inspect Cloud Firestore connectivity, Gemini AI configuration readiness, and manage demo records."
      />

      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#0B1F3A]">Active Data Mode</h2>
            <p className="text-xs text-slate-600 mt-1">
              {mode === 'firebase'
                ? 'Live Firebase Mode — Authenticated records sync to Cloud Firestore.'
                : 'Demo Mode — Sample hotel records persist in browser localStorage and are kept clearly separate from live Firestore records.'}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0F766E] whitespace-nowrap">
            {mode === 'firebase' ? 'Live Firestore' : 'Demo Mode'}
          </span>
        </div>

        <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-1">
          <p><strong>Firestore Connectivity:</strong> {firebaseConnected ? 'Connected' : 'Offline'} — {firebaseStatusMessage}</p>
          <p><strong>Authentication:</strong> Google Sign-In enabled via Firebase Authentication. Email/Password can also be enabled in the Firebase Console.</p>
          <p><strong>Smart Lost &amp; Found AI:</strong> Calls the server-side <code className="font-mono text-[#0B1F3A]">/api/lost-found/match</code> endpoint powered by Gemini.</p>
        </div>

        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
          {mode === 'demo' && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Sample Data
            </button>
          )}
          {mode === 'firebase' && currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={seedFirebaseDemoRooms}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-1.5 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Seed Starter Rooms to Firestore
            </button>
          )}
        </div>
      </section>

      <ConfirmModal
        open={confirmReset}
        title="Reset demo sample records?"
        description="This restores all sample rooms, bookings, ratings, requests, and invoices back to the initial StayEase demonstration dataset."
        confirmLabel="Reset Demo Data"
        danger={false}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};
