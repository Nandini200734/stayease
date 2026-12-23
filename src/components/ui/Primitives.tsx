import React, { useState } from 'react';
import { BedDouble, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { isValidImageDataUrl } from '../../utils/hotelLogic';
import type { ToastMessage } from '../../context/StayEaseContext';

export const SafeImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = 'w-full h-48 object-cover', fallbackLabel }) => {
  const [errored, setErrored] = useState(false);
  if (!src || errored || !isValidImageDataUrl(src)) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#132E52] to-[#0F766E] text-white/90 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BedDouble className="w-8 h-8 opacity-75 mb-2" />
        <span className="text-xs font-medium tracking-wide opacity-85 px-3 text-center">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/45 backdrop-blur-[2px] p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-6 shadow-xl">
        <h3 id="confirm-title" className="text-lg font-semibold text-[#0B1F3A]">
          {title}
        </h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0B1F3A] hover:bg-[#132E52]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, maxWidthClass = 'max-w-2xl', onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/50 backdrop-blur-[2px] p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <div className={`w-full ${maxWidthClass} my-auto rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h3 className="text-lg font-semibold text-[#0B1F3A]">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[78vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const StatusLabel: React.FC<{ status: string }> = ({ status }) => {
  let color = 'text-slate-600';
  if (['Available', 'Confirmed', 'Completed', 'Paid', 'Ready', 'Approved', 'Recovered', 'Inspected', 'Active'].includes(status)) {
    color = 'text-emerald-700';
  } else if (['Pending', 'Reserved', 'Submitted', 'Accepted', 'Assigned', 'Possible Match', 'Possible Match Found', 'Verification Pending', 'Cleaning', 'Cleaned'].includes(status)) {
    color = 'text-amber-700';
  } else if (['Occupied', 'Checked In', 'In Progress'].includes(status)) {
    color = 'text-[#0F766E]';
  } else if (['Cancelled', 'Maintenance', 'Rejected', 'Failed', 'Urgent', 'High'].includes(status)) {
    color = 'text-rose-700';
  }
  return <span className={`text-xs font-semibold tracking-tight whitespace-nowrap ${color}`}>{status}</span>;
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <h3 className="text-base font-semibold text-[#0B1F3A]">{title}</h3>
    <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] transition-colors cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastContainer: React.FC<{ toasts: ToastMessage[]; onDismiss: (id: string) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-16 right-4 z-[60] flex flex-col gap-2 max-w-xs w-[calc(100vw-2rem)] pointer-events-none no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg bg-white transition-all ${
            t.type === 'success'
              ? 'border-emerald-200 text-emerald-950'
              : t.type === 'error'
              ? 'border-rose-200 text-rose-950'
              : 'border-slate-200 text-[#0B1F3A]'
          }`}
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(t.id)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A]">{title}</h1>
      {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
    </div>
    {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
  </div>
);

export const MetricCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'navy' | 'teal' | 'gold' | 'rose';
}> = ({ label, value, hint, tone = 'navy' }) => {
  const accent =
    tone === 'teal'
      ? 'text-[#0F766E]'
      : tone === 'gold'
      ? 'text-[#936D21]'
      : tone === 'rose'
      ? 'text-rose-700'
      : 'text-[#0B1F3A]';
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 px-5 py-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`text-2xl font-bold mt-1.5 tabular-nums tracking-tight ${accent}`}>{value}</p>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
          <div className="max-w-md w-full bg-white rounded-xl border border-rose-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Something went wrong</h2>
            <p className="text-sm text-slate-600 mt-2">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132E52] cursor-pointer"
            >
              Reload StayEase
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
