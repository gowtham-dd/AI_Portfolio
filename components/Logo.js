'use client';
import { useId } from 'react';

// "GD" monogram: a white G joined to a gradient D, with a network node on the G's terminal.
// Drawn as vector strokes on a 40px grid so it stays sharp from favicon size up.
export function LogoMark({ size = 34, className = 'brand-mark' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`d${id}`} x1="20" y1="10" x2="36" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818CF8" />
          <stop offset="1" stopColor="#C084FC" />
        </linearGradient>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1C2030" />
          <stop offset="1" stopColor="#0B0D12" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#b${id})`} />
      <path d="M18.6 14.4A7.5 7.5 0 1 0 20 22.2V20h-4.6" stroke="#fff" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24.4 12.5v15h2.2a7.5 7.5 0 0 0 0-15h-2.2Z" stroke={`url(#d${id})`} strokeWidth="3.1" strokeLinejoin="round" />
      <circle cx="18.6" cy="14.4" r="2.1" fill="#C084FC" stroke="#0B0D12" strokeWidth="1" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="brand">
      <LogoMark />
      <span className="brand-name">
        <strong>Gowtham D</strong>
        <span>AI Engineer</span>
      </span>
    </span>
  );
}
