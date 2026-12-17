/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/**
 * Illuminated Parchment, Emerald & Brass Surah Banner Arch for the Quran Reader.
 */
export const SurahBannerArch: React.FC<{
  arabicName: string;
  englishName: string;
  subtitle?: string;
}> = ({ arabicName, englishName, subtitle }) => (
  <div className="relative overflow-hidden rounded-3xl border border-[#d4c49c] bg-gradient-to-b from-[#fdfaf2] via-[#f6efe0] to-[#ebe0c6] px-4 py-5 sm:py-6 text-center shadow-xs">
    {/* Subtle geometric pattern */}
    <div
      className="pointer-events-none absolute inset-0 opacity-45"
      style={{
        backgroundImage:
          'radial-gradient(circle at 18% 22%, #b57c26 1px, transparent 1.5px), radial-gradient(circle at 82% 24%, #0f5e3f 1px, transparent 1.5px), radial-gradient(circle at 28% 72%, #c8a258 1px, transparent 1.5px), radial-gradient(circle at 74% 68%, #0f5e3f 1px, transparent 1.5px)',
        backgroundSize: '140px 100px',
      }}
    />
    {/* Subtle Mosque silhouette at bottom */}
    <svg
      viewBox="0 0 360 54"
      preserveAspectRatio="none"
      className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-11 opacity-12"
      aria-hidden="true"
    >
      <path
        d="M0 54V36h28c6-12 18-20 30-24 12 4 24 12 30 24h42c8-15 24-25 50-32 26 7 42 17 50 32h42c6-12 18-20 30-24 12 4 24 12 30 24h28v18H0Z"
        fill="#0f5e3f"
      />
    </svg>

    {/* Crisp Ivory & Brass-Bordered Cartouche */}
    <div className="relative z-10 inline-flex flex-col items-center px-6 sm:px-9 py-2.5 rounded-2xl bg-white/95 border border-[#d9cca9] shadow-2xs">
      <p
        dir="rtl"
        lang="ar"
        className="font-arabic text-2xl sm:text-3xl text-[#0b1812] leading-relaxed font-normal"
      >
        {arabicName}
      </p>
      <p className="font-display text-base sm:text-lg font-bold text-[#0f5e3f] tracking-tight mt-0.5">
        Surah {englishName}
      </p>
      {subtitle && (
        <p className="text-[11px] text-[#69786f] font-medium mt-0.5">
          {subtitle}
        </p>
      )}
    </div>
  </div>
);

/**
 * Luminous sky-mist & white marble mosque backdrop for the Home screen.
 */
