import React from 'react';

// Sacred Lotus Crest matching the serene Indian luxury reference
export function LotusCrest({ className = 'w-10 h-6 text-[#C9A45C]' }) {
  return (
    <svg
      viewBox="0 0 80 42"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Center petal */}
      <path d="M40 36 C34 26, 33 14, 40 5 C47 14, 46 26, 40 36 Z" />
      <path d="M40 36 L40 12" strokeWidth="0.9" opacity="0.55" />
      {/* Inner left & right petals */}
      <path d="M38 36 C28 31, 22 20, 26 10 C32 15, 36 25, 38 36 Z" />
      <path d="M42 36 C52 31, 58 20, 54 10 C48 15, 44 25, 42 36 Z" />
      {/* Outer left & right petals */}
      <path d="M36 36 C22 35, 13 27, 13 18 C22 19, 30 26, 36 36 Z" />
      <path d="M44 36 C58 35, 67 27, 67 18 C58 19, 50 26, 44 36 Z" />
      {/* Base cradle */}
      <path d="M24 38 C32 39.5, 48 39.5, 56 38" strokeWidth="1.2" opacity="0.7" />
      <circle cx="40" cy="2.5" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Delicate botanical corner line-art for the ivory category band
export function BotanicalCorner({ className = '', flip = false }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      stroke="#C9A45C"
      strokeWidth="0.9"
      strokeOpacity="0.48"
      className={`${className} ${flip ? '-scale-x-100' : ''}`}
      aria-hidden="true"
    >
      <path d="M-6 112 C28 96, 52 72, 68 38 C76 20, 92 14, 108 16" />
      <path d="M48 76 C66 64, 88 64, 106 72 C88 84, 68 86, 48 76 Z" />
      <path d="M32 94 C16 80, 12 58, 22 40 C36 52, 42 74, 32 94 Z" />
      <path d="M74 44 C78 24, 96 10, 118 8 C114 28, 98 42, 74 44 Z" />
      <path d="M62 62 C78 46, 108 42, 130 50 C112 66, 86 68, 62 62 Z" />
      <path d="M12 104 C28 100, 48 98, 64 108" opacity="0.6" />
      <circle cx="118" cy="18" r="2" fill="#C9A45C" fillOpacity="0.4" stroke="none" />
      <circle cx="136" cy="52" r="1.5" fill="#C9A45C" fillOpacity="0.35" stroke="none" />
    </svg>
  );
}

// Ornamental jharokha cusped arch SVG outline (matching the hero reference frame)
export function JharokhaArchOutline({ className = '' }) {
  return (
    <svg
      viewBox="0 0 360 440"
      fill="none"
      className={className}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="archGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DFC285" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#C9A45C" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#7C5E28" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      {/* Outer cusped Mughal/Deccan jharokha silhouette */}
      <path
        d="M18 440 L18 190 Q18 135 66 118 Q74 84 114 76 Q130 42 164 34 Q174 18 180 12 Q186 18 196 34 Q230 42 246 76 Q286 84 294 118 Q342 135 342 190 L342 440"
        stroke="url(#archGold)"
        strokeWidth="2"
      />
      {/* Delicate inner parallel arch line */}
      <path
        d="M28 440 L28 192 Q28 144 73 128 Q81 94 120 86 Q136 53 167 45 Q176 31 180 25 Q184 31 193 45 Q224 53 240 86 Q279 94 287 128 Q332 144 332 192 L332 440"
        stroke="url(#archGold)"
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      {/* Finial lotus diamond at apex */}
      <path d="M180 2 L185 11 L180 17 L175 11 Z" fill="#DFC285" fillOpacity="0.85" />
    </svg>
  );
}
