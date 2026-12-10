import { useEffect, useId, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import g1Bg from '../assets/g1.jpg';

const SPRING_POISE = {
  type: 'spring',
  stiffness: 230,
  damping: 20,
  mass: 0.9,
};

const LIMB_TRANSITION = {
  type: 'spring',
  stiffness: 230,
  damping: 21,
};

const MOUTH_PATHS = {
  signup: 'M 192 210 Q 204 218 216 209',
  signin: 'M 191 209 Q 204 219 217 209',
  recovery: 'M 195 212 Q 204 209 213 212',
  shy: 'M 197 212 Q 204 216 211 212',
};

const ARM_CONFIG = {
  signin: {
    leftPath: 'M 149 188 C 122 190, 118 212, 138 224',
    rightPath: 'M 277 206 C 306 210, 322 200, 326 172',
    leftHand: { x: 138, y: 224, rotate: 112, flip: true, pose: 'hip' },
    rightHand: { x: 326, y: 172, rotate: 14, flip: false, pose: 'open' },
  },
  signup: {
    leftPath: 'M 149 188 C 122 184, 112 168, 112 146',
    rightPath: 'M 277 206 C 302 210, 304 226, 280 232',
    leftHand: { x: 112, y: 146, rotate: -14, flip: true, pose: 'open' },
    rightHand: { x: 280, y: 232, rotate: -115, flip: false, pose: 'hip' },
  },
  recovery: {
    leftPath: 'M 149 188 C 122 190, 118 212, 138 224',
    rightPath: 'M 277 206 C 302 226, 260 236, 216 224',
    leftHand: { x: 138, y: 224, rotate: 112, flip: true, pose: 'hip' },
    rightHand: { x: 216, y: 224, rotate: -78, flip: false, pose: 'hip' },
  },
  coverEyes: {
    leftPath: 'M 149 188 C 124 176, 136 162, 182 185',
    rightPath: 'M 277 202 C 302 180, 274 162, 220 187',
    leftHand: { x: 182, y: 185, rotate: 96, flip: true, pose: 'open' },
    rightHand: { x: 220, y: 187, rotate: -94, flip: false, pose: 'open' },
  },
  peekEyes: {
    leftPath: 'M 149 188 C 124 176, 136 162, 182 185',
    rightPath: 'M 277 206 C 302 210, 304 226, 280 232',
    leftHand: { x: 182, y: 185, rotate: 96, flip: true, pose: 'open' },
    rightHand: { x: 280, y: 232, rotate: -115, flip: false, pose: 'hip' },
  },
};

// Indonesian Rupiah notes stacked in clean 3/4 corporate perspective
const STACKED_RUPIAH = [
  {
    value: '50',
    x1: 184,
    y1: 108,
    x2: 268,
    y2: 115,
    bottomY: 158,
    fill: '#4B8EDB',
    inner: '#90C2F7',
    strokeDark: '#235591',
    bobDelay: 0.3,
  },
  {
    value: '10',
    x1: 175,
    y1: 117,
    x2: 262,
    y2: 124,
    bottomY: 160,
    fill: '#9763D6',
    inner: '#CBB0F2',
    strokeDark: '#592B94',
    bobDelay: 0.2,
  },
  {
    value: '100',
    x1: 166,
    y1: 126,
    x2: 255,
    y2: 134,
    bottomY: 162,
    fill: '#DF6E89',
    inner: '#F5B5C5',
    strokeDark: '#9A2E4B',
    bobDelay: 0.1,
  },
  {
    value: '20',
    x1: 157,
    y1: 135,
    x2: 248,
    y2: 143,
    bottomY: 166,
    fill: '#7BB857',
    inner: '#B7DF9B',
    strokeDark: '#417324',
    bobDelay: 0,
    isFront: true,
  },
];

// Articulated open waving hand (thumb + 3 clean tapered fingers)
const OPEN_HAND_PATH =
  'M -4 6 C -6.5 4.5, -10.5 0, -10.5 -3.8 C -10.5 -5.8, -8.5 -6.5, -6.8 -4.8 L -4.6 -2 L -5.2 -10.5 C -5.3 -12.4, -3.1 -13.2, -2.2 -11.4 L -1.2 -5.5 L -0.4 -12.6 C -0.2 -14.6, 2.2 -14.6, 2.5 -12.6 L 2.8 -5.5 L 4.6 -11 C 5.3 -12.8, 7.6 -12, 7.2 -9.8 L 5.6 -2.2 C 6.8 -3.8, 8.6 -3.2, 8.4 -0.8 C 8.2 3, 6 5.5, 4 6 Z';

// Clean rounded fist / hand-on-hip silhouette
const HIP_HAND_PATH =
  'M -4 5.5 C -6.5 4.5, -8 1.5, -7.2 -2 C -6.5 -5.2, -3.5 -6.8, 0 -6.8 C 4 -6.8, 7 -4.5, 7 -1 C 7 2.8, 5.2 5.2, 4 5.5 Z';

function ArticulatedHand({ x, y, rotate = 0, flip = false, pose = 'open', isOutline = false }) {
  const d = pose === 'hip' ? HIP_HAND_PATH : OPEN_HAND_PATH;
  return (
    <motion.g
      initial={false}
      animate={{ x, y, rotate }}
      transition={LIMB_TRANSITION}
      style={{ transformOrigin: '0px 0px' }}
    >
      <g transform={flip ? 'scale(-1, 1)' : undefined}>
        {isOutline ? (
          <path
            d={d}
            fill="#111111"
            stroke="#111111"
            strokeWidth="4.8"
            strokeLinejoin="round"
          />
        ) : (
          <path d={d} fill="#964C22" />
        )}
      </g>
    </motion.g>
  );
}

function TiltedGoldCoin({ cx, cy, scale = 1, tilt = -22, delay = 0 }) {
  return (
    <motion.g
      animate={{ y: [0, -3.5, 0] }}
      transition={{ repeat: Infinity, duration: 2.8, delay, ease: 'easeInOut' }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    >
      <g transform={`translate(${cx}, ${cy}) rotate(${tilt}) scale(${scale})`}>
        {/* Coin 3D depth rim */}
        <ellipse
          cx="2.8"
          cy="2"
          rx="11"
          ry="13.5"
          fill="#C27D08"
          stroke="#111111"
          strokeWidth="2.2"
        />
        {/* Bright gold coin face */}
        <ellipse
          cx="0"
          cy="0"
          rx="11"
          ry="13.5"
          fill="#1664B0"
          stroke="#111111"
          strokeWidth="2.2"
        />
        {/* Inner milled rim */}
        <ellipse
          cx="0"
          cy="0"
          rx="7.5"
          ry="9.6"
          fill="none"
          stroke="#B57206"
          strokeWidth="1.3"
        />
        {/* Crisp vertical shine & center emblem */}
        <path
          d="M 0 -4.8 V 4.8"
          stroke="#9E5E04"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M -5 -7.5 C -6.5 -4, -6.5 1, -5 4.5"
          fill="none"
          stroke="#E4EEF8"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
      </g>
    </motion.g>
  );
}

function CartoonEye({ cx, cy, clipId, pupilX, pupilY, isClosed }) {
  return (
    <g>
      {!isClosed ? (
        <g>
          <ellipse
            cx={cx}
            cy={cy}
            rx="8.8"
            ry="10.6"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.3"
          />
          <g clipPath={`url(#${clipId})`}>
            <motion.g style={{ x: pupilX, y: pupilY }}>
              <circle cx={cx} cy={cy + 0.4} r="5" fill="#111111" />
              <circle cx={cx - 1.8} cy={cy - 2} r="1.8" fill="#FFFFFF" />
            </motion.g>
          </g>
        </g>
      ) : (
        <path
          d={`M ${cx - 8} ${cy + 1} Q ${cx} ${cy + 7.5} ${cx + 8} ${cy + 1}`}
          fill="none"
          stroke="#111111"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

export default function DigiMascot({
  state = 'signup',
  isPasswordFocused = false,
  showPassword = false,
  showCurvedHeader = true,
}) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef(null);
  const isPasswordFocusedRef = useRef(isPasswordFocused);
  isPasswordFocusedRef.current = isPasswordFocused;

  const [isBlinking, setIsBlinking] = useState(false);

  const safeState = ['signup', 'signin', 'recovery'].includes(state) ? state : 'signup';

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pupilX = useSpring(rawX, { stiffness: 230, damping: 22 });
  const pupilY = useSpring(rawY, { stiffness: 230, damping: 22 });

  useEffect(() => {
    let timeoutId;
    const intervalId = setInterval(() => {
      if (!isPasswordFocusedRef.current) {
        setIsBlinking(true);
        timeoutId = setTimeout(() => setIsBlinking(false), 130);
      }
    }, 4500);

    return () => {
      clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isPasswordFocusedRef.current) return;
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height * 0.58;

      const dx = (e.clientX - centerX) / (window.innerWidth * 0.35);
      const dy = (e.clientY - centerY) / (window.innerHeight * 0.35);

      rawX.set(Math.max(-2.6, Math.min(2.6, dx * 2.6)));
      rawY.set(Math.max(-2.6, Math.min(2.6, dy * 2.6)));
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [rawX, rawY]);

  useEffect(() => {
    if (isPasswordFocused && !showPassword) {
      rawX.set(0);
      rawY.set(0);
    } else if (isPasswordFocused && showPassword) {
      rawX.set(-1);
      rawY.set(2.4);
    } else if (safeState === 'recovery') {
      rawX.set(1.5);
      rawY.set(-1.5);
    } else {
      rawX.set(0);
      rawY.set(0);
    }
  }, [isPasswordFocused, showPassword, safeState, rawX, rawY]);

  const hideBothEyes = isPasswordFocused && !showPassword;
  const peekRightEye = isPasswordFocused && showPassword;
  const isSigninActive = safeState === 'signin' && !isPasswordFocused;

  const armPoseKey = hideBothEyes
    ? 'coverEyes'
    : peekRightEye
      ? 'peekEyes'
      : safeState;

  const arms = ARM_CONFIG[armPoseKey];
  const leftArmInFront = hideBothEyes || peekRightEye;
  const rightArmInFront = hideBothEyes || (safeState === 'recovery' && !isPasswordFocused);

  const mouthKey = hideBothEyes ? 'shy' : safeState;
  const headerGradId = `warmHeaderGrad-${uid}`;
  const headerClipId = `warmHeaderClip-${uid}`;
  const dotPatternId = `warmDotPattern-${uid}`;
  const frontClipId = `walletFrontClip-${uid}`;
  const leftEyeClipId = `digiEyeLeft-${uid}`;
  const rightEyeClipId = `digiEyeRight-${uid}`;

  const renderArm = (side) => {
    const pathD = side === 'left' ? arms.leftPath : arms.rightPath;
    const hand = side === 'left' ? arms.leftHand : arms.rightHand;
    const waveOrigin = side === 'left' ? '149px 188px' : '277px 206px';
    const isWaving =
      !isPasswordFocused &&
      ((side === 'right' && safeState === 'signin') ||
        (side === 'left' && safeState === 'signup'));

    return (
      <motion.g
        key={`arm-${side}`}
        initial={false}
        style={{ transformOrigin: waveOrigin }}
        animate={isWaving ? { rotate: side === 'right' ? [-4, 5, -4] : [-5, 4, -5] } : { rotate: 0 }}
        transition={
          isWaving ? { repeat: Infinity, duration: 2.5, ease: 'easeInOut' } : LIMB_TRANSITION
        }
      >
        {/* Crisp seamless espresso ink outline */}
        <motion.path
          initial={false}
          d={pathD}
          fill="none"
          stroke="#111111"
          strokeWidth="12.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ d: pathD }}
          transition={LIMB_TRANSITION}
        />
        <ArticulatedHand
          x={hand.x}
          y={hand.y}
          rotate={hand.rotate}
          flip={hand.flip}
          pose={hand.pose}
          isOutline
        />

        {/* Saddle leather inner arm & hand fill */}
        <motion.path
          initial={false}
          d={pathD}
          fill="none"
          stroke="#964C22"
          strokeWidth="7.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ d: pathD }}
          transition={LIMB_TRANSITION}
        />
        <ArticulatedHand
          x={hand.x}
          y={hand.y}
          rotate={hand.rotate}
          flip={hand.flip}
          pose={hand.pose}
        />
      </motion.g>
    );
  };

  // Executive 3/4 Wallet Paths
  const headerPath = 'M 0 0 H 420 V 154 Q 210 202 0 154 Z';
  const walletBackPath =
    'M 152 146 L 170 135 L 270 143 C 277 144, 281 149, 281 156 L 281 223 C 281 230, 276 235, 269 237 L 248 242 L 152 146 Z';
  const walletFrontPath =
    'M 157 147 L 249 155 C 256 156, 260 161, 260 168 L 260 231 C 260 238, 255 242, 248 241 L 156 233 C 149 232, 145 227, 145 220 L 145 158 C 145 150, 150 146, 157 147 Z';
  const claspPath =
    'M 244 187 L 282 180 C 288 179, 292 184, 292 190 C 292 197, 288 202, 282 203 L 244 208 C 236 209, 232 204, 232 198 C 232 191, 236 188, 244 187 Z';

  return (
    <div ref={containerRef} className="relative w-full select-none overflow-visible">
      <svg
        viewBox="0 0 420 314"
        className="w-full h-auto block overflow-visible"
        aria-label={`Maskot Dompet SAKUBUMI profesional dengan uang Rupiah 100, 50, 20, 10 dalam mode ${safeState}`}
        role="img"
      >
        <defs>
          <linearGradient id={headerGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E4EEF8" />
            <stop offset="100%" stopColor="#F5DCBA" />
          </linearGradient>

          <pattern
            id={dotPatternId}
            width="18"
            height="18"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="9" cy="9" r="1.05" fill="#C99B62" opacity="0.34" />
          </pattern>

          <clipPath id={headerClipId}>
            <path d={headerPath} />
          </clipPath>

          <clipPath id={frontClipId}>
            <path d={walletFrontPath} />
          </clipPath>

          <clipPath id={leftEyeClipId}>
            <ellipse cx="188" cy="186" rx="8.2" ry="9.8" />
          </clipPath>

          <clipPath id={rightEyeClipId}>
            <ellipse cx="215" cy="188" rx="8.2" ry="9.8" />
          </clipPath>
        </defs>

        {/* Clean plain light cream canvas matching the auth form */}
        <rect x="0" y="0" width="420" height="314" fill="#FAF7E8" />

        {/* Warm Textured Curved Header Backdrop with g1.png */}
        {showCurvedHeader && (
          <g clipPath={`url(#${headerClipId})`}>
            <image
              href={g1Bg}
              x="0"
              y="0"
              width="420"
              height="205"
              preserveAspectRatio="xMidYMid slice"
            />
            <rect x="0" y="0" width="420" height="205" fill="#0F4C36" opacity="0.65" />

            {/* Subtle warm marigold ribbon band above the bottom curve */}
            <path
              d="M 0 144 Q 210 192 420 144 L 420 156 Q 210 204 0 156 Z"
              fill="#F06418"
              opacity="0.32"
            />

            {/* Tasteful monochrome UMKM finance line-art motifs on flanks */}
            <g
              fill="none"
              stroke="#FAF7E8"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.28"
            >
              {/* Top-left: Nota / Receipt */}
              <g transform="translate(26, 26) rotate(-10)">
                <path d="M 0 2 Q 0 0 2 0 H 26 Q 28 0 28 2 V 34 L 23 30 L 18 34 L 14 30 L 9 34 L 5 30 L 0 34 Z" />
                <line x1="6" y1="9" x2="22" y2="9" />
                <line x1="6" y1="15" x2="19" y2="15" />
                <line x1="6" y1="21" x2="15" y2="21" />
              </g>

              {/* Mid-left: Rupiah Coin Badge */}
              <g transform="translate(46, 110) rotate(8)">
                <circle cx="0" cy="0" r="14" />
                <circle cx="0" cy="0" r="10" strokeDasharray="3 2.5" opacity="0.7" />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="#E4EEF8"
                  stroke="none"
                  style={{
                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                    fontSize: '9.5px',
                    fontWeight: 800,
                  }}
                >
                  Rp
                </text>
              </g>

              {/* Top-right: Buku Kas / Ledger */}
              <g transform="translate(362, 26) rotate(9)">
                <rect x="0" y="0" width="28" height="32" rx="3.5" />
                <line x1="6" y1="0" x2="6" y2="32" />
                <line x1="11" y1="10" x2="23" y2="10" />
                <line x1="11" y1="16" x2="21" y2="16" />
                <line x1="11" y1="22" x2="19" y2="22" />
              </g>

              {/* Mid-right: Mini Profit Card */}
              <g transform="translate(358, 98) rotate(-8)">
                <rect x="0" y="0" width="32" height="24" rx="4" />
                <path d="M 5 17 L 12 11 L 17 14 L 26 6" />
                <path d="M 21 6 H 26 V 11" />
              </g>
            </g>
          </g>
        )}

        {/* Crisp Curved Accent Border */}
        {showCurvedHeader && (
          <path
            d="M 0 154 Q 210 202 420 154"
            fill="none"
            stroke="#F06418"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* Minimal Clean Wordmark & Subtitle */}
        <text
          x="210"
          y="48"
          textAnchor="middle"
          fill={showCurvedHeader ? '#FAF7E8' : '#0F4C36'}
          style={{
            fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
            fontSize: '36px',
            fontWeight: 800,
            letterSpacing: '-0.03em',
          }}
        >
          SAKUBUMI
        </text>
        <rect x="197" y="56" width="26" height="3" rx="1.5" fill="#F06418" />
        <text
          x="210"
          y="75"
          textAnchor="middle"
          fill={showCurvedHeader ? '#FAF7E8' : '#436152'}
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '12px',
            fontWeight: 600,
          }}
        >
          Manajemen Kas &amp; Keuangan
        </text>
        <text
          x="210"
          y="91"
          textAnchor="middle"
          fill={showCurvedHeader ? '#FAF7E8' : '#577364'}
          opacity={showCurvedHeader ? '0.85' : '1'}
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '11.5px',
            fontWeight: 500,
          }}
        >
          UMKM yang Rapi &amp; Aman
        </text>

        {/* Ground Shadow */}
        <ellipse cx="206" cy="294" rx="56" ry="6.5" fill="#111111" opacity="0.12" />

        {/* Subtle 3D Tilted Gold Coins Framing Mascot */}
        <TiltedGoldCoin cx={62} cy={156} scale={0.95} tilt={-28} delay={0} />
        <TiltedGoldCoin cx={352} cy={238} scale={0.92} tilt={24} delay={0.45} />

        {/* Poised Animated Corporate Wallet Mascot */}
        <motion.g
          key={safeState}
          initial={false}
          animate={
            !isPasswordFocused
              ? { y: [0, -2, 0] }
              : { y: 0 }
          }
          transition={
            !isPasswordFocused
              ? { repeat: Infinity, duration: 3.2, ease: 'easeInOut' }
              : SPRING_POISE
          }
        >
          {/* Sleek thinking question badge in recovery mode */}
          {safeState === 'recovery' && !isPasswordFocused && (
            <motion.g
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: [0, -3, 0], scale: 1 }}
              transition={{
                opacity: { duration: 0.25 },
                scale: { duration: 0.25 },
                y: { repeat: Infinity, duration: 2.6, ease: 'easeInOut' },
              }}
              style={{ transformOrigin: '314px 116px' }}
            >
              <circle cx="290" cy="142" r="3" fill="#EFE8DE" stroke="#111111" strokeWidth="2" />
              <circle cx="299" cy="132" r="4.5" fill="#EFE8DE" stroke="#111111" strokeWidth="2" />
              <circle cx="314" cy="116" r="13" fill="#F06418" stroke="#0F4C36" strokeWidth="2.4" />
              <text
                x="314"
                y="121.5"
                textAnchor="middle"
                fill="#111111"
                style={{
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontSize: '15px',
                  fontWeight: 800,
                }}
              >
                ?
              </text>
            </motion.g>
          )}

          {/* Background arms */}
          {!leftArmInFront && renderArm('left')}
          {!rightArmInFront && renderArm('right')}

          {/* Straight, Confident Standing Legs & Loafers */}
          <g>
            {/* Left Standing Leg + Shoe */}
            <path
              d="M 188 232 L 188 286 C 188 290, 185 292, 180 292 L 164 292 C 158 292, 155 289, 156 285 C 157 281, 163 279, 175 279 L 175 231 Z"
              fill="#964C22"
              stroke="#111111"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M 179 235 V 278"
              fill="none"
              stroke="#B86635"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.7"
            />

            {/* Right Standing Leg + Shoe */}
            <path
              d="M 220 235 L 220 288 C 220 292, 223 294, 228 294 L 244 294 C 250 294, 253 291, 252 287 C 251 283, 245 281, 233 281 L 233 236 Z"
              fill="#964C22"
              stroke="#111111"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M 224 238 V 280"
              fill="none"
              stroke="#B86635"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>

          {/* Back Leather Cover & Accordion Side Fold (3/4 Depth) */}
          <g>
            <path
              d={walletBackPath}
              fill="#6E3210"
              stroke="#111111"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M 262 146 L 270 145 L 270 233 L 262 235 Z" fill="#853E16" />
            <path
              d="M 269 148 L 269 232"
              fill="none"
              stroke="#111111"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            {/* Inner pocket recess */}
            <path
              d="M 152 148 L 170 136 L 268 144 L 253 156 Z"
              fill="#411C07"
              stroke="#111111"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>

          {/* Stacked Indonesian Rupiah Banknotes (50, 10, 100, 20) */}
          <g>
            {STACKED_RUPIAH.map((bill) => {
              const billPath = `M ${bill.x1} ${bill.y1 + 2.5} Q ${bill.x1} ${bill.y1} ${bill.x1 + 3.5} ${bill.y1} L ${bill.x2 - 3.5} ${bill.y2} Q ${bill.x2} ${bill.y2} ${bill.x2} ${bill.y2 + 3.5} L ${bill.x2} ${bill.bottomY} L ${bill.x1} ${bill.bottomY} Z`;
              const innerPath = `M ${bill.x1 + 4.5} ${bill.y1 + 4} L ${bill.x2 - 4.5} ${bill.y2 + 4} L ${bill.x2 - 4.5} ${bill.bottomY - 4} L ${bill.x1 + 4.5} ${bill.bottomY - 4} Z`;

              return (
                <motion.g
                  key={bill.value}
                  animate={!isPasswordFocused ? { y: [0, -1, 0] } : { y: 0 }}
                  transition={
                    !isPasswordFocused
                      ? {
                          repeat: Infinity,
                          duration: 2.8,
                          delay: bill.bobDelay,
                          ease: 'easeInOut',
                        }
                      : { duration: 0.2 }
                  }
                >
                  <path
                    d={billPath}
                    fill={bill.fill}
                    stroke="#111111"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d={innerPath}
                    fill="none"
                    stroke={bill.inner}
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                  <text
                    x={bill.x1 + 9}
                    y={bill.y1 + 9.5}
                    fill="#FFFFFF"
                    stroke={bill.strokeDark}
                    strokeWidth="1.6"
                    paintOrder="stroke"
                    style={{
                      fontFamily: '"Plus Jakarta Sans", sans-serif',
                      fontSize: bill.value === '100' ? '7.5px' : '8px',
                      fontWeight: 800,
                      letterSpacing: '-0.2px',
                    }}
                  >
                    {bill.value}
                  </text>
                  {bill.isFront && (
                    <g>
                      <ellipse
                        cx="202"
                        cy="152"
                        rx="8.5"
                        ry="5.5"
                        fill={bill.strokeDark}
                        opacity="0.28"
                      />
                      <text
                        x="235"
                        y="151"
                        fill="#FFFFFF"
                        stroke={bill.strokeDark}
                        strokeWidth="1.5"
                        paintOrder="stroke"
                        style={{
                          fontFamily: '"Plus Jakarta Sans", sans-serif',
                          fontSize: '7px',
                          fontWeight: 800,
                        }}
                      >
                        Rp
                      </text>
                    </g>
                  )}
                </motion.g>
              );
            })}
          </g>

          {/* Front Saddle-Leather Wallet Panel */}
          <path d={walletFrontPath} fill="#964C22" />

          {/* Refined Cel-Shading & Soft Leather Rim Highlights */}
          <g clipPath={`url(#${frontClipId})`}>
            <path
              d="M 145 147 L 260 156 L 260 165 Q 202 159 145 156 Z"
              fill="#B3612F"
              opacity="0.65"
            />
            <path
              d="M 244 155 L 262 155 L 262 243 L 222 241 C 246 235, 249 200, 244 155 Z"
              fill="#7A3A15"
              opacity="0.52"
            />
            <path
              d="M 145 224 Q 202 230 260 232 L 260 242 L 145 234 Z"
              fill="#7A3A15"
              opacity="0.35"
            />
          </g>

          {/* Fine Saddle-Leather Stitching */}
          <path
            d="M 153 153 L 250 161"
            fill="none"
            stroke="#4F2109"
            strokeWidth="1.4"
            strokeDasharray="3.8 3.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 153 227 L 250 235"
            fill="none"
            stroke="#4F2109"
            strokeWidth="1.4"
            strokeDasharray="3.8 3.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 150 158 V 224"
            fill="none"
            stroke="#4F2109"
            strokeWidth="1.3"
            strokeDasharray="3.8 3.2"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Subtle bevel highlight along upper-left edge */}
          <path
            d="M 150 162 L 150 182"
            fill="none"
            stroke="#C77845"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* Crisp 2.5px Ink Outline for Wallet Body */}
          <path
            d={walletFrontPath}
            fill="none"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Right-side Magnetic Clasp Strap + Brushed Gold Snap Button */}
          <g>
            <path
              d="M 235 194 L 260 191 L 260 208 L 237 211 Z"
              fill="#4E2109"
              opacity="0.3"
            />
            <path
              d={claspPath}
              fill="#8B431B"
              stroke="#111111"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M 244 191 L 281 185"
              fill="none"
              stroke="#4F2109"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              strokeLinecap="round"
              opacity="0.68"
            />
            <circle
              cx="246"
              cy="198.5"
              r="5.6"
              fill="#1664B0"
              stroke="#111111"
              strokeWidth="2"
            />
            <circle cx="244.4" cy="196.8" r="1.4" fill="#E4EEF8" />
          </g>

          {/* Soft Executive Cheek Shading */}
          <ellipse cx="171" cy="200" rx="6" ry="3.2" fill="#D21624" opacity="0.45" />
          <ellipse cx="229" cy="202" rx="6" ry="3.2" fill="#D21624" opacity="0.45" />

          {/* Poised Expressive Eyebrows */}
          <motion.path
            initial={false}
            animate={{
              d:
                safeState === 'recovery' && !isPasswordFocused
                  ? 'M 181 171 Q 188 167 195 171'
                  : hideBothEyes
                    ? 'M 181 173 Q 188 171 195 174'
                    : isSigninActive
                      ? 'M 181 171 Q 188 167 195 171'
                      : 'M 181 172 Q 188 168 195 172',
            }}
            fill="none"
            stroke="#111111"
            strokeWidth="2.3"
            strokeLinecap="round"
            transition={LIMB_TRANSITION}
          />
          <motion.path
            initial={false}
            animate={{
              d:
                safeState === 'recovery' && !isPasswordFocused
                  ? 'M 208 174 Q 215 171 222 168'
                  : hideBothEyes
                    ? 'M 208 175 Q 215 172 222 174'
                    : isSigninActive
                      ? 'M 208 172 Q 215 168 222 172'
                      : 'M 208 173 Q 215 169 222 173',
            }}
            fill="none"
            stroke="#111111"
            strokeWidth="2.3"
            strokeLinecap="round"
            transition={LIMB_TRANSITION}
          />

          {/* Refined Confident Cartoon Eyes */}
          <CartoonEye
            cx={188}
            cy={186}
            clipId={leftEyeClipId}
            pupilX={pupilX}
            pupilY={pupilY}
            isClosed={hideBothEyes || peekRightEye || isBlinking}
          />
          <CartoonEye
            cx={215}
            cy={188}
            clipId={rightEyeClipId}
            pupilX={pupilX}
            pupilY={pupilY}
            isClosed={hideBothEyes || isBlinking}
          />

          {/* Confident Poised Smile */}
          <motion.path
            initial={false}
            d={MOUTH_PATHS[mouthKey]}
            fill="none"
            stroke="#111111"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ d: MOUTH_PATHS[mouthKey] }}
            transition={LIMB_TRANSITION}
          />

          {/* Foreground arms (covering eyes, peeking, or thinking) */}
          {leftArmInFront && renderArm('left')}
          {rightArmInFront && renderArm('right')}
        </motion.g>
      </svg>
    </div>
  );
}
