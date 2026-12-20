import { STATUS_TONES } from '../../constants/index.js';

const TONE_CLASSES = {
  electric: 'bg-[#A3FF12]/15 text-[#A3FF12] border-[#A3FF12]/35',
  green: 'bg-[#72D92A]/15 text-[#72D92A] border-[#72D92A]/35',
  blue: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  purple: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  red: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  neutral: 'bg-white/5 text-[#9CA3AF] border-white/15',
};

export function StatusBadge({ value, tone }) {
  const resolvedTone = tone || STATUS_TONES[value] || 'neutral';
  const classes = TONE_CLASSES[resolvedTone] || TONE_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${classes}`}
    >
      {value}
    </span>
  );
}