export const MorningMosqueBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 430 340"
    preserveAspectRatio="xMidYMin slice"
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="morningSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#AFC7DF" />
        <stop offset="42%" stopColor="#DCE6F0" />
        <stop offset="78%" stopColor="#F1ECE1" />
        <stop offset="100%" stopColor="#E6EEF5" />
      </linearGradient>
      <radialGradient id="morningSunGlow" cx="68%" cy="34%" r="48%">
        <stop offset="0%" stopColor="#FFF8E6" stopOpacity="0.95" />
        <stop offset="50%" stopColor="#F5E9CE" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#DCE6F0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="marbleDomeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#E7EFF5" />
        <stop offset="100%" stopColor="#BCCAD7" />
      </linearGradient>
      <linearGradient id="marbleShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#DAE5EE" />
        <stop offset="100%" stopColor="#A9B9C8" />
      </linearGradient>
      <linearGradient id="bottomMistFade" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#E6EEF5" stopOpacity="0" />
        <stop offset="65%" stopColor="#E6EEF5" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#E6EEF5" stopOpacity="1" />
      </linearGradient>
    </defs>

    <rect width="430" height="340" fill="url(#morningSkyGrad)" />
    <rect width="430" height="340" fill="url(#morningSunGlow)" />

    {/* Soft sunlit morning clouds */}
    <g fill="#FFFFFF" opacity="0.58">
      <ellipse cx="145" cy="86" rx="115" ry="26" />
      <ellipse cx="220" cy="70" rx="95" ry="24" />
      <ellipse cx="345" cy="96" rx="90" ry="28" />
      <ellipse cx="70" cy="128" rx="95" ry="24" />
    </g>

    {/* Distant white marble mosque on the right */}
    <g opacity="0.92">
      {/* Left slender minaret */}
      <rect x="234" y="96" width="8" height="106" fill="url(#marbleShadowGrad)" />
      <rect x="232" y="114" width="12" height="3" rx="1" fill="#E9EFF5" />
      <rect x="232" y="138" width="12" height="3" rx="1" fill="#E9EFF5" />
      <path d="M234 96 C234 86 242 86 242 96 Z" fill="#FFFFFF" />
      <rect x="237.4" y="79" width="1.2" height="10" fill="#D4AF37" />

      {/* Center-left dome */}
      <path d="M256 196 V142 C256 122 276 112 284 109 C292 112 312 122 312 142 V196 Z" fill="url(#marbleShadowGrad)" />

      {/* Tall mid-left minaret */}
      <rect x="275" y="76" width="10" height="122" fill="url(#marbleDomeGrad)" />
      <rect x="272.5" y="96" width="15" height="3.5" rx="1" fill="#FFFFFF" />
      <rect x="272.5" y="122" width="15" height="3.5" rx="1" fill="#FFFFFF" />
      <path d="M275 76 C275 64 285 64 285 76 Z" fill="#FFFFFF" />
      <rect x="279.3" y="54" width="1.4" height="12" fill="#D4AF37" />

      {/* Grand Center-Right Marble Dome */}
      <path
        d="M288 198 V130 C288 94 322 76 340 70 C358 76 392 94 392 130 V198 Z"
        fill="url(#marbleDomeGrad)"
      />
      {/* Dome vertical rib sheen */}
      <path
        d="M340 70 C328 84 316 105 316 132 V198 H342 V132 C342 105 340 84 340 70 Z"
        fill="#FFFFFF"
        opacity="0.45"
      />
      <rect x="339" y="50" width="2" height="21" fill="#D4AF37" />
      <path d="M340 42 A5 5 0 1 0 344 49 A3.8 3.8 0 1 1 340 42 Z" fill="#E5C158" />

      {/* Far-right tall minaret */}
      <rect x="401" y="78" width="11" height="122" fill="url(#marbleDomeGrad)" />
      <rect x="398.5" y="98" width="16" height="3.5" rx="1" fill="#FFFFFF" />
      <rect x="398.5" y="124" width="16" height="3.5" rx="1" fill="#FFFFFF" />
      <path d="M401 78 C401 66 412 66 412 78 Z" fill="#FFFFFF" />
      <rect x="405.8" y="57" width="1.4" height="11" fill="#D4AF37" />

      {/* Lower facade & arches */}
      <rect x="236" y="160" width="194" height="45" fill="url(#marbleDomeGrad)" />
      <g fill="#7A95A8" opacity="0.45">
        <path d="M254 196 V176 A6 6 0 0 1 266 176 V196 Z" />
        <path d="M276 196 V176 A6 6 0 0 1 288 176 V196 Z" />
        <path d="M326 198 V170 A14 14 0 0 1 354 170 V198 Z" />
        <path d="M366 196 V176 A6 6 0 0 1 378 176 V196 Z" />
        <path d="M388 196 V176 A6 6 0 0 1 400 176 V196 Z" />
      </g>
    </g>

    {/* Lush green treeline across distant horizon */}
    <g fill="#2E6B47" opacity="0.42">
      <circle cx="24" cy="186" r="32" />
      <circle cx="64" cy="192" r="28" />
      <circle cx="106" cy="196" r="24" />
      <circle cx="204" cy="194" r="24" />
      <circle cx="422" cy="188" r="26" />
    </g>

    {/* Top-left atmospheric blurred leaves matching mockup framing */}
    <g fill="#235A36" opacity="0.55">
      <ellipse cx="14" cy="12" rx="22" ry="9" transform="rotate(-24 14 12)" />
      <ellipse cx="42" cy="6" rx="16" ry="7" transform="rotate(-10 42 6)" />
      <ellipse cx="6" cy="40" rx="18" ry="8" transform="rotate(28 6 40)" />
      <ellipse cx="28" cy="64" rx="15" ry="6" transform="rotate(14 28 64)" />
    </g>

    {/* Smooth mist blend into page canvas */}
    <rect x="0" y="150" width="430" height="190" fill="url(#bottomMistFade)" />
  </svg>
);

/**
 * Translucent marble mosque watermark inside the Next Prayer frosted hero card.
 */
