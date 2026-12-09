export default function IlustrasiVisiMisi({ className = '' }) {
  return (
    <div className={`w-full max-w-[380px] mx-auto lg:mx-0 select-none ${className}`}>
      <svg
        viewBox="0 0 400 220"
        className="w-full h-auto"
        role="img"
        aria-label="Ilustrasi Hitam Putih UMKM Naik Kelas"
      >
        {/* Horizon / desk line */}
        <line x1="16" y1="192" x2="384" y2="192" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

        {/* Left: Minimalist UMKM Kiosk / Storefront (Black & White) */}
        <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Kiosk body */}
          <rect x="34" y="92" width="118" height="100" fill="#111111" />
          {/* Awning */}
          <path d="M 26,92 L 36,64 L 150,64 L 160,92 Z" fill="#FFFFFF" />
          {/* Awning black stripes */}
          <polygon points="54,64 70,64 64,92 46,92" fill="#111111" stroke="none" />
          <polygon points="90,64 106,64 104,92 86,92" fill="#111111" stroke="none" />
          <polygon points="126,64 142,64 144,92 126,92" fill="#111111" stroke="none" />
          <path d="M 26,92 L 36,64 L 150,64 L 160,92 Z" fill="none" stroke="#FFFFFF" />
          {/* Kiosk window & counter */}
          <rect x="50" y="110" width="86" height="44" rx="2" fill="#FFFFFF" stroke="#FFFFFF" />
          <line x1="44" y1="154" x2="142" y2="154" stroke="#111111" strokeWidth="2.6" />
          {/* Coffee cup & jar in window */}
          <rect x="64" y="134" width="16" height="20" rx="2" fill="#111111" stroke="#111111" />
          <path d="M 80,139 Q 86,139 86,144 Q 86,149 80,149" fill="none" stroke="#111111" />
          <rect x="100" y="128" width="22" height="26" rx="2" fill="#FFFFFF" stroke="#111111" />
          <line x1="100" y1="136" x2="122" y2="136" stroke="#111111" />
          {/* Kiosk sign */}
          <rect x="60" y="42" width="66" height="16" rx="3" fill="#FFFFFF" stroke="#FFFFFF" />
          <text
            x="93"
            y="53"
            textAnchor="middle"
            fill="#111111"
            stroke="none"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="8.5"
            letterSpacing="1.2"
          >
            UMKM
          </text>
        </g>

        {/* Center-Right: Rising Growth Chart */}
        <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="190" y="146" width="26" height="46" rx="2" fill="#FFFFFF" />
          <rect x="228" y="118" width="26" height="74" rx="2" fill="#111111" />
          <rect x="266" y="84" width="26" height="108" rx="2" fill="#FFFFFF" />
          <rect x="304" y="50" width="26" height="142" rx="2" fill="#111111" />

          {/* Upward trend arrow */}
          <path d="M 186,122 Q 250,96 340,26" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
          <polyline points="326,24 342,24 340,40" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
        </g>

        {/* Floating Minimalist Coin & Check Accents (B&W) */}
        <g stroke="#FFFFFF" strokeWidth="2" fill="#111111">
          <circle cx="210" cy="52" r="16" />
          <text
            x="210"
            y="56.5"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="none"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="12"
          >
            Rp
          </text>
          <circle cx="354" cy="94" r="10" fill="#FFFFFF" />
          <path d="M 350,94 L 353,97 L 359,91" fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Sparkle stars */}
        <g fill="#FFFFFF">
          <path d="M 264,34 L 266,40 L 272,42 L 266,44 L 264,50 L 262,44 L 256,42 L 262,40 Z" />
          <circle cx="180" cy="76" r="2.2" />
          <circle cx="356" cy="56" r="2" />
        </g>
      </svg>
    </div>
  );
}
