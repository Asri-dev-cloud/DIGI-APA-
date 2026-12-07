import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// Varied city-street route ending right below the standalone KasUs text
const WORLD_ROUTE =
  'M 140 740 L 140 560 L 360 560 L 360 360 L 180 250 L 180 120';

function lerpAngle(current, target, factor) {
  const diff = ((target - current + 540) % 360) - 180;
  return current + diff * factor;
}

export default function SplashScreenPage({ onFinish }) {
  const navigate = useNavigate();
  const pathRef = useRef(null);
  const worldRef = useRef(null);
  const bikeRef = useRef(null);
  const kasusTextRef = useRef(null);

  useEffect(() => {
    let rafId;
    const duration = 9000; // Slower, longer journey so every shop & detail is enjoyable
    const start = performance.now();
    let currentAngle = 0;

    const animate = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const pathEl = pathRef.current;
      const worldEl = worldRef.current;
      const bikeEl = bikeRef.current;
      const kasusEl = kasusTextRef.current;

      if (pathEl && worldEl && bikeEl) {
        const totalLen = pathEl.getTotalLength();
        const curLen = eased * totalLen;
        const pt = pathEl.getPointAtLength(curLen);
        const ptNext = pathEl.getPointAtLength(Math.min(totalLen, curLen + 10));
        const ptPrev = pathEl.getPointAtLength(Math.max(0, curLen - 10));
        const targetAngle =
          (Math.atan2(ptNext.y - ptPrev.y, ptNext.x - ptPrev.x) * 180) / Math.PI + 90;

        if (elapsed < 32) {
          currentAngle = targetAngle;
        } else {
          currentAngle = lerpAngle(currentAngle, targetAngle, 0.14);
        }

        // Camera follows the motorbike centered at (160, 185)
        worldEl.setAttribute('transform', `translate(${160 - pt.x}, ${185 - pt.y})`);
        bikeEl.setAttribute('transform', `translate(160, 185) rotate(${currentAngle}) scale(1.32)`);

        // Illuminate the standalone KasUs text as the headlight reaches it
        if (kasusEl) {
          const lit = t > 0.88 ? Math.min(1, (t - 0.88) / 0.12) : 0;
          kasusEl.style.opacity = `${0.35 + lit * 0.65}`;
          kasusEl.style.filter =
            lit > 0.2 ? `drop-shadow(0 0 ${Math.round(lit * 10)}px rgba(255,255,255,0.95))` : 'none';
        }
      }

      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        setTimeout(() => {
          if (onFinish) {
            onFinish();
          } else {
            navigate('/home', { replace: true });
          }
        }, 1500);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [navigate, onFinish]);

  const handleSkip = () => {
    if (onFinish) {
      onFinish();
    } else {
      navigate('/home', { replace: true });
    }
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#EFE8DE] text-[#111111] flex flex-col justify-between select-none">
      {/* Discreet skip */}
      <div className="relative z-20 shrink-0 flex justify-end px-6 pt-5 sm:px-10 sm:pt-7">
        <button
          type="button"
          onClick={handleSkip}
          className="text-xs font-medium tracking-wide text-[#111111]/45 hover:text-[#111111] transition-colors cursor-pointer"
        >
          Lewati
        </button>
      </div>

      {/* Center Circular Camera-Follow Viewport */}
      <main className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center px-4">
        <div
          className="relative w-[300px] h-[300px] sm:w-[370px] sm:h-[370px] rounded-full overflow-hidden"
          style={{
            WebkitMaskImage:
              'radial-gradient(circle, rgba(0,0,0,1) 54%, rgba(0,0,0,0.85) 73%, rgba(0,0,0,0) 100%)',
            maskImage:
              'radial-gradient(circle, rgba(0,0,0,1) 54%, rgba(0,0,0,0.85) 73%, rgba(0,0,0,0) 100%)',
          }}
        >
          <svg viewBox="0 0 320 320" className="w-full h-full">
            <defs>
              {/* Warm headlight beam gradient */}
              <linearGradient id="bikeHeadlightBeam" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#EFE8DE" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Moving World Layer (Camera follows the motorbike) */}
            <g ref={worldRef} transform="translate(20, -555)">
              {/* Branching City Streets (placed cleanly away from buildings) */}
              <g stroke="#D9D1C4" strokeWidth="14" strokeLinecap="square" strokeLinejoin="miter" fill="none">
                <path d="M 20 560 L 140 560" />
                <path d="M 360 560 L 500 560" />
                <path d="M 360 360 L 500 360" />
                <path d="M 140 560 L 140 430" />
                <path d="M 360 680 L 360 560" />
              </g>

              {/* Soft Map City Blocks */}
              <g fill="#E5DDD0" opacity="0.75">
                <rect x="38" y="615" width="66" height="58" rx="6" />
                <rect x="405" y="495" width="66" height="46" rx="6" />
              </g>

              {/* Base Road (Gray/Black, rendered before roadside buildings) */}
              <path
                ref={pathRef}
                d={WORLD_ROUTE}
                fill="none"
                stroke="#2C2C2C"
                strokeWidth="36"
                strokeLinecap="square"
                strokeLinejoin="round"
              />

              {/* Subtle Road Center Dashes */}
              <path
                d={WORLD_ROUTE}
                fill="none"
                stroke="#EFE8DE"
                strokeWidth="2"
                strokeDasharray="8 10"
                strokeLinecap="butt"
                strokeLinejoin="round"
                opacity="0.5"
              />

              {/* 1. GEROBAK JAJANAN (x: 178..254, y: 616..672 — clear of x=140 road & y=560 road) */}
              <g transform="translate(178, 616)">
                <rect x="0" y="0" width="76" height="56" rx="10" fill="#E3DACB" />
                <rect x="7" y="8" width="64" height="40" rx="6" fill="#111111" opacity="0.14" />
                <rect x="5" y="6" width="64" height="40" rx="6" fill="#FFFFFF" stroke="#111111" strokeWidth="1.6" />
                {/* Blue & White striped awning canopy */}
                <rect x="9" y="10" width="34" height="32" rx="4" fill="#1664B0" stroke="#111111" strokeWidth="1.2" />
                <rect x="15" y="10" width="6" height="32" fill="#FFFFFF" />
                <rect x="27" y="10" width="6" height="32" fill="#FFFFFF" />
                {/* Glass food display & counter */}
                <rect x="46" y="10" width="18" height="22" rx="3" fill="#111111" />
                <circle cx="52" cy="17" r="2.2" fill="#FFFFFF" />
                <circle cx="58" cy="17" r="2.2" fill="#1664B0" />
                <circle cx="55" cy="25" r="3" fill="#FFFFFF" />
                {/* Handle & Wheels */}
                <path d="M 69 20 L 74 20 M 69 32 L 74 32 M 74 18 L 74 34" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
                <rect x="14" y="45" width="12" height="4" rx="2" fill="#111111" />
                <rect x="46" y="45" width="12" height="4" rx="2" fill="#111111" />
                {/* Label Tag */}
                <rect x="10" y="-8" width="56" height="14" rx="4" fill="#111111" />
                <text x="38" y="1.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF" letterSpacing="0.8">
                  GEROBAK
                </text>
              </g>

              {/* 2. TOKO KELONTONG (x: 204..292, y: 468..532 — clear above y=560 road & left of x=360) */}
              <g transform="translate(204, 468)">
                <rect x="0" y="0" width="88" height="64" rx="10" fill="#E3DACB" />
                <rect x="8" y="8" width="74" height="48" rx="6" fill="#111111" opacity="0.14" />
                <rect x="6" y="6" width="74" height="48" rx="6" fill="#FFFFFF" stroke="#111111" strokeWidth="1.6" />
                {/* Blue Roof */}
                <rect x="10" y="10" width="66" height="22" rx="3.5" fill="#1664B0" />
                <rect x="16" y="14" width="16" height="10" rx="2" fill="#FFFFFF" fillOpacity="0.28" />
                <rect x="52" y="14" width="14" height="10" rx="2" fill="#111111" fillOpacity="0.35" />
                <circle cx="59" cy="19" r="3" fill="#FFFFFF" fillOpacity="0.55" />
                {/* Striped Awning */}
                <rect x="10" y="33" width="66" height="10" rx="2" fill="#111111" />
                <rect x="16" y="33" width="8" height="10" fill="#FFFFFF" />
                <rect x="32" y="33" width="8" height="10" fill="#FFFFFF" />
                <rect x="48" y="33" width="8" height="10" fill="#FFFFFF" />
                <rect x="64" y="33" width="8" height="10" fill="#FFFFFF" />
                {/* Display racks */}
                <rect x="12" y="45" width="16" height="6" rx="1.5" fill="#1664B0" />
                <rect x="36" y="45" width="14" height="6" rx="1.5" fill="#111111" />
                <rect x="58" y="45" width="16" height="6" rx="1.5" fill="#1664B0" />
                {/* Label Tag */}
                <rect x="16" y="-8" width="56" height="14" rx="4" fill="#1664B0" stroke="#111111" strokeWidth="1" />
                <text x="44" y="1.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF" letterSpacing="0.8">
                  TOKO
                </text>
              </g>

              {/* 3. CAFE UMKM (x: 394..486, y: 405..477 — clear right of x=360 road) */}
              <g transform="translate(394, 405)">
                <rect x="0" y="0" width="92" height="72" rx="10" fill="#E3DACB" />
                <rect x="8" y="8" width="78" height="56" rx="6" fill="#111111" opacity="0.14" />
                <rect x="6" y="6" width="78" height="56" rx="6" fill="#FFFFFF" stroke="#111111" strokeWidth="1.6" />
                <rect x="30" y="10" width="50" height="48" rx="4" fill="#1664B0" />
                <rect x="38" y="18" width="34" height="32" rx="2.5" fill="#FFFFFF" fillOpacity="0.2" />
                <circle cx="55" cy="34" r="8" fill="#FFFFFF" />
                <circle cx="55" cy="34" r="4.5" fill="#111111" />
                <circle cx="17" cy="21" r="7.5" fill="#1664B0" stroke="#111111" strokeWidth="1.2" />
                <circle cx="17" cy="21" r="2.2" fill="#FFFFFF" />
                <circle cx="17" cy="46" r="7.5" fill="#111111" stroke="#FFFFFF" strokeWidth="1.2" />
                <circle cx="17" cy="46" r="2.2" fill="#FFFFFF" />
                {/* Label Tag */}
                <rect x="18" y="-8" width="56" height="14" rx="4" fill="#111111" />
                <text x="46" y="1.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF" letterSpacing="0.8">
                  CAFE
                </text>
              </g>

              {/* 4. WARUNG KOPI (x: 266..332, y: 196..244 — completely clear above-right of diagonal road) */}
              <g transform="translate(266, 196)">
                <rect x="0" y="0" width="66" height="48" rx="8" fill="#E3DACB" />
                <rect x="6" y="6" width="54" height="36" rx="5" fill="#FFFFFF" stroke="#111111" strokeWidth="1.5" />
                <rect x="10" y="10" width="26" height="28" rx="3" fill="#1664B0" />
                <rect x="16" y="10" width="5" height="28" fill="#FFFFFF" />
                <rect x="25" y="10" width="5" height="28" fill="#FFFFFF" />
                <rect x="40" y="11" width="15" height="26" rx="2.5" fill="#111111" />
                <circle cx="47.5" cy="19" r="2.5" fill="#FFFFFF" />
                <circle cx="47.5" cy="29" r="2.5" fill="#1664B0" />
                {/* Label Tag */}
                <rect x="7" y="-8" width="52" height="14" rx="4" fill="#1664B0" stroke="#111111" strokeWidth="1" />
                <text x="33" y="1.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FFFFFF" letterSpacing="0.7">
                  WARUNG
                </text>
              </g>

              {/* 5. SEKOLAH (x: 68..146, y: 152..208 — completely clear left of x=180 road) */}
              <g transform="translate(68, 152)">
                <rect x="0" y="0" width="78" height="56" rx="9" fill="#E3DACB" />
                <rect x="6" y="6" width="66" height="44" rx="5" fill="#FFFFFF" stroke="#111111" strokeWidth="1.5" />
                <rect x="10" y="10" width="58" height="16" rx="3" fill="#1664B0" />
                <rect x="30" y="26" width="18" height="20" rx="2" fill="#111111" />
                <circle cx="58" cy="36" r="3" fill="#1664B0" />
                {/* Label Tag */}
                <rect x="11" y="-8" width="56" height="14" rx="4" fill="#111111" />
                <text x="39" y="1.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FFFFFF" letterSpacing="0.7">
                  SEKOLAH
                </text>
              </g>

              {/* STANDALONE KasUs TEXT AT END OF ROAD (NO BOX, LIT BY HEADLIGHT) */}
              <g ref={kasusTextRef} transform="translate(180, 62)" style={{ opacity: 0.35, transition: 'opacity 0.25s ease' }}>
                <text
                  x="0"
                  y="0"
                  textAnchor="middle"
                  fontSize="30"
                  fontWeight="900"
                  letterSpacing="-0.5"
                  fill="#111111"
                >
                  Kas<tspan fill="#1664B0">Us</tspan>
                </text>
                <circle cx="48" cy="-18" r="3.8" fill="#D21624" />
              </g>
            </g>

            {/* Fixed-Center Larger Red Motorbike with Rider & Headlight Beam */}
            <g ref={bikeRef} transform="translate(160, 185) rotate(0) scale(1.32)">
              {/* Headlight Beam (Sorot Lampu) */}
              <polygon points="-6,-24 6,-24 30,-94 -30,-94" fill="url(#bikeHeadlightBeam)" />

              {/* Shadow */}
              <ellipse cx="2" cy="4" rx="12" ry="24" fill="#111111" opacity="0.24" />

              {/* Front Tire */}
              <rect x="-3.2" y="-25" width="6.4" height="12" rx="3.2" fill="#111111" />

              {/* Red Scooter Body */}
              <path
                d="M -9 -13 C -9 -20 9 -20 9 -13 L 7 15 C 7 20 -7 20 -7 15 Z"
                fill="#D21624"
              />

              {/* Bright Headlight Lens */}
              <ellipse cx="0" cy="-20" rx="3.8" ry="2.2" fill="#FFFFFF" />

              {/* Handlebars */}
              <path
                d="M -14 -10 Q 0 -14 14 -10"
                stroke="#111111"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />

              {/* Rider Arms Reaching Handlebars */}
              <path d="M -8 -4 L -12 -10" stroke="#D21624" strokeWidth="3.6" strokeLinecap="round" />
              <path d="M 8 -4 L 12 -10" stroke="#D21624" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="-12.5" cy="-10" r="2" fill="#111111" />
              <circle cx="12.5" cy="-10" r="2" fill="#111111" />

              {/* Rider Shoulders & Torso */}
              <rect x="-9.5" y="-6" width="19" height="11.5" rx="5.5" fill="#D21624" stroke="#111111" strokeWidth="1.1" />

              {/* Rider Helmet & Visor */}
              <circle cx="0" cy="-1.5" r="7.2" fill="#FFFFFF" stroke="#111111" strokeWidth="1.3" />
              <path
                d="M -5 -4.8 Q 0 -8.8 5 -4.8"
                stroke="#111111"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <rect x="-1.2" y="-7.2" width="2.4" height="9" rx="1.2" fill="#D21624" />

              {/* Rear Delivery / KasUs Box */}
              <rect x="-7.5" y="10" width="15" height="13" rx="3" fill="#FFFFFF" stroke="#111111" strokeWidth="1.2" />
              <rect x="-4.5" y="13" width="9" height="7" rx="1.5" fill="#D21624" />

              {/* Rear Tire */}
              <rect x="-2.8" y="23" width="5.6" height="8.5" rx="2.8" fill="#111111" />
            </g>
          </svg>
        </div>

        {/* Clean Wordmark Directly Under the Circular Frame: KasUs */}
        <div className="mt-4 sm:mt-5 flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
              Kas<span className="text-[#1664B0]">Us</span>
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#D21624]" />
          </div>
          <p className="mt-1 text-xs font-medium tracking-wide text-[#111111]/45">
            Kas &amp; Keuangan UMKM
          </p>
        </div>
      </main>

      <div className="shrink-0 h-6 sm:h-8" />
    </div>
  );
}
