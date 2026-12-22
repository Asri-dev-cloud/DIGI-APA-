import patternGinkgoHijau from '../assets/pattern-ginkgo-hijau.jpg';
import bgTabUntukmu from '../assets/bg-tab-untukmu.jpg';
import bgTabKas from '../assets/bg-tab-kas.jpg';
import bgTabBuruan from '../assets/bg-tab-buruan.jpg';
import bgTabSampah from '../assets/bg-tab-sampah.jpg';
import bgTabMaster from '../assets/bg-tab-master.jpg';

/**
 * Latar belakang kustom untuk 6 tab dashboard SakuBumi:
 * memadukan desain grafis 3D/editorial Nano Banana dengan lapisan vektor SVG presisi.
 */
export default function LatarTabDashboard({ tabKey = 'all' }) {
  if (tabKey === 'kas') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${bgTabKas})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0E467D]/55 via-[#1664B0]/40 to-[#1F7AD1]/60" />
        <svg
          className="absolute inset-0 w-full h-full opacity-15"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="kas-grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="0.75"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#kas-grid)" />
        </svg>
        <svg
          viewBox="0 0 400 220"
          className="absolute right-0 bottom-0 h-full w-auto opacity-20"
          fill="none"
        >
          <rect x="210" y="130" width="28" height="90" rx="6" fill="#FFFFFF" />
          <rect x="250" y="95" width="28" height="125" rx="6" fill="#FFFFFF" />
          <rect x="290" y="60" width="28" height="160" rx="6" fill="#A3D929" />
          <rect x="330" y="30" width="28" height="190" rx="6" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (tabKey === 'pos') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${bgTabBuruan})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#A3D929]/45 via-[#A3D929]/25 to-[#B8EB40]/50" />
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-multiply"
          style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
        />
        <svg
          viewBox="0 0 420 220"
          className="absolute right-0 top-0 h-full w-auto opacity-25"
          fill="none"
        >
          <circle cx="360" cy="50" r="120" stroke="#0F4C36" strokeWidth="1.5" />
          <circle cx="360" cy="50" r="85" stroke="#0F4C36" strokeWidth="1.5" strokeDasharray="5 5" />
        </svg>
      </div>
    );
  }

  if (tabKey === 'bank_sampah') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${bgTabSampah})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B3B2E]/55 via-[#0F4C36]/30 to-transparent" />
      </div>
    );
  }

  if (tabKey === 'laporan') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#102923] via-[#173F35] to-[#1F5648]" />
        <svg
          className="absolute inset-0 w-full h-full opacity-15"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="laporan-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#A3D929" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#laporan-grid)" />
        </svg>
        <svg
          viewBox="0 0 600 220"
          className="absolute inset-x-0 bottom-0 w-full h-3/4 opacity-30"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 180 C 100 160, 160 110, 260 130 C 360 150, 440 50, 600 35 L 600 220 L 0 220 Z"
            fill="#A3D929"
            fillOpacity="0.24"
          />
          <path
            d="M0 180 C 100 160, 160 110, 260 130 C 360 150, 440 50, 600 35"
            stroke="#A3D929"
            strokeWidth="2.5"
          />
          <circle cx="260" cy="130" r="4.5" fill="#A3D929" />
          <circle cx="440" cy="72" r="4.5" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (tabKey === 'master') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${bgTabMaster})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#09322C]/55 via-[#0F4C43]/35 to-[#166B5E]/55" />
        <svg
          viewBox="0 0 420 220"
          className="absolute right-0 top-0 h-full w-auto opacity-25"
          fill="none"
        >
          <line x1="220" y1="40" x2="310" y2="95" stroke="#A3D929" strokeWidth="1.5" />
          <line x1="310" y1="95" x2="380" y2="45" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="310" y1="95" x2="275" y2="175" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="310" y1="95" x2="390" y2="165" stroke="#A3D929" strokeWidth="1.5" />
          <circle cx="220" cy="40" r="7" fill="#A3D929" />
          <circle cx="310" cy="95" r="10" fill="#FFFFFF" />
          <circle cx="380" cy="45" r="6" fill="#FFFFFF" />
          <circle cx="275" cy="175" r="7" fill="#A3D929" />
          <circle cx="390" cy="165" r="8" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  // Default: 'all' (Untukmu) - Nano Banana 3D Hybrid + Pattern Ginkgo Hijau
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${bgTabUntukmu})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/35 to-transparent" />
      <div
        className="absolute inset-0 bg-cover bg-center opacity-15 mix-blend-soft-light"
        style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
      />
    </div>
  );
}

