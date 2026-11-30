import { useEffect, useId, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const SPRING_BOUNCE = {
  type: 'spring',
  stiffness: 250,
  damping: 16,
  mass: 0.9,
};

const LIMB_TRANSITION = {
  type: 'spring',
  stiffness: 240,
  damping: 19,
};

const MOUTH_PATHS = {
  signup: 'M 186 213 Q 197 224 208 214',
  signin: 'M 185 212 Q 197 214 209 213 C 209 225, 185 224, 185 212 Z',
  recovery: 'M 187 216 Q 193 211 198 216 Q 203 221 209 215',
  shy: 'M 189 216 Q 193 220 197 216 Q 201 220 205 216',
};

const ARM_CONFIG = {
  signup: {
    leftPath: 'M 145 198 Q 116 190 106 164',
    rightPath: 'M 279 212 Q 298 218 296 236',
    leftHand: { x: 106, y: 164, rotate: -20, flip: true },
    rightHand: { x: 296, y: 236, rotate: 184, flip: false },
  },
  signin: {
    leftPath: 'M 145 196 Q 114 180 105 150',
    rightPath: 'M 279 212 Q 312 208 322 176',
    leftHand: { x: 105, y: 150, rotate: -18, flip: true },
    rightHand: { x: 322, y: 176, rotate: 18, flip: false },
  },
  recovery: {
    leftPath: 'M 145 202 Q 124 216 134 232',
    rightPath: 'M 279 212 Q 302 226 234 222',
    leftHand: { x: 134, y: 232, rotate: 148, flip: true },
    rightHand: { x: 234, y: 222, rotate: -98, flip: false },
  },
  coverEyes: {
    leftPath: 'M 145 198 Q 122 172 178 190',
    rightPath: 'M 279 206 Q 302 172 216 193',
    leftHand: { x: 178, y: 190, rotate: 104, flip: true },
    rightHand: { x: 216, y: 193, rotate: -102, flip: false },
  },
  peekEyes: {
    leftPath: 'M 145 198 Q 122 172 178 190',
    rightPath: 'M 279 212 Q 298 218 296 236',
    leftHand: { x: 178, y: 190, rotate: 104, flip: true },
    rightHand: { x: 296, y: 236, rotate: 184, flip: false },
  },
};

// Authentic Indonesian Rupiah denominations stacked in 3/4 perspective inside the wallet
const STACKED_RUPIAH = [
  {
    value: '50',
    x1: 184,
    y1: 114,
    x2: 266,
    y2: 121,
    bottomY: 164,
    fill: '#4C93E8',
    inner: '#89BDF6',
    strokeDark: '#23599E',
    bobDelay: 0.3,
  },
  {
    value: '10',
    x1: 175,
    y1: 123,
    x2: 260,
    y2: 130,
    bottomY: 166,
    fill: '#A267E8',
    inner: '#CEADFA',
    strokeDark: '#5F2CA3',
    bobDelay: 0.2,
  },
  {
    value: '100',
    x1: 166,
    y1: 132,
    x2: 254,
    y2: 140,
    bottomY: 168,
    fill: '#F17291',
    inner: '#FBB3C4',
    strokeDark: '#A82F50',
    bobDelay: 0.1,
  },
  {
    value: '20',
    x1: 157,
    y1: 141,
    x2: 247,
    y2: 149,
    bottomY: 172,
    fill: '#90CE54',
    inner: '#C2E896',
    strokeDark: '#4D8722',
    bobDelay: 0,
    isFront: true,
  },
];

const HAND_PAW_PATH =
  'M -4.2 5 C -7.5 3.5, -9.5 -0.8, -7.6 -4.2 C -6.2 -6.8, -3.2 -6.2, -2.2 -4.2 C -2.4 -9.5, 2.2 -11, 5.8 -9 C 9.2 -7, 9.8 -1, 7.2 3.5 C 5.8 5, 4.4 5.2, 4.2 5 Z';

function FloatingCoin({ cx, cy, r = 9.5, subtle = false, delay = 0 }) {
  if (subtle) {
    return (
      <g opacity="0.45">
        <circle cx={cx} cy={cy} r={r} fill="#FFE29A" />
        <circle cx={cx} cy={cy} r={r * 0.65} fill="none" stroke="#FA6400" strokeWidth="1.2" opacity="0.5" />
        <path
          d={`M ${cx} ${cy - r * 0.35} V ${cy + r * 0.35}`}
          stroke="#FA6400"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
    );
  }

  return (
    <motion.g
      animate={{ y: [0, -4, 0], rotate: [-4, 4, -4] }}
      transition={{ repeat: Infinity, duration: 2.2, delay, ease: 'easeInOut' }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#F2B705"
        stroke="#1A1A1A"
        strokeWidth="2.6"
      />
      <circle cx={cx} cy={cy} r={r * 0.64} fill="none" stroke="#FFF4B8" strokeWidth="1.5" />
      <path
        d={`M ${cx} ${cy - r * 0.34} V ${cy + r * 0.34}`}
        stroke="#9A5B00"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </motion.g>
  );
}

function CartoonPawHand({ x, y, rotate = 0, flip = false, isOutline = false }) {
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
            d={HAND_PAW_PATH}
            fill="#1A1A1A"
            stroke="#1A1A1A"
            strokeWidth="6.8"
            strokeLinejoin="round"
          />
        ) : (
          <path d={HAND_PAW_PATH} fill="#A95322" />
        )}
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
            rx="11.5"
            ry="13"
            fill="#FFFFFF"
            stroke="#1A1A1A"
            strokeWidth="3.2"
          />
          <g clipPath={`url(#${clipId})`}>
            <motion.g style={{ x: pupilX, y: pupilY }}>
              <circle cx={cx} cy={cy + 0.5} r="6.3" fill="#1A1A1A" />
              <circle cx={cx - 2.2} cy={cy - 2.4} r="2.2" fill="#FFFFFF" />
              <circle cx={cx + 2} cy={cy + 2.2} r="1" fill="#FFFFFF" />
            </motion.g>
          </g>
        </g>
      ) : (
        <g>
          <path
            d={`M ${cx - 10} ${cy + 1} Q ${cx} ${cy + 9} ${cx + 10} ${cy + 1}`}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - 8} ${cy + 3} L ${cx - 11} ${cy + 6.5} M ${cx + 8} ${cy + 3} L ${cx + 11} ${cy + 6.5}`}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

export default function DigiMascot({
  state = 'signup',
  isPasswordFocused = false,
  showPassword = false,
}) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef(null);
  const isPasswordFocusedRef = useRef(isPasswordFocused);
  isPasswordFocusedRef.current = isPasswordFocused;

  const [isBlinking, setIsBlinking] = useState(false);

  const safeState = ['signup', 'signin', 'recovery'].includes(state) ? state : 'signup';

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pupilX = useSpring(rawX, { stiffness: 230, damping: 20 });
  const pupilY = useSpring(rawY, { stiffness: 230, damping: 20 });

  useEffect(() => {
    let timeoutId;
    const intervalId = setInterval(() => {
      if (!isPasswordFocusedRef.current) {
        setIsBlinking(true);
        timeoutId = setTimeout(() => setIsBlinking(false), 140);
      }
    }, 4200);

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

      rawX.set(Math.max(-3.6, Math.min(3.6, dx * 3.6)));
      rawY.set(Math.max(-3.6, Math.min(3.6, dy * 3.6)));
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [rawX, rawY]);

  useEffect(() => {
    if (isPasswordFocused && !showPassword) {
      rawX.set(0);
      rawY.set(0);
    } else if (isPasswordFocused && showPassword) {
      rawX.set(-1.2);
      rawY.set(3.4);
    } else if (safeState === 'recovery') {
      rawX.set(1.8);
      rawY.set(-2);
    } else {
      rawX.set(0);
      rawY.set(0);
    }
  }, [isPasswordFocused, showPassword, safeState, rawX, rawY]);

  const hideBothEyes = isPasswordFocused && !showPassword;
  const peekRightEye = isPasswordFocused && showPassword;
  const isJumping = safeState === 'signin' && !isPasswordFocused;

  const armPoseKey = hideBothEyes
    ? 'coverEyes'
    : peekRightEye
      ? 'peekEyes'
      : safeState;

  const arms = ARM_CONFIG[armPoseKey];
  const leftArmInFront = hideBothEyes || peekRightEye;
  const rightArmInFront = hideBothEyes || (safeState === 'recovery' && !isPasswordFocused);

  const mouthKey = hideBothEyes ? 'shy' : safeState;
  const headerGradId = `digiHeaderGrad-${uid}`;
  const frontClipId = `walletFrontClip-${uid}`;
  const leftEyeClipId = `digiEyeLeft-${uid}`;
  const rightEyeClipId = `digiEyeRight-${uid}`;

  const renderArm = (side) => {
    const pathD = side === 'left' ? arms.leftPath : arms.rightPath;
    const hand = side === 'left' ? arms.leftHand : arms.rightHand;
    const waveOrigin = side === 'left' ? '145px 198px' : '279px 212px';
    const isWavingLeft = side === 'left' && safeState === 'signup' && !isPasswordFocused;
    const isCheering = isJumping;

    return (
      <motion.g
        key={`arm-${side}`}
        initial={false}
        style={{ transformOrigin: waveOrigin }}
        animate={
          isWavingLeft
            ? { rotate: [-6, 11, -6] }
            : isCheering
              ? { rotate: side === 'left' ? [-5, 7, -5] : [5, -7, 5] }
              : { rotate: 0 }
        }
        transition={
          isWavingLeft || isCheering
            ? { repeat: Infinity, duration: isCheering ? 2.0 : 2.2, ease: 'easeInOut' }
            : LIMB_TRANSITION
        }
      >
        {/* Seamless ink outline pass (arm + hand merged with no wrist cut) */}
        <motion.path
          initial={false}
          d={pathD}
          fill="none"
          stroke="#1A1A1A"
          strokeWidth="15.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ d: pathD }}
          transition={LIMB_TRANSITION}
        />
        <CartoonPawHand x={hand.x} y={hand.y} rotate={hand.rotate} flip={hand.flip} isOutline />

        {/* Seamless leather fill pass */}
        <motion.path
          initial={false}
          d={pathD}
          fill="none"
          stroke="#A95322"
          strokeWidth="8.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ d: pathD }}
          transition={LIMB_TRANSITION}
        />
        <CartoonPawHand x={hand.x} y={hand.y} rotate={hand.rotate} flip={hand.flip} />
      </motion.g>
    );
  };

  // 3/4 Perspective Wallet Paths
  const walletBackPath =
    'M 152 155 L 170 143 L 269 151 C 277 152, 281 157, 281 165 L 281 230 C 281 238, 276 243, 268 245 L 246 250 L 152 155 Z';
  const walletFrontPath =
    'M 156 155 L 247 163 C 255 164, 259 169, 259 177 L 259 239 C 259 247, 254 251, 246 250 L 155 242 C 147 241, 143 236, 143 228 L 143 166 C 143 158, 148 154, 156 155 Z';
  const claspPath =
    'M 244 195 L 282 188 C 289 187, 293 192, 293 199 C 293 206, 289 211, 282 212 L 244 217 C 236 218, 231 213, 231 206 C 231 199, 236 196, 244 195 Z';

  return (
    <div ref={containerRef} className="relative w-full select-none overflow-visible">
      <svg
        viewBox="0 0 420 318"
        className="w-full h-auto block overflow-visible"
        aria-label={`Maskot Dompet KasUs dengan uang Rupiah 100, 50, 20, 10 dalam mode ${safeState}`}
        role="img"
      >
        <defs>
          <linearGradient id={headerGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF7E1D" />
            <stop offset="100%" stopColor="#FA6400" />
          </linearGradient>

          <clipPath id={frontClipId}>
            <path d={walletFrontPath} />
          </clipPath>

          <clipPath id={leftEyeClipId}>
            <ellipse cx="184" cy="193" rx="10.8" ry="12.2" />
          </clipPath>

          <clipPath id={rightEyeClipId}>
            <ellipse cx="211" cy="195" rx="10.8" ry="12.2" />
          </clipPath>
        </defs>

        {/* Cream background */}
        <rect x="0" y="0" width="420" height="318" fill="#FDFBF7" />

        {/* Orange curved header backdrop */}
        <path
          d="M 0 0 H 420 V 154 Q 210 212 0 154 Z"
          fill={`url(#${headerGradId})`}
        />
        <path
          d="M 0 154 Q 210 212 420 154"
          fill="none"
          stroke="#1A1A1A"
          strokeWidth="2.4"
          strokeOpacity="0.16"
        />

        {/* Subtle floating header coins (replacing star sprinkles) */}
        <g>
          <FloatingCoin cx={74} cy={46} r={7.5} subtle />
          <FloatingCoin cx={346} cy={52} r={7} subtle />
          <FloatingCoin cx={94} cy={88} r={4.5} subtle />
          <FloatingCoin cx={326} cy={90} r={4.2} subtle />
        </g>

        {/* Header Brand Title & Subtitle */}
        <text
          x="210"
          y="53"
          textAnchor="middle"
          fill="#FFFDF9"
          style={{
            fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
            fontSize: '40px',
            fontWeight: 700,
            letterSpacing: '-0.3px',
          }}
        >
          KasUs
        </text>
        <text
          x="210"
          y="78"
          textAnchor="middle"
          fill="#FFF5EB"
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          Manajemen Kas &amp; Keuangan
        </text>
        <text
          x="210"
          y="96"
          textAnchor="middle"
          fill="#FFF5EB"
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          UMKM yang Rapi &amp; Aman
        </text>

        {/* Ground Shadow */}
        <motion.ellipse
          cx="210"
          cy="300"
          rx="58"
          ry="7"
          fill="#1A1A1A"
          style={{ transformOrigin: '210px 300px' }}
          initial={{ opacity: 0.1, scaleX: 1 }}
          animate={
            isJumping
              ? { opacity: [0.12, 0.06, 0.11, 0.08, 0.11], scaleX: [1, 0.76, 0.96, 0.86, 0.94] }
              : { opacity: 0.11, scaleX: 1 }
          }
          transition={
            isJumping
              ? { duration: 0.95, ease: 'easeOut' }
              : { duration: 0.35 }
          }
        />

        {/* Animated 3/4 Living Wallet Mascot */}
        <motion.g
          key={isJumping ? 'jumping' : safeState}
          initial={false}
          animate={
            isJumping
              ? { y: [0, -15, 0, -8, -2] }
              : safeState === 'signup'
                ? { y: [0, -2.5, 0] }
                : { y: 0 }
          }
          transition={
            isJumping
              ? { duration: 0.95, ease: 'easeOut' }
              : safeState === 'signup'
                ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                : SPRING_BOUNCE
          }
        >
          {/* Floating thinking question bubble in recovery mode */}
          {safeState === 'recovery' && !isPasswordFocused && (
            <motion.g
              initial={{ opacity: 0, y: 6, scale: 0.85 }}
              animate={{ opacity: 1, y: [0, -4, 0], scale: 1 }}
              transition={{
                opacity: { duration: 0.25 },
                scale: { duration: 0.25 },
                y: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
              }}
              style={{ transformOrigin: '312px 120px' }}
            >
              <circle cx="288" cy="147" r="3.5" fill="#FFFDF9" stroke="#1A1A1A" strokeWidth="2.5" />
              <circle cx="298" cy="136" r="5" fill="#FFFDF9" stroke="#1A1A1A" strokeWidth="2.5" />
              <circle cx="312" cy="120" r="14" fill="#F2B705" stroke="#1A1A1A" strokeWidth="3" />
              <text
                x="312"
                y="126"
                textAnchor="middle"
                fill="#1A1A1A"
                style={{
                  fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
                  fontSize: '17px',
                  fontWeight: 700,
                }}
              >
                ?
              </text>
            </motion.g>
          )}

          {/* Floating gold coins in signin mode */}
          {isJumping && (
            <g>
              <FloatingCoin cx={70} cy={124} r={10} delay={0} />
              <FloatingCoin cx={348} cy={132} r={9.5} delay={0.35} />
            </g>
          )}

          {/* Background arms */}
          {!leftArmInFront && renderArm('left')}
          {!rightArmInFront && renderArm('right')}

          {/* Cream die-cut sticker halo behind stacked notes & 3/4 wallet */}
          <g
            fill="#FDFBF7"
            stroke="#FDFBF7"
            strokeWidth="10"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {STACKED_RUPIAH.map((bill) => (
              <path
                key={`halo-${bill.value}`}
                d={`M ${bill.x1} ${bill.y1} L ${bill.x2} ${bill.y2} L ${bill.x2} ${bill.bottomY} L ${bill.x1} ${bill.bottomY} Z`}
              />
            ))}
            <path d={walletBackPath} />
            <path d={walletFrontPath} />
            <path d={claspPath} />
          </g>

          {/* Cute Brown Walking Cartoon Legs & Feet (matching reference) */}
          <g>
            {/* Left Leg (stepping forward-left with plump boot-toe) */}
            <motion.g
              initial={false}
              style={{ transformOrigin: '175px 236px' }}
              animate={
                isJumping
                  ? { rotate: [7, -6, 7] }
                  : safeState === 'signup'
                    ? { rotate: [-2.5, 3, -2.5] }
                    : { rotate: 0 }
              }
              transition={
                isJumping || safeState === 'signup'
                  ? { repeat: Infinity, duration: isJumping ? 1.1 : 2.6, ease: 'easeInOut' }
                  : SPRING_BOUNCE
              }
            >
              <path
                d="M 181 236 L 170 279 C 169 286, 163 290, 155 290 C 146 290, 141 285, 142 278 C 143 272, 150 269, 158 273 L 169 235 Z"
                fill="#A95322"
                stroke="#1A1A1A"
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
            </motion.g>

            {/* Right Leg (chunky cartoon foot stepping right) */}
            <motion.g
              initial={false}
              style={{ transformOrigin: '230px 240px' }}
              animate={
                isJumping
                  ? { rotate: [-7, 6, -7] }
                  : safeState === 'signup'
                    ? { rotate: [2.5, -3, 2.5] }
                    : { rotate: 0 }
              }
              transition={
                isJumping || safeState === 'signup'
                  ? { repeat: Infinity, duration: isJumping ? 1.1 : 2.6, ease: 'easeInOut' }
                  : SPRING_BOUNCE
              }
            >
              <path
                d="M 224 240 L 225 284 C 225 291, 229 295, 237 295 L 247 295 C 254 295, 258 290, 257 284 C 256 278, 249 276, 240 278 L 236 239 Z"
                fill="#A95322"
                stroke="#1A1A1A"
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
            </motion.g>
          </g>

          {/* Back Leather Cover & Accordion Side Fold (3/4 Depth) */}
          <g>
            <path
              d={walletBackPath}
              fill="#7A3610"
              stroke="#1A1A1A"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Inner leather fold highlight */}
            <path
              d="M 262 154 L 270 153 L 270 241 L 262 243 Z"
              fill="#944417"
            />
            {/* Inner vertical accordion pleat line */}
            <path
              d="M 269 156 L 269 240"
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Dark wallet pocket opening recess behind banknotes */}
            <path
              d="M 152 156 L 170 144 L 267 152 L 252 164 Z"
              fill="#461E08"
              stroke="#1A1A1A"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </g>

          {/* Stacked Indonesian Rupiah Banknotes (50, 10, 100, 20) */}
          <g>
            {STACKED_RUPIAH.map((bill) => {
              const billPath = `M ${bill.x1} ${bill.y1 + 3} Q ${bill.x1} ${bill.y1} ${bill.x1 + 4} ${bill.y1} L ${bill.x2 - 4} ${bill.y2} Q ${bill.x2} ${bill.y2} ${bill.x2} ${bill.y2 + 4} L ${bill.x2} ${bill.bottomY} L ${bill.x1} ${bill.bottomY} Z`;
              const innerPath = `M ${bill.x1 + 5} ${bill.y1 + 4.5} L ${bill.x2 - 5} ${bill.y2 + 4.5} L ${bill.x2 - 5} ${bill.bottomY - 4} L ${bill.x1 + 5} ${bill.bottomY - 4} Z`;

              return (
                <motion.g
                  key={bill.value}
                  animate={
                    !isPasswordFocused
                      ? { y: [0, -1.6, 0] }
                      : { y: 0 }
                  }
                  transition={
                    !isPasswordFocused
                      ? {
                          repeat: Infinity,
                          duration: 2.4,
                          delay: bill.bobDelay,
                          ease: 'easeInOut',
                        }
                      : { duration: 0.2 }
                  }
                >
                  <path
                    d={billPath}
                    fill={bill.fill}
                    stroke="#1A1A1A"
                    strokeWidth="2.9"
                    strokeLinejoin="round"
                  />
                  <path
                    d={innerPath}
                    fill="none"
                    stroke={bill.inner}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    opacity="0.9"
                  />
                  {/* Denomination badge on top-left corner of each note */}
                  <text
                    x={bill.x1 + 10}
                    y={bill.y1 + 10.5}
                    fill="#FFFDF9"
                    stroke={bill.strokeDark}
                    strokeWidth="2"
                    paintOrder="stroke"
                    style={{
                      fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
                      fontSize: bill.value === '100' ? '8.5px' : '9px',
                      fontWeight: 700,
                      letterSpacing: '-0.3px',
                    }}
                  >
                    {bill.value}
                  </text>
                  {/* Classic center banknote watermark on frontmost 20 note */}
                  {bill.isFront && (
                    <g>
                      <ellipse
                        cx="202"
                        cy="158"
                        rx="9"
                        ry="6"
                        fill={bill.strokeDark}
                        opacity="0.32"
                      />
                      <text
                        x="234"
                        y="157"
                        fill="#FFFDF9"
                        stroke={bill.strokeDark}
                        strokeWidth="1.8"
                        paintOrder="stroke"
                        style={{
                          fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
                          fontSize: '7.5px',
                          fontWeight: 700,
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

          {/* Front Wallet Leather Panel */}
          <path d={walletFrontPath} fill="#A95322" />

          {/* Subtle Cel-Shading & Gloss Highlights inside Front Panel */}
          <g clipPath={`url(#${frontClipId})`}>
            {/* Top-left bright leather sheen */}
            <path
              d="M 143 155 L 259 164 L 259 175 Q 200 168 143 166 Z"
              fill="#BF6731"
              opacity="0.7"
            />
            {/* Bottom-right warm shadow */}
            <path
              d="M 244 163 L 262 163 L 262 252 L 222 250 C 246 244, 249 208, 244 163 Z"
              fill="#8D4015"
              opacity="0.52"
            />
          </g>

          {/* Authentic Darker Leather Stitching Lines (top & bottom seams) */}
          <path
            d="M 152 162 L 249 170"
            fill="none"
            stroke="#59260B"
            strokeWidth="1.8"
            strokeDasharray="4.5 4"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 152 235 L 249 243"
            fill="none"
            stroke="#59260B"
            strokeWidth="1.8"
            strokeDasharray="4.5 4"
            strokeLinecap="round"
            opacity="0.72"
          />

          {/* Crisp Glossy Corner Shine Marks (top-left, like reference illustration) */}
          <path
            d="M 149 170 L 149 177"
            fill="none"
            stroke="#FFFDF9"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.92"
          />
          <circle cx="149" cy="183" r="1.4" fill="#FFFDF9" opacity="0.92" />

          {/* Crisp Outer Ink Outline for Front Wallet Panel */}
          <path
            d={walletFrontPath}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />

          {/* Right-side Magnetic Clasp Strap + Gold Snap Button */}
          <g>
            {/* Subtle drop shadow under clasp */}
            <path
              d="M 234 202 L 259 199 L 259 216 L 236 219 Z"
              fill="#5C280D"
              opacity="0.35"
            />
            <path
              d={claspPath}
              fill="#974619"
              stroke="#1A1A1A"
              strokeWidth="3.4"
              strokeLinejoin="round"
            />
            <path
              d="M 244 199 L 281 193"
              fill="none"
              stroke="#59260B"
              strokeWidth="1.4"
              strokeDasharray="3.5 3.5"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle
              cx="246"
              cy="206.5"
              r="5.6"
              fill="#F2B705"
              stroke="#1A1A1A"
              strokeWidth="2.4"
            />
            <circle cx="244.2" cy="204.6" r="1.5" fill="#FFF7CC" />
          </g>

          {/* Subtle Rosy Cheeks */}
          <ellipse cx="167" cy="206" rx="6.5" ry="3.6" fill="#FF6B5B" opacity="0.42" />
          <ellipse cx="225" cy="209" rx="6.5" ry="3.6" fill="#FF6B5B" opacity="0.42" />

          {/* Expressive Eyebrows (only subtle lines when thinking or jumping) */}
          {(safeState === 'recovery' || isJumping || hideBothEyes) && (
            <g>
              <motion.path
                initial={false}
                animate={{
                  d:
                    safeState === 'recovery' && !isPasswordFocused
                      ? 'M 175 176 Q 184 170 192 176'
                      : hideBothEyes
                        ? 'M 176 178 Q 184 176 192 179'
                        : 'M 175 174 Q 184 168 192 175',
                }}
                fill="none"
                stroke="#1A1A1A"
                strokeWidth="2.8"
                strokeLinecap="round"
                transition={LIMB_TRANSITION}
              />
              <motion.path
                initial={false}
                animate={{
                  d:
                    safeState === 'recovery' && !isPasswordFocused
                      ? 'M 203 179 Q 211 176 220 172'
                      : hideBothEyes
                        ? 'M 203 180 Q 211 177 219 180'
                        : 'M 203 176 Q 211 170 220 177',
                }}
                fill="none"
                stroke="#1A1A1A"
                strokeWidth="2.8"
                strokeLinecap="round"
                transition={LIMB_TRANSITION}
              />
            </g>
          )}

          {/* Big Cute Cartoon Eyes */}
          <CartoonEye
            cx={184}
            cy={193}
            clipId={leftEyeClipId}
            pupilX={pupilX}
            pupilY={pupilY}
            isClosed={hideBothEyes || peekRightEye || isBlinking}
          />
          <CartoonEye
            cx={211}
            cy={195}
            clipId={rightEyeClipId}
            pupilX={pupilX}
            pupilY={pupilY}
            isClosed={hideBothEyes || isBlinking}
          />

          {/* Mouth */}
          {mouthKey === 'signin' ? (
            <g>
              <path
                d={MOUTH_PATHS.signin}
                fill="#1A1A1A"
                stroke="#1A1A1A"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path d="M 190 219 Q 197 214 204 219 Q 197 224 190 219 Z" fill="#F47280" />
            </g>
          ) : (
            <motion.path
              initial={false}
              d={MOUTH_PATHS[mouthKey]}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="3.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: MOUTH_PATHS[mouthKey] }}
              transition={LIMB_TRANSITION}
            />
          )}

          {/* Foreground arms (covering eyes, peeking, or thinking) */}
          {leftArmInFront && renderArm('left')}
          {rightArmInFront && renderArm('right')}
        </motion.g>
      </svg>
    </div>
  );
}