export const NextPrayerMosqueArt: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 220 130"
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="heroCardMosque" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="60%" stopColor="#C9DDD2" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#9ABAA9" stopOpacity="0.48" />
      </linearGradient>
    </defs>
    <g fill="url(#heroCardMosque)">
      {/* Left minaret */}
      <rect x="36" y="42" width="5" height="88" />
      <path d="M35.5 42 C35.5 34 41.5 34 41.5 42 Z" />
      <rect x="38" y="29" width="1" height="6" />

      {/* Mid-left dome */}
      <path d="M52 130 V82 C52 68 68 60 76 58 C84 60 100 68 100 82 V130 Z" />

      {/* Inner minaret */}
      <rect x="92" y="26" width="6" height="104" />
      <path d="M91.5 26 C91.5 17 98.5 17 98.5 26 Z" />
      <rect x="94.4" y="11" width="1.2" height="7" />

      {/* Grand dome */}
      <path d="M106 130 V72 C106 42 134 28 148 22 C162 28 190 42 190 72 V130 Z" />
      <rect x="147.2" y="8" width="1.6" height="15" />
      <path d="M148 3 A3.6 3.6 0 1 0 151 8 A2.8 2.8 0 1 1 148 3 Z" />

      {/* Right tall minaret */}
      <rect x="196" y="28" width="7" height="102" />
      <path d="M195.5 28 C195.5 18 203.5 18 203.5 28 Z" />
      <rect x="198.8" y="12" width="1.4" height="7" />

      {/* Base wall & luminous arched doors */}
      <rect x="30" y="96" width="180" height="34" />
    </g>
    <g fill="#F4FBF6" opacity="0.88">
      <path d="M68 130 V108 A8 8 0 0 1 84 108 V130 Z" />
      <path d="M134 130 V100 A14 14 0 0 1 162 100 V130 Z" />
      <path d="M172 130 V110 A7 7 0 0 1 186 110 V130 Z" />
    </g>
  </svg>
);

/**
 * Sunlit emerald-and-gold Quran resting on a wooden Rehal stand for Continue Reading card.
 */
export const RehalQuranArt: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 136 114" className={`w-full h-full object-cover ${className}`} aria-hidden="true">
    <defs>
      <linearGradient id="rehalBgSky" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DDE8F0" />
        <stop offset="50%" stopColor="#EBF2E9" />
        <stop offset="100%" stopColor="#DFD8C6" />
      </linearGradient>
      <radialGradient id="rehalSunBurst" cx="62%" cy="32%" r="55%">
        <stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.95" />
        <stop offset="65%" stopColor="#EFE4C8" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#DDE8F0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="woodLight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#C98A42" />
        <stop offset="100%" stopColor="#8E521F" />
      </linearGradient>
      <linearGradient id="woodDark" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#8C5120" />
        <stop offset="100%" stopColor="#5C310F" />
      </linearGradient>
      <linearGradient id="quranCoverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1A6F46" />
        <stop offset="55%" stopColor="#0C4A2D" />
        <stop offset="100%" stopColor="#07311D" />
      </linearGradient>
      <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F8DE82" />
        <stop offset="50%" stopColor="#D4A642" />
        <stop offset="100%" stopColor="#B88323" />
      </linearGradient>
    </defs>

    <rect width="136" height="114" fill="url(#rehalBgSky)" />
    <rect width="136" height="114" fill="url(#rehalSunBurst)" />

    {/* Soft sunlit ground shadow */}
    <ellipse cx="68" cy="100" rx="46" ry="8" fill="#6F5940" opacity="0.22" />

    {/* Wooden Rehal Cross Stand */}
    <polygon points="22,96 58,64 68,68 35,101" fill="url(#woodLight)" />
    <polygon points="114,96 78,64 68,68 101,101" fill="url(#woodDark)" />
    <polygon points="28,60 66,76 66,84 24,66" fill="url(#woodLight)" />
    <polygon points="108,60 70,76 70,84 112,66" fill="url(#woodDark)" />

    {/* Tilted Open Pages */}
    <polygon points="46,16 66,18 102,52 72,72 34,36" fill="#FBF8EE" stroke="#DFD5BF" strokeWidth="1" />
    <polygon points="40,22 72,72 68,76 34,38" fill="#EDE4CE" />

    {/* Prominent Emerald & Gold Front Cover */}
    <g transform="translate(0,0)">
      <polygon
        points="42,14 96,42 74,78 20,48"
        fill="url(#quranCoverGrad)"
        stroke="url(#goldFoil)"
        strokeWidth="1.8"
      />
      {/* Inner Gold Frame */}
      <polygon
        points="45,20 89,43 71,72 27,48"
        fill="none"
        stroke="url(#goldFoil)"
        strokeWidth="1.2"
        opacity="0.9"
      />
      {/* Corner Flourishes */}
      <circle cx="46" cy="22" r="2" fill="#F3D373" />
      <circle cx="87" cy="43" r="2" fill="#F3D373" />
      <circle cx="70" cy="70" r="2" fill="#F3D373" />
      <circle cx="29" cy="47" r="2" fill="#F3D373" />

      {/* Center Gold Medallion */}
      <ellipse
        cx="58"
        cy="46"
        rx="14"
        ry="9"
        transform="rotate(27 58 46)"
        fill="none"
        stroke="url(#goldFoil)"
        strokeWidth="1.5"
      />
      <ellipse
        cx="58"
        cy="46"
        rx="8.5"
        ry="5.2"
        transform="rotate(27 58 46)"
        fill="url(#goldFoil)"
        opacity="0.28"
      />
      <circle cx="58" cy="46" r="2.2" fill="#F8DE82" />
    </g>
  </svg>
);

