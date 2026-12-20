export function FormField({ label, error, required, children, hint }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-[#9CA3AF]">
          {label}
          {required && <span className="text-[#A3FF12] ml-1">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-[#9CA3AF]/80">{hint}</p>}
      {error && <p className="text-[11px] text-rose-400">{error}</p>}
    </div>
  );
}

export const INPUT_CLASS =
  'w-full px-3.5 py-2 rounded-lg bg-[#080B0A] border border-white/10 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#A3FF12] transition-colors';
