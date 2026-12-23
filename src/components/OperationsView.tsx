import React, { useState } from 'react';
import { Plus, Printer, CreditCard, RotateCcw } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { HousekeepingStatus, HousekeepingTask, Invoice, PaymentRecord, PriorityLevel } from '../types/stayease';
import { formatCurrency } from '../utils/hotelLogic';
import { ModalDialog, SectionHeader, StatusLabel } from './ui/Primitives';

const HK_STATUSES: HousekeepingStatus[] = ['Pending', 'Assigned', 'In Progress', 'Cleaned', 'Inspected', 'Ready'];

export const HousekeepingView: React.FC = () => {
  const { state, updateHousekeepingTask, createHousekeepingTask } = useStayEase();
  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);

  const [roomId, setRoomId] = useState(state.rooms[0]?.id || '');
  const [taskType, setTaskType] = useState<HousekeepingTask['taskType']>('Turnover Cleaning');
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [assignedStaffId, setAssignedStaffId] = useState(state.staff[0]?.id || '');
  const [notes, setNotes] = useState('');

  const filtered = state.housekeepingTasks.filter((t) => statusFilter === 'All' || t.status === statusFilter);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const room = state.rooms.find((r) => r.id === roomId);
    const staff = state.staff.find((s) => s.id === assignedStaffId);
    if (!room) return;
    await createHousekeepingTask({
      roomId: room.id,
      roomNumber: room.roomNumber,
      taskType,
      priority,
      status: staff ? 'Assigned' : 'Pending',
      assignedStaffId: staff?.id,
      assignedStaffName: staff?.fullName,
      scheduledFor: new Date().toISOString().slice(0, 10),
      notes: notes.trim() || `${taskType} scheduled for Room ${room.roomNumber}.`,
    });
    setAddOpen(false);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Housekeeping Management"
        subtitle="Room cleaning schedules synchronized with checkouts and SilentService requests. Marking a task Ready automatically releases Cleaning rooms."
        action={
          <button type="button" onClick={() => setAddOpen(true)} className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-2 whitespace-nowrap cursor-pointer">
            <Plus className="w-4 h-4" />
            Schedule Task
          </button>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1 rounded-lg w-fit">
        {['All', ...HK_STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              statusFilter === s ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Task ID</th>
                <th className="px-4 py-3 text-left font-medium">Room &amp; Type</th>
                <th className="px-4 py-3 text-left font-medium">Assigned Staff</th>
                <th className="px-4 py-3 text-left font-medium">Priority</th>
                <th className="px-4 py-3 text-left font-medium">Notes</th>
                <th className="px-5 py-3 text-left font-medium">Workflow Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs text-[#0B1F3A]">{task.taskCode}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">Room {task.roomNumber}</p>
                    <p className="text-xs text-slate-500">{task.taskType} · {task.scheduledFor}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Assign staff for ${task.taskCode}`}
                      value={task.assignedStaffId || ''}
                      onChange={(e) => {
                        const member = state.staff.find((s) => s.id === e.target.value);
                        updateHousekeepingTask(task.id, {
                          assignedStaffId: member?.id,
                          assignedStaffName: member?.fullName,
                          status: task.status === 'Pending' && member ? 'Assigned' : task.status,
                        });
                      }}
                      className="text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white"
                    >
                      <option value="">Unassigned</option>
                      {state.staff.map((s) => (
                        <option key={s.id} value={s.id}>{s.fullName}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3.5"><StatusLabel status={task.priority} /></td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">{task.notes}</td>
                  <td className="px-5 py-3.5">
                    <select
                      aria-label={`Update status for ${task.taskCode}`}
                      value={task.status}
                      onChange={(e) => updateHousekeepingTask(task.id, { status: e.target.value as HousekeepingStatus })}
                      className="text-xs font-medium border border-slate-200 rounded-md px-2.5 py-1.5 bg-white text-[#0B1F3A]"
                    >
                      {HK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Schedule Housekeeping Task" maxWidthClass="max-w-md">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label htmlFor="hk-room" className="block text-xs font-medium text-slate-700 mb-1">Room</label>
            <select id="hk-room" value={roomId} onChange={(e) => setRoomId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {state.rooms.map((r) => <option key={r.id} value={r.id}>Room {r.roomNumber} ({r.status})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hk-type" className="block text-xs font-medium text-slate-700 mb-1">Task Type</label>
              <select id="hk-type" value={taskType} onChange={(e) => setTaskType(e.target.value as HousekeepingTask['taskType'])} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="Turnover Cleaning">Turnover Cleaning</option>
                <option value="Daily Tidy">Daily Tidy</option>
                <option value="Deep Clean">Deep Clean</option>
                <option value="Guest Request">Guest Request</option>
                <option value="Inspection">Inspection</option>
              </select>
            </div>
            <div>
              <label htmlFor="hk-prio" className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select id="hk-prio" value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="hk-staff" className="block text-xs font-medium text-slate-700 mb-1">Assign To</label>
            <select id="hk-staff" value={assignedStaffId} onChange={(e) => setAssignedStaffId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="">Unassigned</option>
              {state.staff.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.department})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="hk-notes" className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
            <textarea id="hk-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">Schedule</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};

export const BillingView: React.FC = () => {
  const { state, createOrUpdateInvoice, recordDemoPayment, refundInvoice } = useStayEase();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('Demo Card');

  const [bookingId, setBookingId] = useState(state.bookings[0]?.id || '');
  const [foodCharges, setFoodCharges] = useState('45');
  const [serviceCharges, setServiceCharges] = useState('15');
  const [discount, setDiscount] = useState('0');

  const totalPaid = state.invoices.filter((i) => i.paymentStatus === 'Paid').reduce((a, b) => a + b.totalAmount, 0);
  const totalPending = state.invoices.filter((i) => i.paymentStatus === 'Pending').reduce((a, b) => a + b.totalAmount, 0);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = await createOrUpdateInvoice({
      bookingId,
      foodCharges: Number(foodCharges) || 0,
      serviceCharges: Number(serviceCharges) || 0,
      discount: Number(discount) || 0,
    });
    setGenOpen(false);
    setSelectedInvoice(inv);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Billing & Payments"
        subtitle="Automatic room, service, tax (12%), and discount invoicing. Demo payment system clearly labelled until a live payment gateway is attached."
        action={
          <button type="button" onClick={() => setGenOpen(true)} className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-2 whitespace-nowrap cursor-pointer">
            <Plus className="w-4 h-4" />
            Generate / Update Invoice
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Collected (Paid)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Outstanding (Pending)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#936D21] mt-1">{formatCurrency(totalPending)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Payment Mode</p>
          <p className="text-sm font-semibold text-[#0B1F3A] mt-2">Simulated Demo Payments</p>
          <p className="text-xs text-slate-500">No real cards are charged.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 text-left font-medium">Invoice ID</th>
                <th className="px-4 py-3 text-left font-medium">Booking</th>
                <th className="px-4 py-3 text-left font-medium">Guest</th>
                <th className="px-4 py-3 text-right font-medium">Room</th>
                <th className="px-4 py-3 text-right font-medium">Extras</th>
                <th className="px-4 py-3 text-right font-medium">Tax (12%)</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0B1F3A]">{inv.invoiceCode}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-600">{inv.bookingCode} · #{inv.roomNumber}</td>
                  <td className="px-4 py-3.5 text-slate-800">{inv.customerName}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{formatCurrency(inv.roomCharges)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{formatCurrency(inv.foodCharges + inv.serviceCharges)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{formatCurrency(inv.taxAmount)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-bold tabular-nums text-[#0B1F3A]">{formatCurrency(inv.totalAmount)}</td>
                  <td className="px-4 py-3.5"><StatusLabel status={inv.paymentStatus} /></td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                    <button type="button" onClick={() => setSelectedInvoice(inv)} className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer">
                      View Invoice
                    </button>
                    {inv.paymentStatus === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => recordDemoPayment(inv.id, payMethod)}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0D9488] rounded hover:bg-[#0F766E] cursor-pointer"
                      >
                        Mark Paid (Demo)
                      </button>
                    )}
                    {inv.paymentStatus === 'Paid' && (
                      <button
                        type="button"
                        onClick={() => refundInvoice(inv.id)}
                        aria-label={`Refund ${inv.invoiceCode}`}
                        className="text-xs text-slate-500 hover:text-rose-700 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 inline" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Invoice Modal */}
      <ModalDialog open={genOpen} onClose={() => setGenOpen(false)} title="Generate / Update Invoice" maxWidthClass="max-w-md">
        <form onSubmit={handleGenerate} className="space-y-3.5">
          <div>
            <label htmlFor="inv-bkg" className="block text-xs font-medium text-slate-700 mb-1">Booking</label>
            <select id="inv-bkg" value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {state.bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.bookingCode} — {b.customerName} (Room {b.roomNumber})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="inv-food" className="block text-xs font-medium text-slate-700 mb-1">Food ($)</label>
              <input id="inv-food" type="number" min="0" value={foodCharges} onChange={(e) => setFoodCharges(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label htmlFor="inv-srv" className="block text-xs font-medium text-slate-700 mb-1">Services ($)</label>
              <input id="inv-srv" type="number" min="0" value={serviceCharges} onChange={(e) => setServiceCharges(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label htmlFor="inv-disc" className="block text-xs font-medium text-slate-700 mb-1">Discount ($)</label>
              <input id="inv-disc" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setGenOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">Save Invoice</button>
          </div>
        </form>
      </ModalDialog>

      {/* Printable Invoice View Modal */}
      <ModalDialog
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice ? `Invoice ${selectedInvoice.invoiceCode}` : 'Invoice'}
        subtitle="StayEase Hotel — Your Comfort, Our Priority"
        maxWidthClass="max-w-xl"
      >
        {selectedInvoice && (
          <div className="space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="font-display text-lg font-bold text-[#0B1F3A]">StayEase</p>
                <p className="text-xs text-slate-500">Demo Payment Invoice · Issued {selectedInvoice.createdAt}</p>
              </div>
              <StatusLabel status={selectedInvoice.paymentStatus} />
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-500">Billed To</p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">{selectedInvoice.customerName}</p>
                <p className="text-slate-600">{selectedInvoice.customerEmail}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500">Booking Reference</p>
                <p className="font-mono font-semibold text-[#0B1F3A] mt-0.5">{selectedInvoice.bookingCode}</p>
                <p className="text-slate-600">Room {selectedInvoice.roomNumber} · {selectedInvoice.nights} nights</p>
              </div>
            </div>
            <table className="w-full text-xs border-y border-slate-200">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="py-2 px-2 text-left font-medium">Description</th>
                  <th className="py-2 px-2 text-right font-medium">Qty</th>
                  <th className="py-2 px-2 text-right font-medium">Unit</th>
                  <th className="py-2 px-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedInvoice.lineItems.map((item, i) => (
                  <tr key={i}>
                    <td className="py-2.5 px-2 text-slate-800">{item.label}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">{item.qty}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2.5 px-2 text-right font-mono font-medium tabular-nums">{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-1.5 text-xs max-w-xs ml-auto">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="font-mono tabular-nums">{formatCurrency(selectedInvoice.subtotal)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Discount</span><span className="font-mono tabular-nums">-{formatCurrency(selectedInvoice.discount)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Tax (12%)</span><span className="font-mono tabular-nums">{formatCurrency(selectedInvoice.taxAmount)}</span></div>
              <div className="flex justify-between text-sm font-bold text-[#0B1F3A] border-t border-slate-200 pt-2"><span>Total Due</span><span className="font-mono tabular-nums">{formatCurrency(selectedInvoice.totalAmount)}</span></div>
            </div>

            {selectedInvoice.paymentStatus === 'Pending' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-[#F4F6F9] border border-slate-200 p-3.5 no-print">
                <select
                  aria-label="Demo payment method"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])}
                  className="text-xs border border-slate-300 rounded-md px-2.5 py-2 bg-white"
                >
                  <option value="Demo Card">Demo Card</option>
                  <option value="Demo UPI">Demo UPI</option>
                  <option value="Demo Cash">Demo Cash</option>
                  <option value="Demo Bank Transfer">Demo Bank Transfer</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await recordDemoPayment(selectedInvoice.id, payMethod);
                    setSelectedInvoice({ ...selectedInvoice, paymentStatus: 'Paid' });
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Process Demo Payment
                </button>
              </div>
            )}

            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => window.print()} className="px-4 py-2 text-xs font-medium text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-3.5 h-3.5" />
                Print Invoice
              </button>
              <button type="button" onClick={() => setSelectedInvoice(null)} className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">
                Done
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
