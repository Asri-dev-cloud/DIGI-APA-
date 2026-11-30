import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const SPRING_BOUNCE = {
  type: 'spring',
  stiffness: 260,
  damping: 14,
  mass: 0.9,
};

const LIMB_TRANSITION = {
  type: 'spring',
  stiffness: 220,
  damping: 18,
};

export default function DigiMascot({
  state = 'signup',
  isPasswordFocused = false,
  showPassword = false,
}) {
  const containerRef = useRef(null);
  const safeState = ['signup', 'signin', 'recovery'].includes(state) ? state : 'signup';

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pupilX = useSpring(rawX, { stiffness: 220, damping: 20 });
  const pupilY = useSpring(rawY, { stiffness: 220, damping: 20 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height * 0.56;

      const dx = (e.clientX - centerX) / (window.innerWidth * 0.35);
      const dy = (e.clientY - centerY) / (window.innerHeight * 0.35);

      rawX.set(Math.max(-5.5, Math.min(5.5, dx * 5.5)));
      rawY.set(Math.max(-5.5, Math.min(5.5, dy * 5.5)));
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [rawX, rawY]);

  useEffect(() => {
    if (isPasswordFocused && !showPassword) {
      rawX.set(0);
      rawY.set(-6);
    } else if (isPasswordFocused && showPassword) {
      rawX.set(1.5);
      rawY.set(4.5);
    } else if (safeState === 'recovery') {
      rawX.set(-1.5);
      rawY.set(3);
    }
  }, [isPasswordFocused, showPassword, safeState, rawX, rawY]);

  const leftArmPaths = {
    signup: 'M 140 218 Q 100 245 64 235',
    signin: 'M 142 214 Q 90 226 68 176',
    recovery: 'M 140 215 Q 126 266 86 274',
  };
  const rightArmPaths = {
    signup: 'M 280 218 Q 320 245 356 235',
    signin: 'M 278 214 Q 330 226 352 176',
    recovery: 'M 280 215 Q 294 266 334 274',
  };
  const leftFingers = {
    signup: 'M 64 235 L 48 225 M 64 235 L 45 239 M 64 235 L 54 250',
    signin: 'M 68 176 L 54 163 M 68 176 L 66 157 M 68 176 L 80 163',
    recovery: 'M 86 274 L 71 267 M 86 274 L 69 279 M 86 274 L 78 290',
  };
  const rightFingers = {
    signup: 'M 356 235 L 372 225 M 356 235 L 375 239 M 356 235 L 366 250',
    signin: 'M 352 176 L 366 163 M 352 176 L 354 157 M 352 176 L 340 163',
    recovery: 'M 334 274 L 349 267 M 334 274 L 351 279 M 334 274 L 342 290',
  };
  const leftLegPaths = {
    signup: 'M 188 260 L 188 308 L 166 308',
    signin: 'M 180 250 L 154 282 L 134 268',
    recovery: 'M 188 260 L 188 308 L 166 308',
  };
  const rightLegPaths = {
    signup: 'M 232 260 L 232 308 L 254 308',
    signin: 'M 240 250 L 266 282 L 286 268',
    recovery: 'M 232 260 L 232 308 L 254 308',
  };
  const mouthPaths = {
    signup: 'M 190 228 Q 210 245 230 228',
    signin: 'M 188 226 Q 210 249 232 226',
    recovery: 'M 189 234 Q 199 225 210 233 Q 221 241 231 232',
  };

  const isJumping = safeState === 'signin';
  const hideBothEyes = isPasswordFocused && !showPassword;
  const winkRightEye = isPasswordFocused && showPassword;

  return (
    <div ref={containerRef} className="relative w-full select-none overflow-visible">
      <svg
        viewBox="0 0 420 326"
        className="w-full h-auto block overflow-visible"
        aria-label={`Maskot Digi Karya dalam mode ${safeState}`}
        role="img"
      >
        <defs>
          <linearGradient id="digiHeaderGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF7A1A" />
            <stop offset="100%" stopColor="#FF6B00" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="420" height="326" fill="#FDFBF7" />

        <motion.path
          initial={false}
          d={
            isJumping
              ? 'M 0 0 H 420 V 196 Q 210 296 0 196 Z'
              : 'M 0 0 H 420 V 210 Q 210 310 0 210 Z'
          }
          animate={{
            d: isJumping
              ? 'M 0 0 H 420 V 196 Q 210 296 0 196 Z'
              : 'M 0 0 H 420 V 210 Q 210 310 0 210 Z',
          }}
          fill="url(#digiHeaderGrad)"
          transition={SPRING_BOUNCE}
        />

        <text
          x="210"
          y="72"
          textAnchor="middle"
          fill="#FDFBF7"
          style={{
            fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
            fontSize: '44px',
            fontWeight: 700,
            letterSpacing: '-0.5px',
          }}
        >
          Digi Karya
        </text>
        <text
          x="210"
          y="102"
          textAnchor="middle"
          fill="#FFF3E8"
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '13.5px',
            fontWeight: 500,
          }}
        >
          Wujudkan karya
        </text>
        <text
          x="210"
          y="120"
          textAnchor="middle"
          fill="#FFF3E8"
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '13.5px',
            fontWeight: 500,
          }}
        >
          digitalmu dengan mudah
        </text>

        <motion.ellipse
          cx="210"
          cy="312"
          rx="52"
          ry="7"
          fill="#FF6B00"
          initial={{ opacity: 0.08, scaleX: 1 }}
          animate={{
            opacity: safeState === 'signin' ? 0.16 : safeState === 'recovery' ? 0.1 : 0.06,
            scaleX: safeState === 'signin' ? [0.85, 1.05, 0.92] : 1,
          }}
          transition={{ duration: 0.6 }}
        />

        <motion.g
          initial={false}
          animate={
            isJumping
              ? { y: [8, -16, -6] }
              : safeState === 'signup'
              ? { y: [0, -2.5, 0] }
              : { y: 0 }
          }
          transition={
            isJumping
              ? { ...SPRING_BOUNCE, duration: 0.7 }
              : safeState === 'signup'
              ? { repeat: Infinity, repeatType: 'mirror', duration: 2.8, ease: 'easeInOut' }
              : LIMB_TRANSITION
          }
        >
          <motion.g
            initial={false}
            style={{ originX: '140px', originY: '218px' }}
            animate={
              safeState === 'signup'
                ? { rotate: [-4, 6, -4] }
                : safeState === 'signin'
                ? { rotate: [-3, 5, -3] }
                : { rotate: 0 }
            }
            transition={
              safeState !== 'recovery'
                ? { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
                : LIMB_TRANSITION
            }
          >
            <motion.path
              initial={false}
              d={leftArmPaths[safeState]}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: leftArmPaths[safeState] }}
              transition={LIMB_TRANSITION}
            />
            <motion.path
              initial={false}
              d={leftFingers[safeState]}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: leftFingers[safeState] }}
              transition={LIMB_TRANSITION}
            />
          </motion.g>

          <motion.g
            initial={false}
            style={{ originX: '280px', originY: '218px' }}
            animate={
              safeState === 'signup'
                ? { rotate: [4, -6, 4] }
                : safeState === 'signin'
                ? { rotate: [3, -5, 3] }
                : { rotate: 0 }
            }
            transition={
              safeState !== 'recovery'
                ? { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
                : LIMB_TRANSITION
            }
          >
            <motion.path
              initial={false}
              d={rightArmPaths[safeState]}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: rightArmPaths[safeState] }}
              transition={LIMB_TRANSITION}
            />
            <motion.path
              initial={false}
              d={rightFingers[safeState]}
              fill="none"
              stroke="#1A1A1A"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: rightFingers[safeState] }}
              transition={LIMB_TRANSITION}
            />
          </motion.g>

          <motion.path
            initial={false}
            d={leftLegPaths[safeState]}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ d: leftLegPaths[safeState] }}
            transition={SPRING_BOUNCE}
          />
          <motion.path
            initial={false}
            d={rightLegPaths[safeState]}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ d: rightLegPaths[safeState] }}
            transition={SPRING_BOUNCE}
          />

          <ellipse cx="195" cy="184" rx="16.5" ry="22" fill="#FFFFFF" />
          <ellipse cx="225" cy="184" rx="16.5" ry="22" fill="#FFFFFF" />

          <motion.circle
            initial={{ opacity: 1 }}
            cx="197"
            cy="185"
            r="7.5"
            fill="#1A1A1A"
            style={{ x: pupilX, y: pupilY }}
            animate={{ opacity: hideBothEyes ? 0.25 : 1 }}
            transition={{ duration: 0.18 }}
          />
          <motion.circle
            initial={{ opacity: 1 }}
            cx="223"
            cy="185"
            r="7.5"
            fill="#1A1A1A"
            style={{ x: pupilX, y: pupilY }}
            animate={{ opacity: hideBothEyes || winkRightEye ? 0.2 : 1 }}
            transition={{ duration: 0.18 }}
          />

          {!hideBothEyes && (
            <>
              <motion.circle cx="194" cy="181" r="2.2" fill="#FFFFFF" style={{ x: pupilX, y: pupilY }} />
              {!winkRightEye && (
                <motion.circle cx="220" cy="181" r="2.2" fill="#FFFFFF" style={{ x: pupilX, y: pupilY }} />
              )}
            </>
          )}

          <motion.path
            d="M 178 184 Q 195 194 212 184"
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="4.5"
            strokeLinecap="round"
            initial={{ opacity: 0, scaleY: 0.2 }}
            animate={{ opacity: hideBothEyes ? 1 : 0, scaleY: hideBothEyes ? 1 : 0.2 }}
            transition={{ duration: 0.18 }}
          />
          <motion.path
            d="M 208 184 Q 225 194 242 184"
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="4.5"
            strokeLinecap="round"
            initial={{ opacity: 0, scaleY: 0.2 }}
            animate={{
              opacity: hideBothEyes || winkRightEye ? 1 : 0,
              scaleY: hideBothEyes || winkRightEye ? 1 : 0.2,
            }}
            transition={{ duration: 0.18 }}
          />

          <motion.path
            d="M 181 157 Q 192 153 203 159"
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.2"
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: safeState === 'recovery' ? 0.75 : 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.path
            d="M 239 157 Q 228 153 217 159"
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="3.2"
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: safeState === 'recovery' ? 0.75 : 0 }}
            transition={{ duration: 0.2 }}
          />

          <motion.path
            initial={false}
            d={mouthPaths[safeState]}
            fill="none"
            stroke="#1A1A1A"
            strokeWidth="6.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ d: mouthPaths[safeState] }}
            transition={LIMB_TRANSITION}
          />
        </motion.g>
      </svg>
    </div>
  );
}
