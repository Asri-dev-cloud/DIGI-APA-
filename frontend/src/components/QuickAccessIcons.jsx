export function ProfitIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-profit-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="qa-profit-bar" x1="0" y1="20" x2="0" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D1FAE5" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-profit-bg)" />
      <rect x="13" y="27" width="4.5" height="9" rx="2.25" fill="url(#qa-profit-bar)" fillOpacity="0.85" />
      <rect x="21.5" y="22" width="4.5" height="14" rx="2.25" fill="url(#qa-profit-bar)" fillOpacity="0.95" />
      <rect x="30" y="16" width="4.5" height="20" rx="2.25" fill="#FFFFFF" />
      <path
        d="M13 21L21 15L26.5 18L34.5 11"
        stroke="#FDE68A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M30.5 10.5H35V15"
        stroke="#FDE68A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DebtsIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-debts-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="qa-debts-coin" x1="25" y1="22" x2="39" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-debts-bg)" />
      <rect x="13" y="13" width="18" height="22" rx="4" fill="#FFFFFF" />
      <path d="M17 19H27" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M17 24H24" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M17 29H21" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="31.5" cy="29.5" r="7.5" fill="url(#qa-debts-coin)" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M31.5 26V33M29.2 28.2C29.2 27.2 30.1 26.7 31.5 26.7C32.9 26.7 33.7 27.3 33.7 28.1C33.7 29.5 29.2 29.3 29.2 30.8C29.2 31.7 30.1 32.3 31.5 32.3C32.9 32.3 33.8 31.7 33.8 30.8"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TrendIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-trend-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-trend-bg)" />
      <path
        d="M12 31C15.5 31 17 23 21 23C25 23 26.5 27 30 20C32.2 15.6 34.5 15 36.5 15"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 31C15.5 31 17 23 21 23C25 23 26.5 27 30 20C32.2 15.6 34.5 15 36.5 15V34H12V31Z"
        fill="#FFFFFF"
        fillOpacity="0.22"
      />
      <circle cx="30" cy="20" r="3" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.8" />
    </svg>
  );
}

export function CompositionIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-comp-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-comp-bg)" />
      <path d="M24 24L24 12A12 12 0 0 1 35.8 26.2L24 24Z" fill="#FDE047" />
      <path d="M24 24L35.8 26.2A12 12 0 0 1 16.5 33.4L24 24Z" fill="#34D399" />
      <path d="M24 24L16.5 33.4A12 12 0 0 1 24 12L24 24Z" fill="#FFFFFF" />
      <circle cx="24" cy="24" r="4.5" fill="url(#qa-comp-bg)" />
    </svg>
  );
}

export function BillsIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-bills-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-bills-bg)" />
      <path
        d="M24 13C19.6 13 16 16.6 16 21V26.5L14 29.5C13.7 30 14 30.6 14.6 30.6H33.4C34 30.6 34.3 30 34 29.5L32 26.5V21C32 16.6 28.4 13 24 13Z"
        fill="#FFFFFF"
      />
      <path d="M21.5 32.5C22 33.8 22.9 34.5 24 34.5C25.1 34.5 26 33.8 26.5 32.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="31.5" cy="16" r="4.2" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.8" />
    </svg>
  );
}

export function TransactionsIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-tx-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-tx-bg)" />
      <path
        d="M15 19H32M32 19L27.5 14.5M32 19L27.5 23.5"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 29H16M16 29L20.5 24.5M16 29L20.5 33.5"
        stroke="#FDE68A"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WalletsIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-wallet-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-wallet-bg)" />
      <path d="M16 17.5C16 16.1 17.1 15 18.5 15H30.5C31.9 15 33 16.1 33 17.5V20H16V17.5Z" fill="#FDE047" />
      <rect x="13" y="18.5" width="22" height="15" rx="3.5" fill="#FFFFFF" />
      <rect x="27" y="23.5" width="9" height="5" rx="2.5" fill="#1664B0" />
      <circle cx="29.8" cy="26" r="1.3" fill="#FDE047" />
    </svg>
  );
}

export function NewTxIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qa-newtx-bg" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#qa-newtx-bg)" />
      <path
        d="M24 16V32M16 24H32"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M35 12L36 14.5L38.5 15.5L36 16.5L35 19L34 16.5L31.5 15.5L34 14.5L35 12Z"
        fill="#FDE047"
      />
    </svg>
  );
}
