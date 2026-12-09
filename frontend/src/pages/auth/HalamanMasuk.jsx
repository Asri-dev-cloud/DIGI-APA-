import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import FormInput from '../../components/InputFormulir';
import { api, getApiErrorMessage } from '../../lib/klienApi';
import { useAuth } from '../../context/KonteksAutentikasi';

const signInSchema = z.object({
  email: z.string().min(1, 'Email wajib diisi.').email('Masukkan alamat email yang valid.'),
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
    defaultValues: { email: '', password: '' },
  });

  const passwordRegister = register('password');

  const onSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', values);
      saveSession(data.token, data.user, data.store);
      toast.success(data.message || 'Selamat datang kembali!');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Email atau kata sandi salah.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-0.5">
      <motion.h1
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="font-display text-[23px] font-bold text-[#0F4C36] text-center mb-4"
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
          className="w-full mt-2 rounded-[14px] bg-[#A3D929] hover:bg-[#93C91E] disabled:opacity-70 text-[#0F4C36] font-display font-bold text-[18px] py-3.5 shadow-[0_6px_18px_-4px_rgba(163,217,41,0.5)] transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
          className="text-[#436152] underline underline-offset-4 hover:text-[#0F4C36]"
        >
          Lupa kata sandi?
        </Link>
        <span className="text-[#D6DFC8]">•</span>
        <Link
          to="/register"
          className="font-bold text-[#0F4C36] underline decoration-[#A3D929] decoration-2 underline-offset-4 hover:text-[#65A30D]"
        >
          Daftar
        </Link>
      </div>
    </div>
  );
}
