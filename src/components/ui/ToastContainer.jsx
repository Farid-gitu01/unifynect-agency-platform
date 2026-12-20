import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext.jsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useAgency();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 border shadow-2xl bg-[#151A17] ${
              isError
                ? 'border-rose-500/40 text-rose-200'
                : isInfo
                  ? 'border-sky-500/40 text-sky-200'
                  : 'border-[#A3FF12]/40 text-white'
            }`}
          >
            <Icon
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                isError ? 'text-rose-400' : isInfo ? 'text-sky-400' : 'text-[#A3FF12]'
              }`}
            />
            <span className="text-xs leading-relaxed flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#9CA3AF] hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
