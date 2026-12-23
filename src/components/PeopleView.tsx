import React, { useState } from 'react';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { CustomerRecord, StaffDepartment, StaffMember } from '../types/stayease';
import { ConfirmModal, ModalDialog, SectionHeader, StatusLabel } from './ui/Primitives';

const DEPARTMENTS: StaffDepartment[] = ['Reception', 'Housekeeping', 'Maintenance', 'Restaurant', 'Management'];

export const CustomersView: React.FC = () => {
  const { currentUser, state, saveCustomer, deleteCustomer } = useStayEase();
  const isAdmin = currentUser?.role === 'admin';
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRecord | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const filtered = state.customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.customerCode.toLowerCase().includes(q)
    );
  });

  const openEdit = (c?: CustomerRecord) => {
    setEditing(c || null);
    setFullName(c?.fullName || '');
    setEmail(c?.email || '');
    setPhone(c?.phone || '');
    setAddress(c?.address || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCustomer({ id: editing?.id, fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), address: address.trim() });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Customer Management"
        subtitle="Guest directory, stay history, ratings count, and SilentService activity."
        action={
          <button type="button" onClick={() => openEdit()} className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-2 whitespace-nowrap cursor-pointer">
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guest name, email, or ID..." aria-label="Search customers" className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Customer ID</th>
                <th className="px-4 py-3 text-left font-medium">Full Name</th>
                <th className="px-4 py-3 text-left font-medium">Contact</th>
                <th className="px-4 py-3 text-right font-medium">Bookings</th>
                <th className="px-4 py-3 text-right font-medium">Reviews</th>
                <th className="px-4 py-3 text-right font-medium">Requests</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const bookingCount = state.bookings.filter((b) => b.customerId === c.id || b.customerEmail === c.email).length;
                const ratingCount = state.roomRatings.filter((r) => r.customerId === c.id).length;
                const reqCount = state.serviceRequests.filter((s) => s.customerId === c.id).length;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#0B1F3A]">{c.customerCode}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{c.fullName}</p>
                      <p className="text-xs text-slate-500 truncate max-w-[220px]">{c.address || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p>{c.email}</p>
                      <p className="text-slate-500 mt-0.5">{c.phone}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{bookingCount || c.totalStays}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{ratingCount}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{reqCount}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                      <button type="button" aria-label={`Edit ${c.fullName}`} onClick={() => openEdit(c)} className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                      {isAdmin && (
                        <button type="button" aria-label={`Delete ${c.fullName}`} onClick={() => setDeleteTarget(c)} className="p-1.5 text-slate-500 hover:text-rose-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Customer' : 'Add Customer'} maxWidthClass="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="cust-name" className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input id="cust-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="cust-email" className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input id="cust-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="cust-phone" className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input id="cust-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="cust-addr" className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input id="cust-addr" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">Save</button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.fullName}?`}
        description="This deletes the customer CRM record from StayEase."
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteCustomer(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export const StaffView: React.FC = () => {
  const { state, saveStaff, deleteStaff } = useStayEase();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);
  const [deptFilter, setDeptFilter] = useState('All');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState<StaffDepartment>('Housekeeping');
  const [roleTitle, setRoleTitle] = useState('');
  const [active, setActive] = useState(true);

  const visible = state.staff.filter((s) => deptFilter === 'All' || s.department === deptFilter);

  const openEdit = (s?: StaffMember) => {
    setEditing(s || null);
    setFullName(s?.fullName || '');
    setEmail(s?.email || '');
    setPhone(s?.phone || '');
    setDepartment(s?.department || 'Housekeeping');
    setRoleTitle(s?.roleTitle || '');
    setActive(s?.active ?? true);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveStaff({ id: editing?.id, fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), department, roleTitle: roleTitle.trim(), active });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Staff Management"
        subtitle="Manage departments, assignments, active availability, and task completion performance."
        action={
          <button type="button" onClick={() => openEdit()} className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-2 whitespace-nowrap cursor-pointer">
            <Plus className="w-4 h-4" />
            Add Staff
          </button>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1 rounded-lg w-fit">
        {['All', ...DEPARTMENTS].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDeptFilter(d)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              deptFilter === d ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Staff ID</th>
                <th className="px-4 py-3 text-left font-medium">Name &amp; Title</th>
                <th className="px-4 py-3 text-left font-medium">Department</th>
                <th className="px-4 py-3 text-left font-medium">Contact</th>
                <th className="px-4 py-3 text-right font-medium">Completed Tasks</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs text-[#0B1F3A]">{s.staffCode}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">{s.fullName}</p>
                    <p className="text-xs text-slate-500">{s.roleTitle}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700">{s.department}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">{s.email} · {s.phone}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#0F766E]">{s.completedTasks}</td>
                  <td className="px-4 py-3.5"><StatusLabel status={s.active ? 'Active' : 'Inactive'} /></td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
                    <button type="button" aria-label={`Edit ${s.fullName}`} onClick={() => openEdit(s)} className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                    <button type="button" aria-label={`Delete ${s.fullName}`} onClick={() => setDeleteTarget(s)} className="p-1.5 text-slate-500 hover:text-rose-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Staff Member' : 'Add Staff Member'} maxWidthClass="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="stf-name" className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input id="stf-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="stf-dept" className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select id="stf-dept" value={department} onChange={(e) => setDepartment(e.target.value as StaffDepartment)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="stf-title" className="block text-xs font-medium text-slate-700 mb-1">Role Title</label>
              <input id="stf-title" required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label htmlFor="stf-email" className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input id="stf-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="stf-phone" className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input id="stf-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Active shift member
          </label>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">Save</button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.fullName}?`}
        description="This removes the staff profile from the directory."
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteStaff(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
