import { Inbox } from 'lucide-react';

export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction }) {
  return (
    <div className="rounded-2xl bg-[#151A17] border border-white/[0.08] p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-xl bg-[#080B0A] border border-white/10 flex items-center justify-center text-[#A3FF12] mb-4">
        <Icon className="w-5 h-5" />
      </div>
      <h4 className="font-display text-base font-bold text-white mb-1">{title}</h4>
      <p className="text-sm text-[#9CA3AF] max-w-md mb-5">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
