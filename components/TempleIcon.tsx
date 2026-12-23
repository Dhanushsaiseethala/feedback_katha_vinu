/**
 * Simple ORIGINAL placeholder icon for each temple. These are not official logos.
 * When an admin uploads a logo (with permission), that logo is shown instead.
 */

const R = "#A3161A";
const Y = "#F2B705";
const D = "#7A0F12";

function Motif({ slug }: { slug: string }) {
  switch (slug) {
    case "tirupati": // seven hills with a namam mark
      return (
        <g>
          <path d="M8 46l8-10 6 6 6-9 6 8 6-10 6 9 6-7 8 13z" fill={Y} stroke={D} strokeWidth="1.5" />
          <path d="M26 12v14M38 12v14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M26 26c0 6 12 6 12 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 12v12" stroke={Y} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "srisailam": // linga with a crescent, on a hill
      return (
        <g>
          <path d="M8 48l14-12 10 6 10-8 14 14z" fill={Y} opacity=".6" />
          <path d="M24 38h16v4H24z" fill="#fff" />
          <path d="M27 38V26a5 5 0 0110 0v12z" fill="#fff" />
          <path d="M40 12a7 7 0 10-2 12 6 6 0 012-12z" fill={Y} />
        </g>
      );
    case "kanaka-durga": // trishula on a hill by a river
      return (
        <g>
          <path d="M10 44l14-14 8 6 8-6 14 14z" fill={Y} />
          <path d="M8 50c6-3 10 3 16 0s10 3 16 0 10 3 16 0" stroke="#fff" strokeWidth="2.5" fill="none" />
          <path d="M32 10v26M24 14c0 7 3 10 8 10s8-3 8-10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "srikalahasti": // linga with air swirls
      return (
        <g>
          <path d="M22 44h20v4H22z" fill="#fff" />
          <path d="M26 44V30a6 6 0 0112 0v14z" fill="#fff" />
          <path d="M10 22c6-4 10 4 16 0M38 18c6-4 10 4 16 0M42 30c4-3 8 3 12 0" stroke={Y} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case "simhachalam": // hill with sun-like sandal disc
      return (
        <g>
          <path d="M8 48l16-18 8 8 10-10 14 20z" fill={Y} />
          <circle cx="32" cy="20" r="8" fill="#fff" />
          <g stroke="#fff" strokeWidth="2" strokeLinecap="round">
            <path d="M32 6v4M32 30v4M18 20h4M42 20h4M22 10l3 3M42 10l-3 3" />
          </g>
        </g>
      );
    case "annavaram": // chariot wheel
      return (
        <g>
          <circle cx="32" cy="30" r="16" fill="none" stroke={Y} strokeWidth="4" />
          <circle cx="32" cy="30" r="4" fill="#fff" />
          <g stroke="#fff" strokeWidth="2.5">
            <path d="M32 14v32M16 30h32M21 19l22 22M43 19L21 41" />
          </g>
        </g>
      );
    case "kanipakam": // well with water
      return (
        <g>
          <ellipse cx="32" cy="22" rx="16" ry="5" fill="none" stroke="#fff" strokeWidth="3" />
          <path d="M16 22v18c0 3 7 6 16 6s16-3 16-6V22" fill="none" stroke="#fff" strokeWidth="3" />
          <path d="M20 34c4-2 8 2 12 0s8 2 12 0" stroke={Y} strokeWidth="2.5" fill="none" />
          <circle cx="32" cy="12" r="4" fill={Y} />
        </g>
      );
    case "dwaraka-tirumala": // anthill with namam
      return (
        <g>
          <path d="M12 48c4-16 10-26 20-26s16 10 20 26z" fill={Y} />
          <path d="M27 12v12M37 12v12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M27 24c0 5 10 5 10 0" fill="none" stroke="#fff" strokeWidth="3" />
        </g>
      );
    case "vadapalli": // river waves and coconut palm
      return (
        <g>
          <path d="M36 44V20" stroke={Y} strokeWidth="3" />
          <path d="M36 20c-6-6-14-4-16 0M36 20c6-6 14-4 16 0M36 20c-2-6 2-10 6-10" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M8 46c6-3 10 3 16 0s10 3 16 0 10 3 16 0M8 52c6-3 10 3 16 0s10 3 16 0 10 3 16 0" stroke="#fff" strokeWidth="2" fill="none" />
        </g>
      );
    case "mahanandi": // pool with nine dots (Nava Nandulu)
      return (
        <g>
          <rect x="14" y="30" width="36" height="16" rx="3" fill="#fff" />
          <path d="M18 38c4-2 8 2 12 0s8 2 12 0" stroke={R} strokeWidth="2" fill="none" />
          <g fill={Y}>
            {Array.from({ length: 9 }, (_, i) => (
              <circle key={i} cx={12 + i * 5} cy={20 - (i % 2) * 4} r="2" />
            ))}
          </g>
        </g>
      );
    default: // small gopuram
      return (
        <g fill="#fff">
          <path d="M24 46V36h16v10z" />
          <path d="M22 36l2-8h16l2 8z" />
          <path d="M26 28l2-8h8l2 8z" />
          <circle cx="32" cy="16" r="3" fill={Y} />
        </g>
      );
  }
}

export function TempleIcon({
  slug,
  logoUrl,
  name,
  size = 72,
}: {
  slug: string;
  logoUrl?: string | null;
  name: string;
  size?: number;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        width={size}
        height={size}
        className="rounded-full border-2 border-turmeric bg-white object-contain"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={`${name} (placeholder icon)`}
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="31" fill={R} stroke={Y} strokeWidth="2" />
      <Motif slug={slug} />
    </svg>
  );
}
