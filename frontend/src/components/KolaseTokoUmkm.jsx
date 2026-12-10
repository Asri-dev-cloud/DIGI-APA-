import imgBatik from '../assets/umkm-batik.jpg';
import imgSayur from '../assets/umkm-sayur.jpg';
import imgKuliner from '../assets/umkm-kuliner.jpg';
import imgKerupuk from '../assets/umkm-kerupuk.jpg';
import imgCafe from '../assets/umkm-cafe.jpg';
import imgGerobak from '../assets/umkm-gerobak.jpg';

const PHOTOS = [imgBatik, imgSayur, imgKuliner, imgKerupuk, imgCafe, imgGerobak];

function PolaroidCard({
  id,
  x,
  y,
  w,
  h,
  rotate = 0,
  photo,
  tape = 'top',
  pin = false,
}) {
  const pad = Math.max(3.5, Math.round(w * 0.07));
  const bottomPad = Math.max(7, Math.round(h * 0.17));
  const imgW = w - pad * 2;
  const imgH = h - pad - bottomPad;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const clipId = `clip-${id}`;

  return (
    <g transform={rotate ? `rotate(${rotate} ${cx} ${cy})` : undefined}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x + pad} y={y + pad} width={imgW} height={imgH} rx="1.2" />
        </clipPath>
      </defs>

      {/* Soft paper shadow + Polaroid frame */}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="2.2"
        fill="#FCFBF8"
        stroke="#D8CFC2"
        strokeWidth="0.9"
        filter="url(#cardShadow)"
      />

      {/* Photo with warm editorial balance */}
      <image
        href={photo}
        x={x + pad}
        y={y + pad}
        width={imgW}
        height={imgH}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${clipId})`}
        filter="url(#warmPhoto)"
      />

      {/* Inner hairline photo border */}
      <rect
        x={x + pad}
        y={y + pad}
        width={imgW}
        height={imgH}
        rx="1.2"
        fill="none"
        stroke="#3A3128"
        strokeOpacity="0.16"
        strokeWidth="0.6"
      />

      {/* Translucent Washi / Masking Tape */}
      {tape === 'top' && (
        <rect
          x={cx - 9}
          y={y - 3.2}
          width="18"
          height="6.2"
          rx="0.8"
          fill="#E8DCBE"
          fillOpacity="0.86"
          stroke="#C8B998"
          strokeWidth="0.45"
        />
      )}
      {tape === 'tilt-left' && (
        <rect
          x={x - 3}
          y={y - 1.5}
          width="15"
          height="6"
          rx="0.8"
          transform={`rotate(-30 ${x + 4} ${y + 1.5})`}
          fill="#E8DCBE"
          fillOpacity="0.86"
          stroke="#C8B998"
          strokeWidth="0.45"
        />
      )}
      {tape === 'tilt-right' && (
        <rect
          x={x + w - 12}
          y={y - 1.5}
          width="15"
          height="6"
          rx="0.8"
          transform={`rotate(30 ${x + w - 4} ${y + 1.5})`}
          fill="#E8DCBE"
          fillOpacity="0.86"
          stroke="#C8B998"
          strokeWidth="0.45"
        />
      )}

      {/* Metallic / Wooden Pushpin */}
      {pin && (
        <g>
          <circle cx={cx + 0.9} cy={y + 4.3} r="3.1" fill="#1A1510" fillOpacity="0.22" />
          <circle cx={cx} cy={y + 3.4} r="3.1" fill="#6D5A47" stroke="#3D3126" strokeWidth="0.6" />
          <circle cx={cx - 0.9} cy={y + 2.5} r="1" fill="#BFA992" />
        </g>
      )}
    </g>
  );
}

function BotanicalCluster({ cx, cy, scale = 1 }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {/* Back dark-green leaves */}
      <path d="M -18,4 Q -24,-10 -10,-14 Q -4,-4 -12,6 Z" fill="#3F6B4E" stroke="#2B4232" strokeWidth="0.9" />
      <path d="M 18,4 Q 24,-10 10,-14 Q 4,-4 12,6 Z" fill="#3F6B4E" stroke="#2B4232" strokeWidth="0.9" />
      <path d="M 0,2 Q -8,-18 0,-22 Q 8,-18 0,2 Z" fill="#4A7C59" stroke="#2B4232" strokeWidth="0.9" />

      {/* Mid sage leaves */}
      <path d="M -10,6 Q -18,-6 -6,-12 Q 0,-2 -4,8 Z" fill="#5D916D" stroke="#2B4232" strokeWidth="0.8" />
      <path d="M 10,6 Q 18,-6 6,-12 Q 0,-2 4,8 Z" fill="#5D916D" stroke="#2B4232" strokeWidth="0.8" />
      <path d="M -4,8 Q -4,-8 6,-10 Q 10,0 2,8 Z" fill="#6FA47F" stroke="#2B4232" strokeWidth="0.8" />

      {/* Blossoms */}
      <g transform="translate(-9 -7)">
        <circle cx="-2.2" cy="0" r="2.2" fill="#F6BD60" />
        <circle cx="2.2" cy="0" r="2.2" fill="#F6BD60" />
        <circle cx="0" cy="-2.2" r="2.2" fill="#F6BD60" />
        <circle cx="0" cy="2.2" r="2.2" fill="#F6BD60" />
        <circle cx="0" cy="0" r="1.4" fill="#9C4221" />
      </g>
      <g transform="translate(8 -9)">
        <circle cx="-2" cy="0" r="2" fill="#FAF5EB" />
        <circle cx="2" cy="0" r="2" fill="#FAF5EB" />
        <circle cx="0" cy="-2" r="2" fill="#FAF5EB" />
        <circle cx="0" cy="2" r="2" fill="#FAF5EB" />
        <circle cx="0" cy="0" r="1.3" fill="#E07A5F" />
      </g>
      <g transform="translate(1 -2)">
        <circle cx="-1.8" cy="0" r="1.8" fill="#E07A5F" />
        <circle cx="1.8" cy="0" r="1.8" fill="#E07A5F" />
        <circle cx="0" cy="-1.8" r="1.8" fill="#E07A5F" />
        <circle cx="0" cy="1.8" r="1.8" fill="#E07A5F" />
        <circle cx="0" cy="0" r="1.1" fill="#FAF5EB" />
      </g>
    </g>
  );
}

export default function KolaseTokoUmkm({ className = '' }) {
  const awningCount = 12;
  const awningTopLeft = 72;
  const awningTopRight = 528;
  const awningBotLeft = 42;
  const awningBotRight = 558;
  const awningTopY = 148;
  const awningBotY = 212;

  const leftWingPhotos = [
    { photo: imgBatik, tape: 'top', pin: false },
    { photo: imgSayur, tape: 'none', pin: true },
    { photo: imgKuliner, tape: 'top', pin: false },
    { photo: imgCafe, tape: 'none', pin: true },
    { photo: imgKerupuk, tape: 'top', pin: false },
    { photo: imgGerobak, tape: 'tilt-right', pin: false },
  ];

  const rightWingPhotos = [
    { photo: imgCafe, tape: 'none', pin: true },
    { photo: imgGerobak, tape: 'top', pin: false },
    { photo: imgBatik, tape: 'tilt-left', pin: false },
    { photo: imgSayur, tape: 'none', pin: true },
    { photo: imgKuliner, tape: 'top', pin: false },
    { photo: imgKerupuk, tape: 'none', pin: true },
  ];

  return (
    <div className={`relative w-full max-w-[560px] mx-auto select-none ${className}`}>
      {/* Soft warm-green ambient halo */}
      <div className="pointer-events-none absolute inset-x-10 top-12 bottom-6 rounded-full bg-[#A3D929]/20 blur-3xl" />

      <svg
        viewBox="0 0 600 525"
        className="relative z-10 w-full h-auto overflow-visible"
        role="img"
        aria-label="Kolase Foto Toko Kios dan Cafe UMKM"
      >
        <defs>
          {/* Warm editorial photo filter to lift brightness & soften harsh yellow cast */}
          <filter id="warmPhoto">
            <feColorMatrix
              type="matrix"
              values="1.12 0.04 0.04 0 0.02
                      0.02 1.06 0.04 0 0.01
                      0.02 0.04 1.24 0 0.03
                      0    0    0    1 0"
            />
          </filter>

          <filter id="cardShadow" x="-18%" y="-18%" width="136%" height="140%">
            <feDropShadow dx="0" dy="1.8" stdDeviation="2" floodColor="#231D16" floodOpacity="0.2" />
          </filter>
          <filter id="stickerShadow" x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="0" dy="4" stdDeviation="4.5" floodColor="#231D16" floodOpacity="0.18" />
          </filter>

          {/* Architectural Gradients */}
          <linearGradient id="awningCreamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDFBF7" />
            <stop offset="70%" stopColor="#F5EFE4" />
            <stop offset="100%" stopColor="#E6DCCB" />
          </linearGradient>
          <linearGradient id="awningBlueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#146346" />
            <stop offset="100%" stopColor="#0B3D2B" />
          </linearGradient>
          <linearGradient id="awningCastShadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E1812" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#1E1812" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="recessGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A89A86" />
            <stop offset="100%" stopColor="#CFC3B0" />
          </linearGradient>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E4DBCC" />
            <stop offset="100%" stopColor="#D7CCB9" />
          </linearGradient>

          <clipPath id="roofClip">
            <polygon points="72,148 110,30 490,30 528,148" />
          </clipPath>
          <clipPath id="doorPhotoClip">
            <rect x="306" y="369" width="32" height="36" rx="1.2" />
          </clipPath>
          <clipPath id="lintelPhotoClip">
            <rect x="255" y="254" width="90" height="28" rx="1.2" />
          </clipPath>
          <clipPath id="aFramePhotoClip">
            <polygon points="171,443 203,443 207,481 167,481" />
          </clipPath>
          <clipPath id="leftSideWallClip">
            <polygon points="222,232 246,248 246,472 222,476" />
          </clipPath>
          <clipPath id="rightSideWallClip">
            <polygon points="378,232 354,248 354,472 378,476" />
          </clipPath>
        </defs>

        {/* Ground Shadow */}
        <ellipse cx="300" cy="500" rx="246" ry="13" fill="#231D16" fillOpacity="0.11" />

        {/* ==================== 1. DENSE MANSARD ROOF COLLAGE ==================== */}
        <g filter="url(#stickerShadow)">
          {/* White die-cut border + warm backing */}
          <polygon
            points="72,148 110,30 490,30 528,148"
            fill="#DED4C3"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Densely packed polaroid roof */}
          <g clipPath="url(#roofClip)">
            {/* Back base photo layer so zero empty gaps show */}
            <image href={imgCafe} x="70" y="28" width="160" height="125" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" opacity="0.7" />
            <image href={imgBatik} x="220" y="28" width="160" height="125" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" opacity="0.7" />
            <image href={imgSayur} x="370" y="28" width="160" height="125" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" opacity="0.7" />

            {/* Top Ridge Polaroids */}
            <PolaroidCard id="rt1" x={106} y={24} w={54} h={58} rotate={-10} photo={imgSayur} tape="none" />
            <PolaroidCard id="rt2" x={156} y={22} w={54} h={58} rotate={-5} photo={imgKuliner} tape="top" />
            <PolaroidCard id="rt3" x={210} y={20} w={56} h={56} rotate={-2} photo={imgKerupuk} tape="none" />
            <PolaroidCard id="rt4" x={272} y={20} w={56} h={56} rotate={0} photo={imgCafe} tape="top" />
            <PolaroidCard id="rt5" x={334} y={20} w={56} h={56} rotate={2} photo={imgBatik} tape="none" />
            <PolaroidCard id="rt6" x={390} y={22} w={54} h={58} rotate={5} photo={imgGerobak} tape="top" />
            <PolaroidCard id="rt7" x={440} y={24} w={54} h={58} rotate={10} photo={imgSayur} tape="none" />

            {/* Middle & Lower Roof Polaroids */}
            <PolaroidCard id="rm1" x={76} y={56} w={60} h={68} rotate={-14} photo={imgBatik} tape="top" />
            <PolaroidCard id="rm2" x={132} y={50} w={58} h={64} rotate={-7} photo={imgCafe} tape="none" />
            <PolaroidCard id="rm3" x={410} y={50} w={58} h={64} rotate={7} photo={imgKuliner} tape="none" />
            <PolaroidCard id="rm4" x={464} y={56} w={60} h={68} rotate={14} photo={imgGerobak} tape="top" />

            <PolaroidCard id="rb1" x={74} y={102} w={62} h={52} rotate={-11} photo={imgKerupuk} tape="none" />
            <PolaroidCard id="rb2" x={138} y={100} w={62} h={54} rotate={-4} photo={imgGerobak} tape="top" />
            <PolaroidCard id="rb3" x={202} y={104} w={58} h={50} rotate={-1} photo={imgSayur} tape="none" />
            <PolaroidCard id="rb4" x={340} y={104} w={58} h={50} rotate={1} photo={imgCafe} tape="none" />
            <PolaroidCard id="rb5" x={400} y={100} w={62} h={54} rotate={4} photo={imgBatik} tape="top" />
            <PolaroidCard id="rb6" x={464} y={102} w={62} h={52} rotate={11} photo={imgKuliner} tape="none" />
          </g>

          {/* Soft architectural roof outline */}
          <polygon
            points="72,148 110,30 490,30 528,148"
            fill="none"
            stroke="#4A3F35"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Center Roof Signboard: KIOS & CAFE UMKM */}
          <g filter="url(#cardShadow)">
            <rect
              x="194"
              y="52"
              width="212"
              height="66"
              rx="3.5"
              fill="#FCF9F2"
              stroke="#4A3F35"
              strokeWidth="1.6"
            />
            <rect
              x="200"
              y="58"
              width="200"
              height="54"
              rx="2"
              fill="none"
              stroke="#0F4C36"
              strokeOpacity="0.6"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            <text
              x="300"
              y="84"
              textAnchor="middle"
              fill="#0F4C36"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="20"
              letterSpacing="2"
            >
              BUMI HADE
            </text>
            <text
              x="300"
              y="102"
              textAnchor="middle"
              fill="#F06418"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="6.3"
              letterSpacing="0.7"
            >
              BURUAN SAE • BANK SAMPAH • RUMAH MAGGOT
            </text>

            {/* Signboard corner washi tape & top brass pushpin */}
            <rect
              x="189"
              y="53"
              width="19"
              height="6.5"
              rx="0.8"
              transform="rotate(-34 198 56)"
              fill="#E8DCBE"
              fillOpacity="0.92"
              stroke="#C8B998"
              strokeWidth="0.5"
            />
            <rect
              x="392"
              y="53"
              width="19"
              height="6.5"
              rx="0.8"
              transform="rotate(34 402 56)"
              fill="#E8DCBE"
              fillOpacity="0.92"
              stroke="#C8B998"
              strokeWidth="0.5"
            />
            <circle cx="300" cy="52" r="3.8" fill="#F06418" stroke="#2D2824" strokeWidth="0.9" />
            <circle cx="298.8" cy="50.8" r="1.1" fill="#FED7AA" />
          </g>
        </g>

        {/* ==================== 2. STOREFRONT BODY & WINGS ==================== */}
        <g filter="url(#stickerShadow)">
          {/* Main Building Frame with White Die-Cut Edge */}
          <rect
            x="76"
            y="214"
            width="448"
            height="268"
            rx="2.5"
            fill="url(#wallGrad)"
            stroke="#FFFFFF"
            strokeWidth="5"
          />
          <rect
            x="76"
            y="214"
            width="448"
            height="268"
            rx="2.5"
            fill="none"
            stroke="#4A3F35"
            strokeWidth="1.5"
          />

          {/* Outer Left & Right Architectural Photo Pilasters */}
          <g opacity="0.85">
            <rect x="79" y="226" width="10" height="252" fill="#EFE8DE" stroke="#B8AA96" strokeWidth="0.7" />
            <image href={imgBatik} x="80" y="232" width="8" height="58" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgCafe} x="80" y="295" width="8" height="58" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgKuliner} x="80" y="358" width="8" height="58" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgSayur} x="80" y="421" width="8" height="52" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />

            <rect x="511" y="226" width="10" height="252" fill="#EFE8DE" stroke="#B8AA96" strokeWidth="0.7" />
            <image href={imgGerobak} x="512" y="232" width="8" height="58" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgKerupuk} x="512" y="295" width="8" height="58" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgSayur} x="512" y="358" width="8" height="58" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgBatik} x="512" y="421" width="8" height="52" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
          </g>

          {/* Left & Right Wing Window Bays */}
          <rect
            x="92"
            y="236"
            width="126"
            height="232"
            rx="1.5"
            fill="#CFC3B0"
            stroke="#6E6254"
            strokeWidth="1.1"
          />
          <rect
            x="382"
            y="236"
            width="126"
            height="232"
            rx="1.5"
            fill="#CFC3B0"
            stroke="#6E6254"
            strokeWidth="1.1"
          />

          {/* Left Wing 2x3 Polaroid Grid */}
          {leftWingPhotos.map((item, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const px = 99 + col * 57;
            const py = 245 + row * 72;
            return (
              <PolaroidCard
                key={`lw-${idx}`}
                id={`lw-${idx}`}
                x={px}
                y={py}
                w={54}
                h={66}
                photo={item.photo}
                tape={item.tape}
                pin={item.pin}
              />
            );
          })}

          {/* Right Wing 2x3 Polaroid Grid */}
          {rightWingPhotos.map((item, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const px = 389 + col * 57;
            const py = 245 + row * 72;
            return (
              <PolaroidCard
                key={`rw-${idx}`}
                id={`rw-${idx}`}
                x={px}
                y={py}
                w={54}
                h={66}
                photo={item.photo}
                tape={item.tape}
                pin={item.pin}
              />
            );
          })}

          {/* ==================== CENTER RECESSED ENTRANCE ==================== */}
          <rect x="222" y="232" width="156" height="246" fill="url(#recessGrad)" stroke="#4A3F35" strokeWidth="1.1" />

          {/* 3D Left Angled Side Wall with Photo Strip */}
          <g clipPath="url(#leftSideWallClip)">
            <polygon points="222,232 246,248 246,472 222,476" fill="#C9BCA8" />
            <image href={imgBatik} x="220" y="246" width="28" height="68" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgKuliner} x="220" y="318" width="28" height="72" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgCafe} x="220" y="394" width="28" height="76" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <polygon points="222,232 246,248 246,472 222,476" fill="#231D16" fillOpacity="0.12" />
          </g>
          <polygon points="222,232 246,248 246,472 222,476" fill="none" stroke="#4A3F35" strokeWidth="1.2" />

          {/* 3D Right Angled Side Wall with Photo Strip */}
          <g clipPath="url(#rightSideWallClip)">
            <polygon points="378,232 354,248 354,472 378,476" fill="#C9BCA8" />
            <image href={imgSayur} x="352" y="246" width="28" height="68" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgKerupuk} x="352" y="318" width="28" height="72" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <image href={imgGerobak} x="352" y="394" width="28" height="76" preserveAspectRatio="xMidYMid slice" filter="url(#warmPhoto)" />
            <polygon points="378,232 354,248 354,472 378,476" fill="#231D16" fillOpacity="0.12" />
          </g>
          <polygon points="378,232 354,248 354,472 378,476" fill="none" stroke="#4A3F35" strokeWidth="1.2" />

          {/* Top Lintel Photo Card above Door */}
          <g filter="url(#cardShadow)">
            <rect x="251" y="250" width="98" height="36" rx="2" fill="#FCFBF8" stroke="#6E6254" strokeWidth="1.1" />
            <image
              href={imgKuliner}
              x="255"
              y="254"
              width="90"
              height="28"
              preserveAspectRatio="xMidYMid slice"
              clipPath="url(#lintelPhotoClip)"
              filter="url(#warmPhoto)"
            />
            <rect
              x="291"
              y="246.5"
              width="18"
              height="6"
              rx="0.8"
              fill="#E8DCBE"
              fillOpacity="0.9"
              stroke="#C8B998"
              strokeWidth="0.45"
            />
          </g>

          {/* Classic Paneled Shop Door */}
          <g>
            <rect x="251" y="294" width="98" height="178" fill="#FAF6EE" stroke="#4A3F35" strokeWidth="1.5" />
            <rect x="257" y="300" width="86" height="172" fill="#EFE8DE" stroke="#6E6254" strokeWidth="1.2" />

            {/* Upper Panels */}
            <rect x="264" y="308" width="33" height="52" rx="1.2" fill="#E3DACB" stroke="#7D7162" strokeWidth="0.9" />
            <rect x="303" y="308" width="33" height="52" rx="1.2" fill="#E3DACB" stroke="#7D7162" strokeWidth="0.9" />

            {/* Middle Left Panel & Right Photo Window */}
            <rect x="264" y="367" width="33" height="40" rx="1.2" fill="#E3DACB" stroke="#7D7162" strokeWidth="0.9" />
            <rect x="303" y="367" width="38" height="40" rx="1.2" fill="#FCFBF8" stroke="#7D7162" strokeWidth="0.9" />
            <image
              href={imgCafe}
              x="306"
              y="369"
              width="32"
              height="36"
              preserveAspectRatio="xMidYMid slice"
              clipPath="url(#doorPhotoClip)"
              filter="url(#warmPhoto)"
            />

            {/* Lower Door Panels */}
            <rect x="264" y="424" width="33" height="36" rx="1.2" fill="#E3DACB" stroke="#7D7162" strokeWidth="0.9" />
            <rect x="303" y="424" width="33" height="36" rx="1.2" fill="#E3DACB" stroke="#7D7162" strokeWidth="0.9" />

            {/* Brass Letterbox & Doorknob */}
            <rect x="290" y="413" width="20" height="4.5" rx="1" fill="#C49A45" stroke="#5A451C" strokeWidth="0.7" />
            <circle cx="263.5" cy="390" r="2.5" fill="#C49A45" stroke="#5A451C" strokeWidth="0.7" />

            {/* Hanging BUKA Sign */}
            <g filter="url(#cardShadow)">
              <line x1="300" y1="321" x2="286" y2="334" stroke="#4A3F35" strokeWidth="1.1" />
              <line x1="300" y1="321" x2="314" y2="334" stroke="#4A3F35" strokeWidth="1.1" />
              <circle cx="300" cy="321" r="1.8" fill="#4A3F35" />
              <rect
                x="275"
                y="334"
                width="50"
                height="16"
                rx="3"
                fill="#A3D929"
                stroke="#0F4C36"
                strokeWidth="1.2"
              />
              <text
                x="300"
                y="345"
                textAnchor="middle"
                fill="#0F4C36"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="800"
                fontSize="7.5"
                letterSpacing="1"
              >
                BUKA
              </text>
            </g>
          </g>

          {/* Threshold Step */}
          <rect x="243" y="472" width="114" height="8" rx="1" fill="#0F4C36" stroke="#2D2824" strokeWidth="1.3" />

          {/* Soft Awning Cast Shadow onto Storefront Wall */}
          <rect x="78" y="218" width="444" height="18" fill="url(#awningCastShadow)" />
        </g>

        {/* ==================== 3. 3D SHADED SCALLOPED AWNING ==================== */}
        <g filter="url(#stickerShadow)">
          {Array.from({ length: awningCount }).map((_, i) => {
            const t0 = i / awningCount;
            const t1 = (i + 1) / awningCount;
            const xTop0 = awningTopLeft + (awningTopRight - awningTopLeft) * t0;
            const xTop1 = awningTopLeft + (awningTopRight - awningTopLeft) * t1;
            const xBot0 = awningBotLeft + (awningBotRight - awningBotLeft) * t0;
            const xBot1 = awningBotLeft + (awningBotRight - awningBotLeft) * t1;
            const isPhotoStripe = i % 2 === 0;
            const stripePhoto = PHOTOS[(i / 2) % PHOTOS.length];
            const stripeClipId = `awning-stripe-${i}`;
            const stripeW = xBot1 - xBot0;

            return (
              <g key={`awning-${i}`}>
                <defs>
                  <clipPath id={stripeClipId}>
                    <polygon points={`${xTop0},${awningTopY} ${xTop1},${awningTopY} ${xBot1},${awningBotY} ${xBot0},${awningBotY}`} />
                  </clipPath>
                </defs>

                {isPhotoStripe ? (
                  <>
                    <image
                      href={stripePhoto}
                      x={xBot0 - 4}
                      y={awningTopY}
                      width={stripeW + 8}
                      height={awningBotY - awningTopY}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${stripeClipId})`}
                      filter="url(#warmPhoto)"
                    />
                    {/* Subtle fabric shading over photo stripe */}
                    <polygon
                      points={`${xTop0},${awningTopY} ${xTop1},${awningTopY} ${xBot1},${awningBotY} ${xBot0},${awningBotY}`}
                      fill="#0F4C36"
                      fillOpacity="0.14"
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                  </>
                ) : (
                  <polygon
                    points={`${xTop0},${awningTopY} ${xTop1},${awningTopY} ${xBot1},${awningBotY} ${xBot0},${awningBotY}`}
                    fill="url(#awningCreamGrad)"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                )}

                {/* Scalloped Bottom Valance */}
                <path
                  d={`M ${xBot0},${awningBotY} L ${xBot1},${awningBotY} L ${xBot1},${awningBotY + 11} A ${stripeW / 2} 13 0 0 1 ${xBot0},${awningBotY + 11} Z`}
                  fill={isPhotoStripe ? 'url(#awningBlueGrad)' : 'url(#awningCreamGrad)'}
                  stroke="#4A3F35"
                  strokeWidth="1.1"
                />
              </g>
            );
          })}

          {/* Clean outer awning frame */}
          <polygon
            points={`${awningTopLeft},${awningTopY} ${awningTopRight},${awningTopY} ${awningBotRight},${awningBotY} ${awningBotLeft},${awningBotY}`}
            fill="none"
            stroke="#4A3F35"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>

        {/* ==================== 4. DETAILED FOREGROUND STICKER PROPS ==================== */}
        {/* Bottom-Left 3D Wooden Planter Box with Botanical Foliage */}
        <g filter="url(#stickerShadow)">
          {/* White sticker silhouette */}
          <rect x="42" y="458" width="104" height="32" rx="3" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="6" />
          <BotanicalCluster cx={68} cy={454} scale={0.95} />
          <BotanicalCluster cx={102} cy={452} scale={1.02} />
          <BotanicalCluster cx={128} cy={455} scale={0.85} />

          {/* Wooden Planter Box */}
          <rect x="42" y="458" width="104" height="32" rx="2.5" fill="#DFD3C1" stroke="#4A3F35" strokeWidth="1.4" />
          <rect x="40" y="455" width="108" height="6" rx="1.5" fill="#EDE4D5" stroke="#4A3F35" strokeWidth="1.2" />
          <line x1="42" y1="471" x2="146" y2="471" stroke="#8A7A68" strokeWidth="0.9" />
          <line x1="42" y1="481" x2="146" y2="481" stroke="#8A7A68" strokeWidth="0.9" />
        </g>

        {/* Wooden A-Frame Sidewalk Menu Sign */}
        <g filter="url(#stickerShadow)">
          <polygon
            points="167,430 207,430 217,496 157,496"
            fill="#FAF6EE"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          {/* Back A-frame leg for 3D depth */}
          <polygon points="207,430 214,433 223,493 217,496" fill="#C7B7A3" stroke="#4A3F35" strokeWidth="1.1" />
          <polygon
            points="167,430 207,430 217,496 157,496"
            fill="#FAF6EE"
            stroke="#4A3F35"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <image
            href={imgGerobak}
            x="167"
            y="443"
            width="40"
            height="38"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#aFramePhotoClip)"
            filter="url(#warmPhoto)"
          />
          <polygon points="171,443 203,443 207,481 167,481" fill="none" stroke="#4A3F35" strokeWidth="1" />
          <text
            x="187"
            y="439"
            textAnchor="middle"
            fill="#F06418"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="6.5"
            letterSpacing="0.8"
          >
            MENU
          </text>
        </g>

        {/* Bottom-Right Ceramic Potted Plant */}
        <g filter="url(#stickerShadow)">
          <polygon
            points="381,460 417,460 411,492 387,492"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <BotanicalCluster cx={399} cy={452} scale={1} />
          <polygon
            points="381,460 417,460 411,492 387,492"
            fill="#C9B39B"
            stroke="#4A3F35"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="379" y="456" width="40" height="5" rx="1.5" fill="#DBC7B2" stroke="#4A3F35" strokeWidth="1.2" />
        </g>

        {/* Detailed Vintage Bicycle (Bottom Right) */}
        <g filter="url(#stickerShadow)">
          {/* White die-cut sticker outline */}
          <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <circle cx="450" cy="472" r="24" />
            <circle cx="534" cy="472" r="24" />
            <path d="M 450,472 L 486,472 L 516,442 L 474,442 Z" />
            <path d="M 486,472 L 470,432 M 462,432 L 478,432" />
            <path d="M 534,472 L 514,425 L 526,421" />
            <rect x="524" y="427" width="22" height="16" rx="2" />
          </g>

          {/* Tires & Rims */}
          <circle cx="450" cy="472" r="24" fill="none" stroke="#3D3126" strokeWidth="3" />
          <circle cx="450" cy="472" r="19.5" fill="none" stroke="#9E8E7D" strokeWidth="0.9" />
          <circle cx="534" cy="472" r="24" fill="none" stroke="#3D3126" strokeWidth="3" />
          <circle cx="534" cy="472" r="19.5" fill="none" stroke="#9E8E7D" strokeWidth="0.9" />

          {/* Spokes */}
          <g stroke="#9E8E7D" strokeWidth="0.75">
            <line x1="450" y1="448" x2="450" y2="496" />
            <line x1="426" y1="472" x2="474" y2="472" />
            <line x1="433" y1="455" x2="467" y2="489" />
            <line x1="467" y1="455" x2="433" y2="489" />
            <line x1="534" y1="448" x2="534" y2="496" />
            <line x1="510" y1="472" x2="558" y2="472" />
            <line x1="517" y1="455" x2="551" y2="489" />
            <line x1="551" y1="455" x2="517" y2="489" />
          </g>

          {/* Bicycle Frame */}
          <path
            d="M 450,472 L 486,472 L 516,442 L 474,442 Z"
            fill="none"
            stroke="#0F4C36"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="486" y1="472" x2="470" y2="432" stroke="#0F4C36" strokeWidth="2.8" strokeLinecap="round" />
          {/* Leather Saddle */}
          <path d="M 461,431 Q 470,428 479,432" fill="none" stroke="#5A3E2B" strokeWidth="4" strokeLinecap="round" />
          {/* Fork & Handlebar */}
          <line x1="534" y1="472" x2="514" y2="425" stroke="#0F4C36" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M 514,425 L 525,420" fill="none" stroke="#5A3E2B" strokeWidth="3.2" strokeLinecap="round" />
          {/* Chainring & Pedals */}
          <circle cx="486" cy="472" r="5" fill="#FAF6EE" stroke="#3D3126" strokeWidth="1.8" />
          <circle cx="450" cy="472" r="2.2" fill="#3D3126" />
          <circle cx="534" cy="472" r="2.2" fill="#3D3126" />

          {/* Front Wicker Basket with Botanicals */}
          <BotanicalCluster cx={535} cy={425} scale={0.55} />
          <rect
            x="524"
            y="427"
            width="22"
            height="16"
            rx="2"
            fill="#C7B299"
            stroke="#4A3F35"
            strokeWidth="1.3"
          />
          <line x1="524" y1="433" x2="546" y2="433" stroke="#7A6A58" strokeWidth="0.9" />
          <line x1="524" y1="438" x2="546" y2="438" stroke="#7A6A58" strokeWidth="0.9" />
        </g>
      </svg>
    </div>
  );
}
