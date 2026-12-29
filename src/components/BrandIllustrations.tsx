import { useState } from 'react';

export const RAFIQ_ICON_PATH = '/assets/aistudio/file_000000007c0492108ab28f80ff8727ae_6610a7a7.png';

interface BrandIconProps {
  size?: number;
  className?: string;
}

export function RafiqAppIcon({ size = 44, className = '' }: BrandIconProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-2xl bg-gradient-to-br from-[#0c235a] to-[#1d63f2] flex items-center justify-center text-white font-extrabold shadow-md shrink-0 ${className}`}
        aria-hidden="true"
      >
        <span style={{ fontSize: Math.round(size * 0.48) }}>R</span>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-[13px] shadow-md shrink-0 bg-[#07268A] ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={RAFIQ_ICON_PATH}
        alt="أيقونة تطبيق Rafiq AI"
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-[1.12]"
      />
    </div>
  );
}

export function HeroChecklistIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 210 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft organic backdrop blob */}
      <path
        d="M36 96C16 74 19 36 51 22C84 8 110 26 138 22C167 17 195 38 188 73C180 109 144 134 103 136C68 138 51 113 36 96Z"
        fill="#DCEBFF"
        fillOpacity="0.85"
      />
      {/* Clipboard angled slightly */}
      <g transform="rotate(-11 88 78)">
        <rect x="46" y="24" width="76" height="104" rx="14" fill="#1D63F2" />
        <rect x="52" y="32" width="64" height="90" rx="10" fill="#F8FBFF" />
        {/* Clipboard top clip */}
        <rect x="69" y="16" width="30" height="16" rx="6" fill="#0C235A" />
        <circle cx="84" cy="24" r="3" fill="#DCEBFF" />
        {/* Row 1 */}
        <path d="M62 54L67 59L76 49" stroke="#1D63F2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="83" y="51" width="24" height="5.5" rx="2.75" fill="#9BC3FF" />
        {/* Row 2 */}
        <path d="M62 76L67 81L76 71" stroke="#1D63F2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="83" y="73" width="24" height="5.5" rx="2.75" fill="#9BC3FF" />
        {/* Row 3 */}
        <path d="M62 98L67 103L76 93" stroke="#1D63F2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="83" y="95" width="18" height="5.5" rx="2.75" fill="#9BC3FF" />
      </g>
      {/* Clock overlapping bottom-right of clipboard */}
      <circle cx="136" cy="100" r="33" fill="#FFFFFF" stroke="#0C235A" strokeWidth="6" />
      <circle cx="136" cy="100" r="4" fill="#0C235A" />
      <path d="M136 81V100L148 106" stroke="#0C235A" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Yellow sparkles */}
      <path d="M168 33L171.2 42.8L181 46L171.2 49.2L168 59L164.8 49.2L155 46L164.8 42.8L168 33Z" fill="#FFD43B" />
      <path d="M181 62L183 68L189 70L183 72L181 78L179 72L173 70L179 68L181 62Z" fill="#FFD43B" />
    </svg>
  );
}
