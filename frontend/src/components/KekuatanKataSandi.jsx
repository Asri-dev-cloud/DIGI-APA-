import { useMemo } from 'react';

function evaluateStrength(password = '') {
  if (!password) return { score: 0, label: '', color: 'bg-[#D6DFC8]' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Lemah', color: 'bg-[#D21624]', text: 'text-[#D21624]' };
  if (score === 2) return { score: 2, label: 'Cukup', color: 'bg-[#F06418]', text: 'text-[#F06418]' };
  if (score === 3) return { score: 3, label: 'Kuat', color: 'bg-[#0F4C36]', text: 'text-[#0F4C36]' };
  return { score: 4, label: 'Sangat Kuat', color: 'bg-[#059669]', text: 'text-[#059669]' };
}

export default function PasswordStrength({ password }) {
  const { score, label, color, text } = useMemo(() => evaluateStrength(password), [password]);
  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 rounded-full transition-colors duration-300 ${
              segment <= score ? color : 'bg-[#D6DFC8]'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#577364]">Kekuatan kata sandi</span>
        <span className={`font-bold ${text}`}>{label}</span>
      </div>
    </div>
  );
}
