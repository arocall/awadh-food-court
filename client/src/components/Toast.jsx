import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  return (
    <div className="fixed bottom-4 right-4 z-[60] max-w-sm animate-[fadeIn_0.2s_ease-out]">
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-royal-lg backdrop-blur ${
          isError
            ? 'border-red-500/40 bg-[#2a1219] text-red-200'
            : 'border-emerald-500/40 bg-[#102522] text-emerald-200'
        }`}
      >
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span className="flex-1 leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="opacity-70 transition hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
