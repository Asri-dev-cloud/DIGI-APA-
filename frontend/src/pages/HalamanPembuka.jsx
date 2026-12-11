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
            navigate('/home', { replace: true, state: { showBrochure: true } });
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
      navigate('/home', { replace: true, state: { showBrochure: true } });
    }
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#FAF7E8] text-[#0F4C36] flex flex-col justify-between select-none">
      {/* Discreet skip */}
      <div className="relative z-20 shrink-0 flex justify-end px-6 pt-5 sm:px-10 sm:pt-7">
        <button
          type="button"
          onClick={handleSkip}
          className="text-xs font-medium tracking-wide text-[#0F4C36]/45 hover:text-[#0F4C36] transition-colors cursor-pointer"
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
                <stop offset="100%" stopColor="#FAF7E8" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Moving World Layer (Camera follows the motorbike) */}
            <g ref={worldRef} transform="translate(20, -555)">
              {/* Branching City Streets (placed cleanly away from buildings) */}
              <g stroke="#D6DFC8" strokeWidth="14" strokeLinecap="square" strokeLinejoin="miter" fill="none">
                <path d="M 20 560 L 140 560" />
                <path d="M 360 560 L 500 560" />
                <path d="M 360 360 L 500 360" />
                <path d="M 140 560 L 140 430" />
                <path d="M 360 680 L 360 560" />
              </g>

              {/* Soft Map City Blocks */}
              <g fill="#EFEAD2" opacity="0.75">
                <rect x="38" y="615" width="66" height="58" rx="6" />
                <rect x="405" y="495" width="66" height="46" rx="6" />
              </g>

              {/* Base Road (Gray/Black, rendered before roadside buildings) */}
              <path
                ref={pathRef}
                d={WORLD_ROUTE}
                fill="none"
                stroke="#146346"
                strokeWidth="36"
                strokeLinecap="square"
                strokeLinejoin="round"
              />

              {/* Subtle Road Center Dashes */}
              <path
                d={WORLD_ROUTE}
                fill="none"
                stroke="#FAF7E8"
                strokeWidth="2"
                strokeDasharray="8 10"
                strokeLinecap="butt"
                strokeLinejoin="round"
                opacity="0.5"
              />

              {/* 1. RUMAH MAGGOT (kanan tikungan pertama) */}
              <g transform="translate(182, 598)">
                <image
                  href="/ilustrasi-rumah-maggot.png"
                  x="0"
                  y="6"
                  width="76"
                  height="60"
                  preserveAspectRatio="xMidYMid meet"
                />
                <text
                  x="38"
                  y="-2"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill="#0F4C36"
                  letterSpacing="1.2"
                  style={{ paintOrder: 'stroke', stroke: '#FAF7E8', strokeWidth: '3px', strokeLinejoin: 'round' }}
                >
                  RUMAH MAGGOT
                </text>
              </g>

              {/* 2. BANK SAMPAH (kanan jalan tengah) */}
              <g transform="translate(394, 412)">
                <image
                  href="/ilustrasi-bank-sampah.png"
                  x="0"
                  y="6"
                  width="86"
                  height="64"
                  preserveAspectRatio="xMidYMid meet"
                />
                <text
                  x="43"
                  y="-2"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill="#0F4C36"
                  letterSpacing="1.2"
                  style={{ paintOrder: 'stroke', stroke: '#FAF7E8', strokeWidth: '3px', strokeLinejoin: 'round' }}
                >
                  BANK SAMPAH
                </text>
              </g>

              {/* 3. BURUAN SAE (kiri jalan atas) */}
              <g transform="translate(56, 146)">
                <image
                  href="/ilustrasi-buruan-sae.png"
                  x="0"
                  y="6"
                  width="86"
                  height="64"
                  preserveAspectRatio="xMidYMid meet"
                />
                <text
                  x="43"
                  y="-2"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill="#0F4C36"
                  letterSpacing="1.2"
                  style={{ paintOrder: 'stroke', stroke: '#FAF7E8', strokeWidth: '3px', strokeLinejoin: 'round' }}
                >
                  BURUAN SAE
                </text>
              </g>

              {/* LOGO BUMI HADE (bh 2.png) DI UJUNG JALAN, AGAK JAUH DARI MOTOR */}
              <g ref={kasusTextRef} transform="translate(180, 26)" style={{ opacity: 0.4, transition: 'opacity 0.25s ease' }}>
                <image
                  href="/bh%202.png"
                  x="-38"
                  y="-38"
                  width="76"
                  height="76"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
            </g>

            {/* Fixed-Center Larger Red Motorbike with Rider & Headlight Beam */}
            <g ref={bikeRef} transform="translate(160, 185) rotate(0) scale(1.32)">
              {/* Headlight Beam (Sorot Lampu) */}
              <polygon points="-6,-24 6,-24 30,-94 -30,-94" fill="url(#bikeHeadlightBeam)" />

              {/* Shadow */}
              <ellipse cx="2" cy="4" rx="12" ry="24" fill="#0F4C36" opacity="0.24" />

              {/* Front Tire */}
              <rect x="-3.2" y="-25" width="6.4" height="12" rx="3.2" fill="#0F4C36" />

              {/* Red Scooter Body */}
              <path
                d="M -9 -13 C -9 -20 9 -20 9 -13 L 7 15 C 7 20 -7 20 -7 15 Z"
                fill="#A3D929"
              />

              {/* Bright Headlight Lens */}
              <ellipse cx="0" cy="-20" rx="3.8" ry="2.2" fill="#FFFFFF" />

              {/* Handlebars */}
              <path
                d="M -14 -10 Q 0 -14 14 -10"
                stroke="#0F4C36"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />

              {/* Rider Arms Reaching Handlebars */}
              <path d="M -8 -4 L -12 -10" stroke="#A3D929" strokeWidth="3.6" strokeLinecap="round" />
              <path d="M 8 -4 L 12 -10" stroke="#A3D929" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="-12.5" cy="-10" r="2" fill="#0F4C36" />
              <circle cx="12.5" cy="-10" r="2" fill="#0F4C36" />

              {/* Rider Shoulders & Torso */}
              <rect x="-9.5" y="-6" width="19" height="11.5" rx="5.5" fill="#A3D929" stroke="#0F4C36" strokeWidth="1.1" />

              {/* Rider Helmet & Visor */}
              <circle cx="0" cy="-1.5" r="7.2" fill="#FFFFFF" stroke="#0F4C36" strokeWidth="1.3" />
              <path
                d="M -5 -4.8 Q 0 -8.8 5 -4.8"
                stroke="#0F4C36"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <rect x="-1.2" y="-7.2" width="2.4" height="9" rx="1.2" fill="#A3D929" />

              {/* Rear Delivery / KasUs Box */}
              <rect x="-7.5" y="10" width="15" height="13" rx="3" fill="#FFFFFF" stroke="#0F4C36" strokeWidth="1.2" />
              <rect x="-4.5" y="13" width="9" height="7" rx="1.5" fill="#A3D929" />

              {/* Rear Tire */}
              <rect x="-2.8" y="23" width="5.6" height="8.5" rx="2.8" fill="#0F4C36" />
            </g>
          </svg>
        </div>

        {/* Clean Wordmark Directly Under the Circular Frame: SakuBumi */}
        <div className="mt-4 sm:mt-5 flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
              Saku<span className="text-[#F06418]">Bumi</span>
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#A3D929]" />
          </div>
          <p className="mt-1 text-xs font-medium tracking-wide text-[#0F4C36]/55">
            Rumah Maggot • Bank Sampah • Buruan SAE
          </p>
        </div>
      </main>

      <div className="shrink-0 h-6 sm:h-8" />
    </div>
  );
}
