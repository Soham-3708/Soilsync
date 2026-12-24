import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, loading, onCancel]);

  if (!open) return null;

  return createPortal(
    <div
      className="soft-fade fixed inset-0 z-[90] flex items-center justify-center bg-ink/45 px-5 py-8 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-[430px] rounded-[26px] border border-white/80 bg-cream/90 p-6 shadow-[0_36px_80px_-28px_rgba(35,35,33,0.55)] backdrop-blur-2xl sm:p-7"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/80 bg-[#f8eae6]/85 text-danger shadow-[0_12px_24px_-18px_rgba(163,74,58,0.5)]">
          <AlertTriangle size={18} aria-hidden="true" />
        </div>
        <h2
          id="confirm-dialog-title"
          className="mt-5 text-[24px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink"
        >
          {title}
        </h2>
        <p id="confirm-dialog-description" className="mt-3 text-sm leading-relaxed text-muted">
          {description}
        </p>
        <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={loading} autoFocus>
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`btn ${
              destructive
                ? 'bg-danger text-white hover:bg-[#8c3e30]'
                : 'btn-primary'
            }`}
          >
            {loading && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
