import React, { useState } from 'react';
import { Sparkles, Plus, Trash2, Upload, ShieldAlert } from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { LostFoundCategory } from '../types/stayease';
import { ConfirmModal, ModalDialog, SafeImage, SectionHeader, StatusLabel } from './ui/Primitives';

const LF_CATEGORIES: LostFoundCategory[] = [
  'Electronics',
  'Watches',
  'Jewellery',
  'Bags',
  'Clothing',
  'Documents',
  'Wallets',
  'Accessories',
  'Other',
];

export const LostFoundView: React.FC = () => {
  const {
    currentUser,
    state,
    registerFoundItem,
    deleteFoundItem,
    submitLostReport,
    upsertLostFoundMatches,
    updateMatchStatus,
    updateLostReportVerification,
    notify,
  } = useStayEase();

  const isAdmin = currentUser?.role === 'admin';
  const isStaff = currentUser?.role !== 'customer';

  const [foundModal, setFoundModal] = useState(false);
  const [lostModal, setLostModal] = useState(false);
  const [matchingReportId, setMatchingReportId] = useState<string | null>(null);
  const [aiError, setAiError] = useState('');
  const [deleteFoundId, setDeleteFoundId] = useState<string | null>(null);
  const [verifyDrafts, setVerifyDrafts] = useState<Record<string, string>>({});

  // Found Item Form
  const [fName, setFName] = useState('');
  const [fCat, setFCat] = useState<LostFoundCategory>('Wallets');
  const [fColor, setFColor] = useState('');
  const [fBrand, setFBrand] = useState('');
  const [fLoc, setFLoc] = useState('');
  const [fDate, setFDate] = useState(new Date().toISOString().slice(0, 10));
  const [fDesc, setFDesc] = useState('');
  const [fImg, setFImg] = useState('');

  // Lost Report Form
  const [lName, setLName] = useState('');
  const [lCat, setLCat] = useState<LostFoundCategory>('Wallets');
  const [lColor, setLColor] = useState('');
  const [lBrand, setLBrand] = useState('');
  const [lLoc, setLLoc] = useState('');
  const [lDate, setLDate] = useState(new Date().toISOString().slice(0, 10));
  const [lBooking, setLBooking] = useState('');
  const [lContact, setLContact] = useState(currentUser?.phone || '');
  const [lDesc, setLDesc] = useState('');
  const [lImg, setLImg] = useState('');

  const handleImageUpload = (file: File | undefined, setter: (v: string) => void) => {
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('error', 'Please upload an image under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRunGeminiMatch = async (reportId: string) => {
    const report = state.lostReports.find((r) => r.id === reportId);
    if (!report) return;
    setAiError('');
    setMatchingReportId(reportId);
    try {
      const response = await fetch('/api/lost-found/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lostReport: {
            id: report.id,
            itemName: report.itemName,
            category: report.category,
            color: report.color,
            brand: report.brand,
            description: report.description,
            lastLocation: report.lastLocation,
            lostDate: report.lostDate,
          },
          foundItems: state.foundItems
            .filter((f) => f.status !== 'Recovered')
            .map((f) => ({
              id: f.id,
              itemCode: f.itemCode,
              name: f.name,
              category: f.category,
              color: f.color,
              brand: f.brand,
              location: f.location,
              foundDate: f.foundDate,
              description: f.description,
            })),
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        matches?: Array<{ foundItemId: string; confidence: number; reasoning: string; matchedSignals: string[] }>;
      };
      if (!response.ok) {
        throw new Error(payload.error || 'Gemini matching service returned an error.');
      }
      const list = payload.matches ?? [];
      await upsertLostFoundMatches(
        report.id,
        list.map((m) => ({ ...m, isAiGenerated: true }))
      );
      if (list.length === 0) {
        notify('info', 'Gemini AI found no high-confidence candidate matches in current storage.');
      } else {
        notify('success', `Gemini AI identified ${list.length} possible match${list.length > 1 ? 'es' : ''}. Admin verification required.`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI matching failed.';
      setAiError(message);
      notify('error', message);
    } finally {
      setMatchingReportId(null);
    }
  };

  const visibleReports = isStaff
    ? state.lostReports
    : state.lostReports.filter((r) => r.customerId === currentUser?.id);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Smart Lost & Found"
        subtitle="AI-assisted matching powered by Gemini. Matches are strictly flagged as possible matches until verified and approved by an authorized hotel administrator."
        action={
          <>
            {isStaff && (
              <button
                type="button"
                onClick={() => setFoundModal(true)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Log Found Item
              </button>
            )}
            <button
              type="button"
              onClick={() => setLostModal(true)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Report Lost Item
            </button>
          </>
        }
      />

      {aiError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{aiError}</span>
        </div>
      )}

      {/* Lost Reports & Candidate Matches */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[#0B1F3A]">
          {isStaff ? 'Guest Lost Reports & AI Matching' : 'My Lost Item Reports'}
        </h2>

        {visibleReports.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No lost item reports submitted yet.
          </div>
        ) : (
          visibleReports.map((report) => {
            const reportMatches = state.lostFoundMatches.filter((m) => m.lostReportId === report.id);
            return (
              <article key={report.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F3A]">{report.reportCode}</span>
                      <span className="text-slate-300">·</span>
                      <h3 className="text-base font-semibold text-[#0B1F3A]">{report.itemName}</h3>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-500">{report.category}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{report.description}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Last seen: {report.lastLocation} · Lost date: {report.lostDate}
                      {report.color && ` · Color: ${report.color}`}
                      {report.brand && ` · Brand: ${report.brand}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <StatusLabel status={report.status} />
                    {isStaff && (
                      <button
                        type="button"
                        disabled={matchingReportId === report.id}
                        onClick={() => handleRunGeminiMatch(report.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#ECDBA8]" />
                        {matchingReportId === report.id ? 'Matching...' : 'Run Gemini AI Match'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Possible Matches */}
                {reportMatches.length > 0 && (
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-[#936D21]">
                      Possible Matches — Not Confirmed Ownership (Admin Verification Required)
                    </p>
                    {reportMatches.map((m) => {
                      const found = state.foundItems.find((f) => f.id === m.foundItemId);
                      return (
                        <div key={m.id} className="rounded-lg bg-[#F4F6F9] border border-slate-200 p-4 space-y-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#0B1F3A]">
                                {isStaff || m.status === 'Approved' || m.status === 'Recovered'
                                  ? `Found Item: ${found ? `${found.name} (${found.itemCode})` : 'Secured item in storage'}`
                                  : `Possible match secured (${report.category})`}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {isStaff || m.status === 'Approved' || m.status === 'Recovered'
                                  ? found
                                    ? `Location: ${found.location} · Found ${found.foundDate}`
                                    : 'Details masked for privacy'
                                  : `Exact storage location & identifying traits masked until admin approves ownership.`}
                              </p>
                            </div>
                            <div className="sm:text-right">
                              <span className="text-lg font-bold font-mono tabular-nums text-[#0F766E]">
                                {m.confidence}%
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                {m.isAiGenerated ? 'Gemini AI estimate' : 'Demo sample match'}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{m.reasoning}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                            {m.matchedSignals.map((sig) => (
                              <span key={sig}>· {sig}</span>
                            ))}
                          </div>

                          {/* Customer verification detail submission */}
                          {!isStaff && ['Possible Match Found', 'Verification Pending'].includes(m.status) && (
                            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200/80">
                              <input
                                type="text"
                                value={verifyDrafts[report.id] ?? report.verificationAnswer ?? ''}
                                onChange={(e) => setVerifyDrafts((p) => ({ ...p, [report.id]: e.target.value }))}
                                placeholder="Provide private identifying details (e.g., initials, lock screen, contents)..."
                                className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                              />
                              <button
                                type="button"
                                onClick={() => updateLostReportVerification(report.id, verifyDrafts[report.id] || '')}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
                              >
                                Submit Verification
                              </button>
                            </div>
                          )}

                          {/* Admin verification controls */}
                          {isAdmin && (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
                              <p className="text-xs text-slate-600">
                                Guest verification note: <strong>{report.verificationAnswer || 'Not submitted yet'}</strong>
                              </p>
                              <div className="flex items-center gap-2 shrink-0">
                                {m.status !== 'Approved' && m.status !== 'Recovered' && (
                                  <button type="button" onClick={() => updateMatchStatus(m.id, 'Approved')} className="px-3 py-1 text-xs font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer">
                                    Approve Claim
                                  </button>
                                )}
                                {m.status === 'Approved' && (
                                  <button type="button" onClick={() => updateMatchStatus(m.id, 'Recovered')} className="px-3 py-1 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">
                                    Mark Recovered
                                  </button>
                                )}
                                {m.status !== 'Rejected' && m.status !== 'Recovered' && (
                                  <button type="button" onClick={() => updateMatchStatus(m.id, 'Rejected')} className="px-3 py-1 text-xs font-medium text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50 cursor-pointer">
                                    Reject
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>

      {/* Found Item Inventory (Staff/Admin Only — privacy protected) */}
      {isStaff && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[#0B1F3A]">Secured Found Items Inventory (Staff &amp; Admin Only)</h2>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">ID</th>
                    <th className="px-4 py-3 text-left font-medium">Item</th>
                    <th className="px-4 py-3 text-left font-medium">Category</th>
                    <th className="px-4 py-3 text-left font-medium">Found Location</th>
                    <th className="px-4 py-3 text-left font-medium">Found Date</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                    {isAdmin && <th className="px-5 py-3 text-right font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.foundItems.map((fi) => (
                    <tr key={fi.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0B1F3A]">{fi.itemCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{fi.name}</p>
                        <p className="text-xs text-slate-500">{fi.color} {fi.brand && `· ${fi.brand}`}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{fi.category}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{fi.location}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{fi.foundDate}</td>
                      <td className="px-4 py-3"><StatusLabel status={fi.status} /></td>
                      {isAdmin && (
                        <td className="px-5 py-3 text-right">
                          <button type="button" aria-label={`Delete ${fi.itemCode}`} onClick={() => setDeleteFoundId(fi.id)} className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Found Item Modal */}
      <ModalDialog open={foundModal} onClose={() => setFoundModal(false)} title="Log Found Belonging" maxWidthClass="max-w-lg">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await registerFoundItem({
              name: fName.trim(),
              category: fCat,
              color: fColor.trim(),
              brand: fBrand.trim(),
              location: fLoc.trim(),
              foundDate: fDate,
              description: fDesc.trim(),
              imageUrl: fImg || undefined,
            });
            setFoundModal(false);
            setFName(''); setFColor(''); setFBrand(''); setFLoc(''); setFDesc(''); setFImg('');
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="fi-name" className="block text-xs font-medium text-slate-700 mb-1">Item Name</label>
              <input id="fi-name" required value={fName} onChange={(e) => setFName(e.target.value)} placeholder="Black leather wallet" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label htmlFor="fi-cat" className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select id="fi-cat" value={fCat} onChange={(e) => setFCat(e.target.value as LostFoundCategory)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {LF_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label htmlFor="fi-col" className="block text-xs font-medium text-slate-700 mb-1">Color</label><input id="fi-col" value={fColor} onChange={(e) => setFColor(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
            <div><label htmlFor="fi-brand" className="block text-xs font-medium text-slate-700 mb-1">Brand</label><input id="fi-brand" value={fBrand} onChange={(e) => setFBrand(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
            <div><label htmlFor="fi-date" className="block text-xs font-medium text-slate-700 mb-1">Found Date</label><input id="fi-date" type="date" required value={fDate} onChange={(e) => setFDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          </div>
          <div><label htmlFor="fi-loc" className="block text-xs font-medium text-slate-700 mb-1">Found Location</label><input id="fi-loc" required value={fLoc} onChange={(e) => setFLoc(e.target.value)} placeholder="Room 204 nightstand" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          <div><label htmlFor="fi-desc" className="block text-xs font-medium text-slate-700 mb-1">Description (avoid sensitive ID numbers)</label><textarea id="fi-desc" required rows={2} value={fDesc} onChange={(e) => setFDesc(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          <div className="flex items-center gap-3">
            {fImg && <SafeImage src={fImg} alt="Found item preview" className="w-16 h-16 rounded-lg object-cover border border-slate-200" />}
            <label className="px-3 py-2 text-xs font-medium bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Attach Photo
              <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e.target.files?.[0], setFImg)} className="sr-only" />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFoundModal(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">Save Found Item</button>
          </div>
        </form>
      </ModalDialog>

      {/* Lost Report Modal */}
      <ModalDialog open={lostModal} onClose={() => setLostModal(false)} title="Submit Lost Item Report" maxWidthClass="max-w-lg">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await submitLostReport({
              itemName: lName.trim(),
              category: lCat,
              color: lColor.trim(),
              brand: lBrand.trim(),
              lastLocation: lLoc.trim(),
              lostDate: lDate,
              bookingId: lBooking.trim(),
              contactInfo: lContact.trim(),
              description: lDesc.trim(),
              imageUrl: lImg || undefined,
            });
            setLostModal(false);
            setLName(''); setLColor(''); setLBrand(''); setLLoc(''); setLDesc(''); setLImg('');
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="lr-name" className="block text-xs font-medium text-slate-700 mb-1">Item Name</label><input id="lr-name" required value={lName} onChange={(e) => setLName(e.target.value)} placeholder="Silver wristwatch" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
            <div>
              <label htmlFor="lr-cat" className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select id="lr-cat" value={lCat} onChange={(e) => setLCat(e.target.value as LostFoundCategory)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {LF_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label htmlFor="lr-col" className="block text-xs font-medium text-slate-700 mb-1">Color</label><input id="lr-col" value={lColor} onChange={(e) => setLColor(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
            <div><label htmlFor="lr-brand" className="block text-xs font-medium text-slate-700 mb-1">Brand</label><input id="lr-brand" value={lBrand} onChange={(e) => setLBrand(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
            <div><label htmlFor="lr-date" className="block text-xs font-medium text-slate-700 mb-1">Lost Date</label><input id="lr-date" type="date" required value={lDate} onChange={(e) => setLDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="lr-loc" className="block text-xs font-medium text-slate-700 mb-1">Last Known Location</label><input id="lr-loc" required value={lLoc} onChange={(e) => setLLoc(e.target.value)} placeholder="Pool terrace" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
            <div><label htmlFor="lr-bkg" className="block text-xs font-medium text-slate-700 mb-1">Booking ID</label><input id="lr-bkg" value={lBooking} onChange={(e) => setLBooking(e.target.value)} placeholder="SE1041" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          </div>
          <div><label htmlFor="lr-contact" className="block text-xs font-medium text-slate-700 mb-1">Contact Info</label><input id="lr-contact" required value={lContact} onChange={(e) => setLContact(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          <div><label htmlFor="lr-desc" className="block text-xs font-medium text-slate-700 mb-1">Description</label><textarea id="lr-desc" required rows={2} value={lDesc} onChange={(e) => setLDesc(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setLostModal(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer">Submit Report</button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteFoundId)}
        title="Delete found item record?"
        description="This removes the item from secured hotel storage inventory."
        confirmLabel="Delete"
        onCancel={() => setDeleteFoundId(null)}
        onConfirm={async () => {
          if (deleteFoundId) await deleteFoundItem(deleteFoundId);
          setDeleteFoundId(null);
        }}
      />
    </div>
  );
};
