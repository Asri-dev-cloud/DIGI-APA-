import { useEffect, useId, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const SPRING_BOUNCE = {
  type: 'spring',
  stiffness: 260,
  damping: 15,
  mass: 0.9,
};

const LIMB_TRANSITION = {
  type: 'spring',
  stiffness: 240,
  damping: 19,
};

const MOUTH_PATHS = {
  signup: 'M 193 197 Q 210 212 227 197',
  signin: 'M 191 196 Q 210 216 229 196 Z',
  recovery: 'M 196 202 Q 204 196 211 201 Q 218 206 225 199',
  shy: 'M 199 201 Q 204.5 206 210 201 Q 215.5 206 221 201',
};

const ARM_CONFIG = {
  signup: {
    leftPath: 'M 155 201 Q 128 197 116 173',
    rightPath: 'M 265 203 Q 284 214 285 227',
    leftHand: { x: 116, y: 173, rotate: -22, flip: false },
    rightHand: { x: 285, y: 227, rotate: 162, flip: true },
  },
  signin: {
    leftPath: 'M 155 197 Q 132 175 124 146',
    rightPath: 'M 265 197 Q 288 175 296 146',
    leftHand: { x: 124, y: 146, rotate: -24, flip: false },
    rightHand: { x: 296, y: 146, rotate: 24, flip: true },
  },
  recovery: {
    leftPath: 'M 155 204 Q 136 220 144 235',
    rightPath: 'M 265 202 Q 282 226 230 214',
    leftHand: { x: 144, y: 235, rotate: 155, flip: true },
    rightHand: { x: 230, y: 214, rotate: -35, flip: true },
  },
  coverEyes: {
    leftPath: 'M 154 198 Q 135 166 186 174',
    rightPath: 'M 266 198 Q 285 166 234 174',
    leftHand: { x: 186, y: 174, rotate: 20, flip: false },
    rightHand: { x: 234, y: 174, rotate: -20, flip: true },
  },
  peekEyes: {
    leftPath: 'M 154 198 Q 135 166 186 174',
    rightPath: 'M 265 203 Q 284 214 285 227',
    leftHand: { x: 186, y: 174, rotate: 20, flip: false },
    rightHand: { x: 285, y: 227, rotate: 162, flip: true },
  },
};

function CartoonHand({ x, y, rotate = 0, flip = false }) {
  return (
    <motion.g
      initial={false}
      animate={{ x, y, rotate }}
      transition={LIMB_TRANSITION}
      style={{ transformOrigin: '0px 0px' }}
    >
      <g transform={flip ? 'scale(-1, 1)' : undefined}>
        {/* Rounded cartoon mitten pointing upward (-y) with distinct inner thumb */}
        <path
          d="M -8 8 C -11 2, -10 -10, -2 -12 C 5 -13, 9 -8, 8 -2 C 12 -3, 14 2, 10 6 C 8 9, 5 10, 0 10 C -4 10, -7 9, -8 8 Z"
          fill="#FFF8EE"
          stroke="#1A1A1A"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M -4 -1 Q 0 2 4 -1"
          fill="none"
          stroke="#E5D5BE"
          strokeWidth="2"
          strokeLinecap="round"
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
            rx="14.5"
            ry="17.5"
            fill="#FFFFFF"
            stroke="#1A1A1A"
            strokeWidth="3.2"
          />
          <g clipPath={`url(#${clipId})`}>
            <motion.g style={{ x: pupilX, y: pupilY }}>
              <circle cx={cx} cy={cy + 0.5} r="8" fill="#1A1A1A" />
              <circle cx={cx - 2.8} cy={cy - 3.2} r="2.7" fill="#FFFFFF" />
              <circle cx={cx + 2.8} cy={cy + 3.2} r="1.2" fill="#FFFFFF" />
            </motion.g>
          </g>
        </g>
      ) : (
        <g>
          <path
            d={`M ${cx - 12} ${cy + 1} Q ${cx} ${cy + 10} ${cx + 12} ${cy + 1}`}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - 10} ${cy + 3} L ${cx - 13} ${cy + 7} M ${cx + 10} ${cy + 3} L ${cx + 13} ${cy + 7}`}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="2.4"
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
      const centerY = rect.top + rect.height * 0.56;

      const dx = (e.clientX - centerX) / (window.innerWidth * 0.35);
      const dy = (e.clientY - centerY) / (window.innerHeight * 0.35);

      rawX.set(Math.max(-4.5, Math.min(4.5, dx * 4.5)));
      rawY.set(Math.max(-4.5, Math.min(4.5, dy * 4.5)));
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [rawX, rawY]);

  useEffect(() => {
    if (isPasswordFocused && !showPassword) {
      rawX.set(0);
      rawY.set(0);
    } else if (isPasswordFocused && showPassword) {
      rawX.set(-1.5);
      rawY.set(4.5);
    } else if (safeState === 'recovery') {
      rawX.set(2);
      rawY.set(-2.5);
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
  const bodyClipId = `digiBodyClip-${uid}`;
  const leftEyeClipId = `digiEyeLeft-${uid}`;
  const rightEyeClipId = `digiEyeRight-${uid}`;

  const renderArm = (side) => {
    const pathD = side === 'left' ? arms.leftPath : arms.rightPath;
    const hand = side === 'left' ? arms.leftHand : arms.rightHand;
    const waveOrigin = side === 'left' ? '155px 201px' : '265px 201px';
    const isWavingLeft = side === 'left' && safeState === 'signup' && !isPasswordFocused;
    const isCheering = isJumping;

    return (
      <motion.g
        key={`arm-${side}`}
        initial={false}
        style={{ transformOrigin: waveOrigin }}
        animate={
          isWavingLeft
            ? { rotate: [-5, 9, -5] }
            : isCheering
              ? { rotate: side === 'left' ? [-4, 6, -4] : [4, -6, 4] }
              : { rotate: 0 }
        }
        transition={
          isWavingLeft || isCheering
            ? { repeat: Infinity, duration: isCheering ? 2.1 : 2.3, ease: 'easeInOut' }
            : LIMB_TRANSITION
        }
      >
        <motion.path
          initial={false}
          d={pathD}
          fill="none"
          stroke="#1A1A1A"
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ d: pathD }}
          transition={LIMB_TRANSITION}
        />
        <motion.path
          initial={false}
          d={pathD}
          fill="none"
          stroke="#FF9D2E"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ d: pathD }}
          transition={LIMB_TRANSITION}
        />
        <CartoonHand x={hand.x} y={hand.y} rotate={hand.rotate} flip={hand.flip} />
      </motion.g>
    );
  };

  const bodyPath =
    'M 210 124 C 254 124, 268 154, 268 189 C 268 232, 250 256, 210 256 C 170 256, 152 232, 152 189 C 152 154, 166 124, 210 124 Z';
  const sproutPath = 'M 207 124 Q 204 111 213 108 Q 217 115 213 124';

  return (
    <div ref={containerRef} className="relative w-full select-none overflow-visible">
      <svg
        viewBox="0 0 420 318"
        className="w-full h-auto block overflow-visible"
        aria-label={`Maskot Digi Karya dalam mode ${safeState}`}
        role="img"
      >
        <defs>
          <linearGradient id={headerGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF7E1D" />
            <stop offset="100%" stopColor="#FA6400" />
          </linearGradient>

          <clipPath id={bodyClipId}>
            <path d={bodyPath} />
          </clipPath>

          <clipPath id={leftEyeClipId}>
            <ellipse cx="190" cy="174" rx="13.5" ry="16.5" />
          </clipPath>

          <clipPath id={rightEyeClipId}>
            <ellipse cx="230" cy="174" rx="13.5" ry="16.5" />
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

        {/* Subtle cartoon header sparkles */}
        <g fill="#FFE4BA" opacity="0.72">
          <path d="M 78 36 L 80.5 42.5 L 87 45 L 80.5 47.5 L 78 54 L 75.5 47.5 L 69 45 L 75.5 42.5 Z" />
          <path d="M 342 48 L 344 53 L 349 55 L 344 57 L 342 62 L 340 57 L 335 55 L 340 53 Z" />
          <circle cx="94" cy="84" r="3" />
          <circle cx="326" cy="86" r="2.5" />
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
          Digi Karya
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
          cy="301"
          rx="52"
          ry="7"
          fill="#1A1A1A"
          style={{ transformOrigin: '210px 301px' }}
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

        {/* Animated Cartoon Mascot Character */}
        <motion.g
          key={isJumping ? 'jumping' : safeState}
          initial={false}
          animate={
            isJumping
              ? { y: [0, -16, 0, -9, -3] }
              : safeState === 'signup'
                ? { y: [0, -2.5, 0] }
                : { y: 0 }
          }
          transition={
            isJumping
              ? { duration: 0.95, ease: 'easeOut' }
              : safeState === 'signup'
                ? { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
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
              style={{ transformOrigin: '301px 116px' }}
            >
              <circle cx="277" cy="144" r="3.5" fill="#FFFDF9" stroke="#1A1A1A" strokeWidth="2.5" />
              <circle cx="286" cy="133" r="5" fill="#FFFDF9" stroke="#1A1A1A" strokeWidth="2.5" />
              <circle cx="301" cy="116" r="14" fill="#F2B705" stroke="#1A1A1A" strokeWidth="3" />
              <text
                x="301"
                y="122"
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

          {/* Celebration sparkles in signin mode */}
          {isJumping && (
            <g fill="#F2B705" stroke="#1A1A1A" strokeWidth="1.8" strokeLinejoin="round">
              <motion.path
                d="M 104 128 L 107 135 L 114 138 L 107 141 L 104 148 L 101 141 L 94 138 L 101 135 Z"
                animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.85, 1, 0.85] }}
                transition={{ repeat: Infinity, duration: 1.8 }}
                style={{ transformOrigin: '104px 138px' }}
              />
              <motion.path
                d="M 316 128 L 319 135 L 326 138 L 319 141 L 316 148 L 313 141 L 306 138 L 313 135 Z"
                animate={{ scale: [1.15, 0.9, 1.15], opacity: [1, 0.85, 1] }}
                transition={{ repeat: Infinity, duration: 1.8 }}
                style={{ transformOrigin: '316px 138px' }}
              />
            </g>
          )}

          {/* Background arms */}
          {!leftArmInFront && renderArm('left')}
          {!rightArmInFront && renderArm('right')}

          {/* Cream die-cut sticker halo behind character silhouette for crisp contrast against orange header */}
          <g
            fill="#FDFBF7"
            stroke="#FDFBF7"
            strokeWidth="11"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <circle cx="164" cy="135" r="14" />
            <circle cx="256" cy="135" r="14" />
            <path d={sproutPath} />
            <path d={bodyPath} />
          </g>

          {/* Legs & Chunky Cartoon Sneakers */}
          <g>
            {/* Left Leg */}
            <motion.path
              initial={false}
              d={
                isJumping
                  ? 'M 188 250 Q 178 271 168 278'
                  : 'M 188 250 Q 186 270 185 287'
              }
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="15"
              strokeLinecap="round"
              animate={{
                d: isJumping
                  ? 'M 188 250 Q 178 271 168 278'
                  : 'M 188 250 Q 186 270 185 287',
              }}
              transition={SPRING_BOUNCE}
            />
            <motion.path
              initial={false}
              d={
                isJumping
                  ? 'M 188 250 Q 178 271 168 278'
                  : 'M 188 250 Q 186 270 185 287'
              }
              fill="none"
              stroke="#FF9D2E"
              strokeWidth="8"
              strokeLinecap="round"
              animate={{
                d: isJumping
                  ? 'M 188 250 Q 178 271 168 278'
                  : 'M 188 250 Q 186 270 185 287',
              }}
              transition={SPRING_BOUNCE}
            />
            {/* Left Sneaker */}
            <motion.g
              initial={false}
              style={{ transformOrigin: '185px 287px' }}
              animate={
                isJumping
                  ? { x: -17, y: -9, rotate: 18 }
                  : { x: 0, y: 0, rotate: 0 }
              }
              transition={SPRING_BOUNCE}
            >
              <path
                d="M 162 293 C 162 283, 174 280, 189 282 C 194 283, 195 292, 193 296 L 164 296 C 162 296, 162 294, 162 293 Z"
                fill="#1F1D1B"
                stroke="#1A1A1A"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M 163 294 H 193"
                stroke="#FFFDF9"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="171" cy="288" r="2.2" fill="#F2B705" />
            </motion.g>

            {/* Right Leg */}
            <motion.path
              initial={false}
              d={
                isJumping
                  ? 'M 232 250 Q 242 271 252 278'
                  : 'M 232 250 Q 234 270 235 287'
              }
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="15"
              strokeLinecap="round"
              animate={{
                d: isJumping
                  ? 'M 232 250 Q 242 271 252 278'
                  : 'M 232 250 Q 234 270 235 287',
              }}
              transition={SPRING_BOUNCE}
            />
            <motion.path
              initial={false}
              d={
                isJumping
                  ? 'M 232 250 Q 242 271 252 278'
                  : 'M 232 250 Q 234 270 235 287'
              }
              fill="none"
              stroke="#FF9D2E"
              strokeWidth="8"
              strokeLinecap="round"
              animate={{
                d: isJumping
                  ? 'M 232 250 Q 242 271 252 278'
                  : 'M 232 250 Q 234 270 235 287',
              }}
              transition={SPRING_BOUNCE}
            />
            {/* Right Sneaker */}
            <motion.g
              initial={false}
              style={{ transformOrigin: '235px 287px' }}
              animate={
                isJumping
                  ? { x: 17, y: -9, rotate: -18 }
                  : { x: 0, y: 0, rotate: 0 }
              }
              transition={SPRING_BOUNCE}
            >
              <path
                d="M 258 293 C 258 283, 246 280, 231 282 C 226 283, 225 292, 227 296 L 256 296 C 258 296, 258 294, 258 293 Z"
                fill="#1F1D1B"
                stroke="#1A1A1A"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M 227 294 H 257"
                stroke="#FFFDF9"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="249" cy="288" r="2.2" fill="#F2B705" />
            </motion.g>
          </g>

          {/* Rounded Cartoon Ears */}
          <g>
            <circle cx="164" cy="135" r="14" fill="#FF9D2E" stroke="#1A1A1A" strokeWidth="3.8" />
            <circle cx="165" cy="136" r="7" fill="#FFE0B2" />
            <circle cx="256" cy="135" r="14" fill="#FF9D2E" stroke="#1A1A1A" strokeWidth="3.8" />
            <circle cx="255" cy="136" r="7" fill="#FFE0B2" />
          </g>

          {/* Top Cute Tuft / Sprout */}
          <path
            d={sproutPath}
            fill="#F2B705"
            stroke="#1A1A1A"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Chubby Cartoon Body Silhouette */}
          <path d={bodyPath} fill="#FF9D2E" />

          {/* Cel-shading inner highlight, bottom shadow, and cream belly */}
          <g clipPath={`url(#${bodyClipId})`}>
            <ellipse
              cx="188"
              cy="142"
              rx="28"
              ry="14"
              transform="rotate(-18 188 142)"
              fill="#FFC46B"
              opacity="0.72"
            />
            <path
              d="M 252 136 C 276 170, 272 246, 210 258 C 242 248, 256 208, 252 136 Z"
              fill="#EA7B12"
              opacity="0.5"
            />
            <ellipse cx="210" cy="233" rx="34" ry="24" fill="#FFF6E5" />
          </g>

          {/* Crisp Outer Ink Outline for Body */}
          <path
            d={bodyPath}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Rosy Cartoon Cheeks */}
          <ellipse cx="169" cy="191" rx="8.5" ry="5" fill="#FF5D4D" opacity="0.45" />
          <ellipse cx="251" cy="191" rx="8.5" ry="5" fill="#FF5D4D" opacity="0.45" />

          {/* Expressive Eyebrows */}
          <motion.path
            initial={false}
            animate={{
              d:
                safeState === 'recovery' && !isPasswordFocused
                  ? 'M 178 151 Q 190 144 201 151'
                  : hideBothEyes
                    ? 'M 179 154 Q 190 151 200 155'
                    : isJumping
                      ? 'M 178 147 Q 190 140 201 148'
                      : 'M 179 152 Q 190 146 200 152',
            }}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.2"
            strokeLinecap="round"
            transition={LIMB_TRANSITION}
          />
          <motion.path
            initial={false}
            animate={{
              d:
                safeState === 'recovery' && !isPasswordFocused
                  ? 'M 219 154 Q 230 151 242 146'
                  : hideBothEyes
                    ? 'M 220 155 Q 230 151 241 154'
                    : isJumping
                      ? 'M 219 148 Q 230 140 242 147'
                      : 'M 220 152 Q 230 146 241 152',
            }}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.2"
            strokeLinecap="round"
            transition={LIMB_TRANSITION}
          />

          {/* Eyes */}
          <CartoonEye
            cx={190}
            cy={174}
            clipId={leftEyeClipId}
            pupilX={pupilX}
            pupilY={pupilY}
            isClosed={hideBothEyes || peekRightEye || isBlinking}
          />
          <CartoonEye
            cx={230}
            cy={174}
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
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path d="M 200 205 Q 210 198 220 205 Q 210 212 200 205 Z" fill="#FF6B7A" />
            </g>
          ) : (
            <motion.path
              initial={false}
              d={MOUTH_PATHS[mouthKey]}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="3.8"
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