/**
 * Open cream-paged Quran resting on a wooden Rehal cross-stand for the Al-Quran hero banner.
 */
export const RehalOpenQuranHeroArt: React.FC<{ className?: string }> = ({
  className = 'w-32 h-24',
}) => (
  <svg viewBox="0 0 160 120" className={`pointer-events-none select-none ${className}`} aria-hidden="true">
    <defs>
      <linearGradient id="openRehalWoodA" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#B86B2B" />
        <stop offset="100%" stopColor="#703810" />
      </linearGradient>
      <linearGradient id="openRehalWoodB" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#8F4D1C" />
        <stop offset="100%" stopColor="#4F2407" />
      </linearGradient>
      <linearGradient id="openPageLeft" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FAF5E6" />
        <stop offset="85%" stopColor="#FFFDF7" />
        <stop offset="100%" stopColor="#E4DBC5" />
      </linearGradient>
      <linearGradient id="openPageRight" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#E4DBC5" />
        <stop offset="18%" stopColor="#FFFDF7" />
        <stop offset="100%" stopColor="#F5EEDB" />
      </linearGradient>
    </defs>

    {/* Ground shadow */}
    <ellipse cx="80" cy="109" rx="52" ry="7" fill="#5D746A" opacity="0.22" />

    {/* Wooden Rehal Cross Stand */}
    <polygon points="24,104 68,69 79,74 39,109" fill="url(#openRehalWoodA)" />
    <polygon points="136,104 92,69 81,74 121,109" fill="url(#openRehalWoodB)" />
    <polygon points="20,56 79,76 79,84 18,62" fill="url(#openRehalWoodA)" />
    <polygon points="140,56 81,76 81,84 142,62" fill="url(#openRehalWoodB)" />

    {/* Emerald Outer Covers */}
    <path
      d="M18 42 Q49 32 80 48 Q111 32 142 42 L134 78 Q106 66 80 79 Q54 66 26 78 Z"
      fill="#0B4F30"
      stroke="#D4A642"
      strokeWidth="1.6"
    />

    {/* Page Thickness Edges */}
    <path
      d="M23 39 Q51 29 80 46 Q109 29 137 39 L132 74 Q106 62 80 75 Q54 62 28 74 Z"
      fill="#E5DCC6"
    />

    {/* Open Left & Right Parchment Pages */}
    <path
      d="M27 24 Q53 16 80 34 L80 71 Q54 58 31 69 Z"
      fill="url(#openPageLeft)"
      stroke="#D7CCB3"
      strokeWidth="0.8"
    />
    <path
      d="M133 24 Q107 16 80 34 L80 71 Q106 58 129 69 Z"
      fill="url(#openPageRight)"
      stroke="#D7CCB3"
      strokeWidth="0.8"
    />

    {/* Ornate Inner Page Borders */}
    <path
      d="M32 28 Q54 21 76 36 L76 66 Q54 55 35 64 Z"
      fill="none"
      stroke="#BFA878"
      strokeWidth="0.8"
      opacity="0.7"
    />
    <path
      d="M128 28 Q106 21 84 36 L84 66 Q106 55 125 64 Z"
      fill="none"
      stroke="#BFA878"
      strokeWidth="0.8"
      opacity="0.7"
    />

    {/* Subtle Arabic Script Lines */}
    <g stroke="#5D695E" strokeWidth="1.15" strokeLinecap="round" opacity="0.62">
      <line x1="39" y1="33" x2="70" y2="39" />
      <line x1="39" y1="39" x2="70" y2="44" />
      <line x1="40" y1="45" x2="70" y2="50" />
      <line x1="40" y1="51" x2="70" y2="56" />
      <line x1="41" y1="57" x2="66" y2="61" />

      <line x1="90" y1="39" x2="121" y2="33" />
      <line x1="90" y1="44" x2="121" y2="39" />
      <line x1="90" y1="50" x2="120" y2="45" />
      <line x1="90" y1="56" x2="120" y2="51" />
      <line x1="94" y1="61" x2="119" y2="57" />
    </g>
  </svg>
);


