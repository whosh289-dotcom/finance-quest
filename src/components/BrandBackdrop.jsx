export default function BrandBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[#F8F9FA]" />

      {/* Oversized palette blocks */}
      <div className="absolute -right-28 -top-28 h-[430px] w-[430px] rotate-12 border-4 border-black bg-sky-100 opacity-70 shadow-[14px_14px_0px_#000000]" />
      <div className="absolute -bottom-32 -left-28 h-[380px] w-[380px] -rotate-12 border-4 border-black bg-orange-100 opacity-80 shadow-[14px_14px_0px_#000000]" />
      <div className="absolute right-[18%] top-[42%] h-24 w-24 rotate-45 border-4 border-black bg-white opacity-60 shadow-[6px_6px_0px_#FF5A00]" />

      {/* Candlestick chart ribbon */}
      <svg
        className="absolute bottom-0 left-0 h-[46vh] w-full opacity-70"
        viewBox="0 0 1200 420"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="chartFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF5A00" stopOpacity="0" />
            <stop offset="100%" stopColor="#FF5A00" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        <g stroke="#000" strokeWidth="3" opacity="0.35">
          {[
            [80, 250, 300],
            [210, 210, 275],
            [340, 265, 330],
            [470, 170, 245],
            [600, 195, 280],
            [730, 120, 205],
            [860, 150, 240],
            [990, 80, 175],
            [1120, 105, 200],
          ].map(([x, top, bottom]) => (
            <path key={x} d={`M${x} ${top} V${bottom}`} />
          ))}
        </g>

        <g fill="#FF5A00" stroke="#000" strokeWidth="2" opacity="0.55">
          <rect x="68" y="262" width="24" height="28" />
          <rect x="198" y="222" width="24" height="40" />
          <rect x="328" y="282" width="24" height="34" />
          <rect x="458" y="186" width="24" height="46" />
          <rect x="588" y="210" width="24" height="52" />
          <rect x="718" y="138" width="24" height="52" />
          <rect x="848" y="166" width="24" height="56" />
          <rect x="978" y="96" width="24" height="58" />
          <rect x="1108" y="122" width="24" height="58" />
        </g>

        <path
          d="M60 300 C180 270 260 320 380 250 C500 180 560 240 680 190 C800 140 880 180 1000 120 C1100 68 1150 90 1200 60 L1200 420 L60 420 Z"
          fill="url(#chartFade)"
        />
        <path
          d="M60 300 C180 270 260 320 380 250 C500 180 560 240 680 190 C800 140 880 180 1000 120 C1100 68 1150 90 1200 60"
          fill="none"
          stroke="#FF5A00"
          strokeWidth="7"
          strokeLinecap="square"
          opacity="0.85"
        />
      </svg>

    </div>
  );
}
