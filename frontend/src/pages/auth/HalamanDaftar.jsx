import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import FormInput from '../../components/InputFormulir';
import PasswordStrength from '../../components/KekuatanKataSandi';
import { api, getApiErrorMessage } from '../../lib/klienApi';
import { useAuth } from '../../context/KonteksAutentikasi';

const signUpSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    email: z
      .string()
      .trim()
      .min(1, 'Email wajib diisi.')
      .email('Format email belum valid.')
      .max(160, 'Email maksimal 160 karakter.'),
    no_hp: z.string().trim().max(30, 'Nomor HP maksimal 30 karakter.').optional(),
    alamat_blok: z.string().trim().max(150, 'Alamat/blok maksimal 150 karakter.').optional(),
    kode_warga: z.string().trim().max(30, 'Kode warga maksimal 30 karakter.').optional(),
    password: z
      .string()
      .min(8, 'Kata sandi minimal 8 karakter.')
      .regex(/[A-Za-z]/, 'Harus mengandung minimal 1 huruf.')
      .regex(/\d/, 'Harus mengandung minimal 1 angka.'),
    confirmPassword: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi kata sandi tidak cocok.',
    path: ['confirmPassword'],
  });

export default function SignUpPage() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const { setIsPasswordFocused, showPassword, setShowPassword } = useOutletContext();
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      nama: '',
      email: '',
      no_hp: '',
      alamat_blok: '',
      kode_warga: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = watch('password');
  const passwordRegister = register('password');
  const confirmPasswordRegister = register('confirmPassword');

  const onSubmit = async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/register', {
        nama: values.nama.trim(),
        email: values.email.trim().toLowerCase(),
        no_hp: (values.no_hp || '').trim(),
        alamat_blok: (values.alamat_blok || '').trim(),
        kode_warga: (values.kode_warga || '').trim().toUpperCase(),
        password: values.password,
      });
      if (!data?.success || !data?.token || !data?.user) {
        throw new Error(data?.message || 'Respons pendaftaran tidak valid.');
      }
      saveSession(data.token, data.user, data.store);
      toast.success(data.message || 'Akun warga berhasil dibuat!');
      navigate(data.user.role === 'WARGA' ? '/portal-warga' : '/dashboard', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, error?.message || 'Pendaftaran gagal. Silakan coba lagi.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-1">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
        <FormInput
          id="signup-nama"
          label="Nama Lengkap Warga"
          placeholder="Contoh: Ibu Siti Aminah"
          error={errors.nama?.message}
          {...register('nama')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput
            id="signup-hp"
            label="No. HP / WhatsApp"
            placeholder="08xxxxxxxxxx"
            error={errors.no_hp?.message}
            {...register('no_hp')}
          />
          <FormInput
            id="signup-blok"
            label="Alamat / Blok"
            placeholder="Contoh: Blok A2 No. 10"
            error={errors.alamat_blok?.message}
            {...register('alamat_blok')}
          />
        </div>

        <FormInput
          id="signup-kode-warga"
          label="Kode Warga (Opsional)"
          placeholder="Contoh: BH-001 (kosongkan jika warga baru)"
          error={errors.kode_warga?.message}
          {...register('kode_warga')}
        />

        <FormInput
          id="signup-email"
          label="Email"
          type="email"
          placeholder="nama@contoh.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <FormInput
            id="signup-password"
            label="Kata Sandi"
            isPassword
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((prev) => !prev)}
            placeholder="Minimal 8 karakter"
            autoComplete="new-password"
            error={errors.password?.message}
            {...passwordRegister}
            onFocus={() => setIsPasswordFocused(true)}
            onBlur={(e) => {
              passwordRegister.onBlur(e);
              setIsPasswordFocused(false);
            }}
          />
          <PasswordStrength password={passwordValue} />
        </div>

        <FormInput
          id="signup-confirm-password"
          label="Konfirmasi Kata Sandi"
          isPassword
          showPassword={showConfirmPassword}
          onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
          placeholder="Ulangi kata sandi"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...confirmPasswordRegister}
          onFocus={() => setIsPasswordFocused(true)}
          onBlur={(e) => {
            confirmPasswordRegister.onBlur(e);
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
              <span>Mendaftar...</span>
            </>
          ) : (
            <span>Daftar</span>
          )}
        </motion.button>
      </form>

      <div className="mt-4 text-center space-y-2.5">
        <p className="text-[11px] leading-relaxed text-[#577364] px-3">
          Dengan mengklik &ldquo;Daftar&rdquo;, Anda menyetujui{' '}
          <button
            type="button"
            onClick={() =>
              toast.info('Syarat & Ketentuan SAKUBUMI: Gunakan platform secara positif & legal.')
            }
            className="underline text-[#0F4C36] font-medium hover:text-[#F06418]"
          >
            Syarat &amp; Ketentuan
          </button>{' '}
          serta{' '}
          <button
            type="button"
            onClick={() =>
              toast.info('Kebijakan Privasi SAKUBUMI: Data akun Anda dienkripsi dengan aman.')
            }
            className="underline text-[#0F4C36] font-medium hover:text-[#F06418]"
          >
            Kebijakan Privasi
          </button>
          .
        </p>
        <p className="text-[13px] text-[#436152]">
          Sudah punya akun?{' '}
          <Link
            to="/login"
            className="font-bold text-[#F06418] underline underline-offset-4 hover:text-[#0F4C36]"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
