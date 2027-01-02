import React from 'react';

const HALF = 'M608 276A122 122 0 0 1 728 388A120 120 0 0 1 766 582A160 160 0 0 1 608 748Z';

/** The app icon's mark without its tile. Same shapes as src-tauri/icons/icon.svg. */
export const BrainMark: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="192 192 640 640" aria-hidden="true">
    <g fill="currentColor" stroke="currentColor" strokeWidth="44" strokeLinejoin="round">
      <path d={HALF} />
      <path d={HALF} transform="matrix(-1 0 0 1 1024 0)" />
    </g>
    <rect x="480" y="192" width="64" height="640" rx="32" fill="var(--accent)" />
  </svg>
);
