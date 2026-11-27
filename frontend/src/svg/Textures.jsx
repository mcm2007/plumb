import React from 'react';

/**
 * Lightweight animated & editorial SVG texture patterns rendered inside <defs>.
 * Matched to segment.texture: foam_bubbles | gas_particles | grain | dots | stripes | grid | none
 */
export function TextureDefs({ prefix = 'plumb' }) {
  return (
    <>
      {/* Soft rising & shimmering foam bubbles */}
      <pattern
        id={`${prefix}-tex-foam_bubbles`}
        width="56"
        height="56"
        patternUnits="userSpaceOnUse"
      >
        <g className="animate-foam-rise">
          <circle cx="12" cy="42" r="4.5" fill="#FFFFFF" fillOpacity="0.34" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
          <circle cx="32" cy="24" r="3" fill="#FFFFFF" fillOpacity="0.3" />
          <circle cx="46" cy="48" r="2.2" fill="#FFFFFF" fillOpacity="0.38" />
          <circle cx="20" cy="14" r="2" fill="#FFFFFF" fillOpacity="0.28" />
          <circle cx="44" cy="16" r="5" fill="#FFFFFF" fillOpacity="0.24" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1" />
        </g>
      </pattern>

      {/* Slow drifting atmospheric gas particles / sparkles */}
      <pattern
        id={`${prefix}-tex-gas_particles`}
        width="64"
        height="64"
        patternUnits="userSpaceOnUse"
      >
        <g className="animate-gas-drift">
          <circle cx="14" cy="18" r="2" fill="#FFFFFF" fillOpacity="0.45" />
          <circle cx="42" cy="12" r="1.4" fill="#FFFFFF" fillOpacity="0.35" />
          <circle cx="28" cy="44" r="2.5" fill="#FFFFFF" fillOpacity="0.32" />
          <circle cx="54" cy="36" r="1.8" fill="#FFFFFF" fillOpacity="0.48" />
          <path d="M 10 50 L 14 50 M 12 48 L 12 52" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M 48 54 L 52 54 M 50 52 L 50 56" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </pattern>

      {/* Editorial print stipple / grain */}
      <pattern
        id={`${prefix}-tex-grain`}
        width="22"
        height="22"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="3" cy="5" r="1.1" fill="#18181B" fillOpacity="0.14" />
        <circle cx="13" cy="3" r="0.9" fill="#18181B" fillOpacity="0.12" />
        <circle cx="9" cy="13" r="1.2" fill="#18181B" fillOpacity="0.13" />
        <circle cx="19" cy="11" r="0.8" fill="#18181B" fillOpacity="0.15" />
        <circle cx="4" cy="19" r="0.9" fill="#18181B" fillOpacity="0.11" />
        <circle cx="16" cy="18" r="1.1" fill="#18181B" fillOpacity="0.14" />
      </pattern>

      {/* Bold playful editorial halftone dots */}
      <pattern
        id={`${prefix}-tex-dots`}
        width="16"
        height="16"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="4" cy="4" r="1.6" fill="#18181B" fillOpacity="0.13" />
        <circle cx="12" cy="12" r="1.6" fill="#18181B" fillOpacity="0.13" />
      </pattern>

      {/* Clean diagonal editorial hatch stripes */}
      <pattern
        id={`${prefix}-tex-stripes`}
        width="14"
        height="14"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(35)"
      >
        <line x1="0" y1="0" x2="0" y2="14" stroke="#18181B" strokeOpacity="0.13" strokeWidth="3" />
      </pattern>

      {/* Crisp tech / blueprint grid */}
      <pattern
        id={`${prefix}-tex-grid`}
        width="18"
        height="18"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M 18 0 L 0 0 0 18"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      </pattern>
    </>
  );
}

/**
 * Returns optimal high-contrast text & badge styling given a hex background color.
 */
export function getContrastColors(hex) {
  const clean = (hex || '#888888').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 128;
  const g = parseInt(clean.slice(2, 4), 16) || 128;
  const b = parseInt(clean.slice(4, 6), 16) || 128;
  // Relative luminance (WCAG)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const isLight = luminance > 0.62;
  return {
    isLight,
    text: isLight ? '#18181B' : '#FAF8F3',
    pillBg: isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(24, 24, 27, 0.55)',
    pillBorder: isLight ? 'rgba(24, 24, 27, 0.25)' : 'rgba(255, 255, 255, 0.28)',
  };
}
