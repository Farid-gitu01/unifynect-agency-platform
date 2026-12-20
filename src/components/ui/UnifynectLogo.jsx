export function UnifynectLogo({ showWordmark = true, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${
          compact ? 'w-8 h-8' : 'w-9 h-9'
        } rounded-lg bg-[#151A17] border border-white/10 flex items-center justify-center shrink-0`}
      >
        <svg
          width={compact ? 18 : 20}
          height={compact ? 18 : 20}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M5 4.5V13.5C5 16.8137 7.68629 19.5 11 19.5H13C16.3137 19.5 19 16.8137 19 13.5V4.5"
            stroke="#A3FF12"
            strokeWidth="2.2"
            strokeLinecap="square"
          />
          <path
            d="M9.5 4.5V12.5C9.5 13.8807 10.6193 15 12 15C13.3807 15 14.5 13.8807 14.5 12.5V4.5"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeOpacity="0.75"
          />
          <rect x="3.5" y="3" width="3" height="3" fill="#A3FF12" />
          <rect x="17.5" y="3" width="3" height="3" fill="#A3FF12" />
          <circle cx="12" cy="19.5" r="2.2" fill="#A3FF12" />
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-none">
          <span className="font-display text-base font-bold tracking-[0.07em] uppercase text-white">
            UNIFY<span className="text-[#A3FF12]">NECT</span>
          </span>
          <div className="text-[10px] font-mono tracking-wider text-[#9CA3AF] mt-0.5">
            AGENCY OS
          </div>
        </div>
      )}
    </div>
  );
}
