// Friendly drone-bot character. Pure SVG; mood drives the face + motion via CSS.
// moods: idle | fly | talk | scan
export default function GuideBot({ mood = 'idle', size = 92, look = 0 }) {
  return (
    <svg className={`bot bot-${mood}`} width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bot-shell" x1="20" y1="24" x2="100" y2="96" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E9E8F5" />
        </linearGradient>
        <linearGradient id="bot-eye" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#A5B4FC" />
          <stop offset="1" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id="bot-glow" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#A855F7" />
        </linearGradient>
        <radialGradient id="bot-thrust" cx="0.5" cy="0" r="1">
          <stop stopColor="#C4B5FD" />
          <stop offset="0.45" stopColor="#818CF8" stopOpacity="0.7" />
          <stop offset="1" stopColor="#818CF8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ground shadow */}
      <ellipse className="bot-shadow" cx="60" cy="114" rx="22" ry="3.5" fill="#1E1B4B" opacity="0.12" />

      <g className="bot-body">
        {/* thrusters */}
        <g className="bot-thrust">
          <path d="M38 90 Q42 108 46 90Z" fill="url(#bot-thrust)" />
          <path d="M74 90 Q78 108 82 90Z" fill="url(#bot-thrust)" />
        </g>
        <rect x="35" y="84" width="14" height="8" rx="4" fill="#1C2030" />
        <rect x="71" y="84" width="14" height="8" rx="4" fill="#1C2030" />

        {/* rotor arms */}
        <path d="M24 44 L12 34 M96 44 L108 34" stroke="#1C2030" strokeWidth="4" strokeLinecap="round" />
        <g className="bot-rotor">
          <ellipse cx="12" cy="31" rx="11" ry="2.4" fill="#1C2030" opacity="0.75" />
          <ellipse cx="108" cy="31" rx="11" ry="2.4" fill="#1C2030" opacity="0.75" />
        </g>
        <circle cx="12" cy="33" r="3" fill="#1C2030" />
        <circle cx="108" cy="33" r="3" fill="#1C2030" />

        {/* antenna */}
        <rect x="58" y="12" width="4" height="16" rx="2" fill="#1C2030" />
        <circle className="bot-antenna" cx="60" cy="11" r="5.5" fill="url(#bot-glow)" />

        {/* head shell */}
        <rect x="20" y="26" width="80" height="62" rx="26" fill="url(#bot-shell)" stroke="#D9D7EA" strokeWidth="1.5" />
        <path d="M34 34 Q46 29 60 29" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.9" />

        {/* screen */}
        <rect x="30" y="38" width="60" height="38" rx="16" fill="#0E1116" />
        <rect x="30" y="38" width="60" height="38" rx="16" fill="url(#bot-glow)" opacity="0.08" />

        {/* face — translated by `look` so eyes glance toward the content */}
        <g className="bot-face" style={{ transform: `translateX(${look}px)` }}>
          <g className="eyes-open">
            <rect className="eye" x="43" y="49" width="9" height="13" rx="4.5" fill="url(#bot-eye)" />
            <rect className="eye" x="68" y="49" width="9" height="13" rx="4.5" fill="url(#bot-eye)" />
          </g>
          <g className="eyes-happy" stroke="url(#bot-eye)" strokeWidth="3.6" strokeLinecap="round" fill="none">
            <path d="M42 58 Q47.5 50 53 58" />
            <path d="M67 58 Q72.5 50 78 58" />
          </g>
          <g className="eyes-scan" fill="url(#bot-eye)">
            <rect x="41" y="53" width="13" height="4.5" rx="2.25" />
            <rect x="66" y="53" width="13" height="4.5" rx="2.25" />
          </g>
          <rect className="mouth" x="55" y="65" width="10" height="3" rx="1.5" fill="#818CF8" />
        </g>
        <rect className="scanline" x="32" y="40" width="56" height="2" rx="1" fill="#A5B4FC" opacity="0" />
      </g>
    </svg>
  );
}
