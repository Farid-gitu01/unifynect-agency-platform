export function StatCard({ label, value, hint, icon: Icon, accent = false }) {
  return (
    <div className="rounded-xl bg-[#151A17] border border-white/[0.08] p-5 flex items-start justify-between gap-4 hover:border-white/20 transition-colors">
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#9CA3AF] truncate">{label}</div>
        <div
          className={`font-display text-2xl font-bold tracking-tight mt-1.5 ${
            accent ? 'text-[#A3FF12]' : 'text-white'
          }`}
        >
          {value}
        </div>
        {hint && <div className="text-[11px] text-[#9CA3AF] mt-1 truncate">{hint}</div>}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
            accent
              ? 'bg-[#A3FF12]/15 border-[#A3FF12]/35 text-[#A3FF12]'
              : 'bg-[#080B0A] border-white/10 text-[#9CA3AF]'
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
