import { useMemo } from 'react';

function evaluateStrength(password = '') {
  if (!password) {
    return { score: 0, label: '', color: 'bg-[#E5DFD5]' };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return { score: 1, label: 'Lemah', color: 'bg-[#EF4444]', text: 'text-[#DC2626]' };
  }
  if (score === 2) {
    return { score: 2, label: 'Cukup', color: 'bg-[#F59E0B]', text: 'text-[#D97706]' };
  }
  if (score === 3) {
    return { score: 3, label: 'Kuat', color: 'bg-[#FF6B00]', text: 'text-[#FF6B00]' };
  }
  return { score: 4, label: 'Sangat Kuat', color: 'bg-[#16A34A]', text: 'text-[#15803D]' };
}

export default function PasswordStrength({ password }) {
  const { score, label, color, text } = useMemo(
    () => evaluateStrength(password),
    [password]
  );

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 rounded-full transition-colors duration-300 ${
              segment <= score ? color : 'bg-[#E6E0D5]'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#6F6A63]">Kekuatan kata sandi</span>
        <span className={`font-bold ${text}`}>{label}</span>
      </div>
    </div>
  );
}
