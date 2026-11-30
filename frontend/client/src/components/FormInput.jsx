import { forwardRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const FormInput = forwardRef(function FormInput(
  {
    id,
    label,
    type = 'text',
    placeholder,
    error,
    isPassword = false,
    showPassword = false,
    onTogglePassword,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-[13px] font-semibold text-[#1A1A1A] mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          ref={ref}
          type={resolvedType}
          placeholder={placeholder}
          onFocus={onFocus}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-[14px] bg-white px-4 py-3 text-[15px] text-[#1A1A1A] placeholder:text-[#9C968E] border-[1.5px] transition-all duration-150 focus:outline-none ${
            isPassword ? 'pr-11' : ''
          } ${
            error
              ? 'border-[#DC2626] ring-2 ring-[#DC2626]/15'
              : 'border-[#1A1A1A]/75 focus:border-[#FF6B00] focus:ring-4 focus:ring-[#FF6B00]/15'
          }`}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            onClick={onTogglePassword}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#5E5A54] hover:text-[#1A1A1A] hover:bg-[#F3EFE6] transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-1.5 text-xs font-medium text-[#DC2626]"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
});

export default FormInput;
