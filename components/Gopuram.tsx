/** Original decorative gopuram (temple tower) drawing for the header. Purely decorative. */
export function Gopuram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden="true" focusable="false">
      {/* kalasham (finials) */}
      <g fill="#F2B705" stroke="#7A0F12" strokeWidth="1.5">
        <path d="M44 14c0-5 4-8 4-8s4 3 4 8v4h-8z" />
        <path d="M56 12c0-6 4-9 4-9s4 3 4 9v6h-8z" />
        <path d="M68 14c0-5 4-8 4-8s4 3 4 8v4h-8z" />
      </g>
      {/* barrel vault roof */}
      <path d="M34 30c0-8 12-12 26-12s26 4 26 12v4H34z" fill="#A3161A" stroke="#7A0F12" strokeWidth="1.5" />
      {/* tiers, getting wider toward the base */}
      <g stroke="#7A0F12" strokeWidth="1.5">
        <rect x="36" y="34" width="48" height="14" fill="#FFF6D6" />
        <rect x="32" y="48" width="56" height="16" fill="#F2B705" />
        <rect x="28" y="64" width="64" height="16" fill="#FFF6D6" />
        <rect x="24" y="80" width="72" height="16" fill="#F2B705" />
        <rect x="18" y="96" width="84" height="40" fill="#FFF6D6" />
      </g>
      {/* niches on each tier */}
      <g fill="#A3161A">
        <rect x="45" y="38" width="6" height="7" rx="3" />
        <rect x="57" y="38" width="6" height="7" rx="3" />
        <rect x="69" y="38" width="6" height="7" rx="3" />
        <rect x="40" y="52" width="6" height="9" rx="3" />
        <rect x="57" y="52" width="6" height="9" rx="3" />
        <rect x="74" y="52" width="6" height="9" rx="3" />
        <rect x="36" y="68" width="6" height="9" rx="3" />
        <rect x="50" y="68" width="6" height="9" rx="3" />
        <rect x="64" y="68" width="6" height="9" rx="3" />
        <rect x="78" y="68" width="6" height="9" rx="3" />
        <rect x="32" y="84" width="6" height="9" rx="3" />
        <rect x="47" y="84" width="6" height="9" rx="3" />
        <rect x="67" y="84" width="6" height="9" rx="3" />
        <rect x="82" y="84" width="6" height="9" rx="3" />
      </g>
      {/* entrance */}
      <path d="M48 136v-22c0-7 5-12 12-12s12 5 12 12v22z" fill="#7A0F12" />
      {/* kumkum stripes on the base */}
      <g stroke="#A3161A" strokeWidth="3">
        <line x1="24" y1="104" x2="24" y2="130" />
        <line x1="34" y1="104" x2="34" y2="130" />
        <line x1="86" y1="104" x2="86" y2="130" />
        <line x1="96" y1="104" x2="96" y2="130" />
      </g>
    </svg>
  );
}
