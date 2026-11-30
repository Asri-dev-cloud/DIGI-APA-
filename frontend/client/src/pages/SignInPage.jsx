import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import FormInput from '../components/FormInput';
import { api, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const signInSchema = z.object({
  email: z
    .string()
    .min(1, 'Email wajib diisi.')
    .email('Masukkan alamat email yang valid.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

export default function SignInPage() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const { setIsPasswordFocused, showPassword, setShowPassword } = useOutletContext();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signInSchema),
    mode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', values);
      saveSession(data.token, data.user);
      toast.success(data.message || 'Berhasil masuk ke Digi Karya!');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Email atau kata sandi tidak sesuai.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordRegister = register('password');

  return (
    <div className="pt-0.5">
      <motion.h1
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="font-display text-[23px] font-bold text-[#FF6B00] text-center mb-4"
      >
        Selamat datang kembali!
      </motion.h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormInput
          id="signin-email"
          label="Email"
          type="email"
          placeholder="nama@contoh.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <FormInput
          id="signin-password"
          label="Kata Sandi"
          isPassword
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((prev) => !prev)}
          placeholder="••••••••"
          autoComplete="current-password"
          error={errors.password?.message}
          {...passwordRegister}
          onFocus={() => setIsPasswordFocused(true)}
          onBlur={(e) => {
            passwordRegister.onBlur(e);
            setIsPasswordFocused(false);
          }}
        />

        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={{ scale: isSubmitting ? 1 : 1.015 }}
          whileTap={{ scale: isSubmitting ? 1 : 0.975 }}
          className="w-full mt-2 rounded-[14px] bg-[#FF6B00] hover:bg-[#E85D00] disabled:opacity-70 text-white font-display font-semibold text-[18px] py-3.5 shadow-[0_6px_18px_-4px_rgba(255,107,0,0.55)] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memproses...</span>
            </>
          ) : (
            <span>Masuk</span>
          )}
        </motion.button>
      </form>

      <div className="mt-5 flex items-center justify-center gap-3 text-[13px]">
        <Link
          to="/forgot-password"
          className="text-[#5C5750] underline underline-offset-4 hover:text-[#1A1A1A] transition-colors"
        >
          Lupa kata sandi?
        </Link>
        <span className="text-[#B8B0A4]">•</span>
        <Link
          to="/register"
          className="font-bold text-[#FF6B00] underline underline-offset-4 hover:text-[#1A1A1A] transition-colors"
        >
          Daftar
        </Link>
      </div>
    </div>
  );
}
