import React from 'react';
import appIconImg from '../assets/images/neon_circuit_icon_1796827171998.jpg';

export const GameLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`flex items-center gap-3 sm:gap-3.5 w-full max-w-[440px] select-none ${className}`}
    role="img"
    aria-label="Neon Circuit: City Rivals"
  >
    {/* Glossy Commercial App Icon Emblem */}
    <div className="relative shrink-0 w-16 h-16 sm:w-[82px] sm:h-[82px] rounded-2xl p-[2px] bg-gradient-to-br from-cyan-300 via-sky-500 to-pink-500 shadow-[0_0_26px_rgba(0,229,255,0.34)]">
      <img
        src={appIconImg}
        alt="Neon Circuit App Icon"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover rounded-[14px] block bg-[#050814]"
      />
    </div>

    {/* Sculpted Chrome & Neon Motorsport Wordmark */}
    <svg
      viewBox="0 0 360 96"
      className="flex-1 min-w-0 h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nc-chrome-cyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#bae6fd" />
          <stop offset="54%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="nc-chrome-pink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdf2f8" />
          <stop offset="48%" stopColor="#f9a8d4" />
          <stop offset="56%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#be185d" />
        </linearGradient>
        <linearGradient id="nc-border" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#00e5ff" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#ff2a85" />
        </linearGradient>
      </defs>

      {/* Main Skewed Shield Plate */}
      <polygon
        points="10,6 354,4 344,64 2,66"
        fill="rgba(7, 12, 24, 0.9)"
        stroke="url(#nc-border)"
        strokeWidth="2.2"
      />
      <polygon points="14,10 26,10 18,60 6,60" fill="#00e5ff" />
      <polygon points="31,10 38,10 30,60 23,60" fill="#ff2a85" />

      {/* NEON + CIRCUIT stacked brushed chrome lettering */}
      <text
        x="48"
        y="34"
        fill="url(#nc-chrome-cyan)"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="26"
        letterSpacing="3"
      >
        NEON
      </text>
      <text
        x="148"
        y="34"
        fill="#f8fafc"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="26"
        letterSpacing="2"
      >
        CIRCUIT
      </text>

      {/* Speed Underline */}
      <polygon points="48,41 334,40 330,44 46,45" fill="url(#nc-border)" opacity="0.9" />

      <text
        x="48"
        y="57"
        fill="#cbd5e1"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize="9.5"
        letterSpacing="3.4"
      >
        PRO STREET RACING EDITION
      </text>

      {/* Chrome Wing Sub-Plate */}
      <polygon points="8,72 52,72 44,82 14,82" fill="#94a3b8" opacity="0.8" />
      <polygon points="344,70 300,70 306,80 336,80" fill="#94a3b8" opacity="0.8" />
      <polygon
        points="54,67 298,66 290,91 46,92"
        fill="#0b1224"
        stroke="url(#nc-chrome-pink)"
        strokeWidth="1.6"
      />
      <text
        x="172"
        y="83"
        textAnchor="middle"
        fill="#00e5ff"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="13.5"
        letterSpacing="5.5"
      >
        CITY RIVALS
      </text>
    </svg>
  </div>
);

export const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#d97706" stroke="#0f172a" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="7.5" fill="#fbbf24" />
    <path d="M12 7v10M9.5 10.5c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1.1 1.5-2.5 1.5-2.5.6-2.5 1.7 1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7" fill="none" stroke="#78350f" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const DiamondIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="6,4 18,4 22,10 12,21 2,10"
      fill="#0284c7"
      stroke="#0f172a"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <polygon points="6,4 18,4 15,10 9,10" fill="#7dd3fc" />
    <polygon points="9,10 15,10 12,21" fill="#38bdf8" />
  </svg>
);

export const NitroIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M13 2L4 14h6l-1 8 10-12h-6l0-8z"
      fill="#00e5ff"
      stroke="#082f49"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);
