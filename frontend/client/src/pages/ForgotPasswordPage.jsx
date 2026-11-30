import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, MailCheck, ExternalLink, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import FormInput from '../components/FormInput';
import { api, getApiErrorMessage } from '../lib/api';

const recoverySchema = z.object({
  email: z
    .string()
    .min(1, 'Email wajib diisi.')
    .email('Masukkan alamat email terdaftar yang valid.'),
});

const resetSchema = z
  .object({
    code: z
      .string()
      .length(6, 'Kode verifikasi harus 6 digit.')
      .regex(/^\d{6}$/, 'Kode verifikasi hanya berupa angka.'),
    newPassword: z
      .string()
      .min(8, 'Kata sandi baru minimal 8 karakter.')
      .regex(/[A-Za-z]/, 'Harus mengandung minimal 1 huruf.')
      .regex(/\d/, 'Harus mengandung minimal 1 angka.'),
    confirmNewPassword: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Konfirmasi kata sandi baru tidak cocok.',
    path: ['confirmNewPassword'],
  });

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { setIsPasswordFocused, showPassword, setShowPassword } = useOutletContext();
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentEmail, setSentEmail] = useState('');
  const [devResetInfo, setDevResetInfo] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(recoverySchema),
    mode: 'onChange',
    defaultValues: { email: '' },
  });

  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    formState: { errors: resetErrors },
  } = useForm({
    resolver: zodResolver(resetSchema),
    mode: 'onChange',
    defaultValues: { code: '', newPassword: '', confirmNewPassword: '' },
  });

  const onRecoverSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', values);
      setSentEmail(values.email);
      setDevResetInfo({
        previewUrl: data.previewUrl || null,
        devResetCode: data.devResetCode || null,
      });
      toast.success(data.message || 'Kode pemulihan telah dikirim ke email Anda!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal mengirim email pemulihan.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onResetPasswordSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: sentEmail,
        code: values.code,
        newPassword: values.newPassword,
      });
      toast.success(data.message || 'Kata sandi berhasil diperbarui!');
      navigate('/login');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memperbarui kata sandi.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const newPasswordReg = registerReset('newPassword');
  const confirmNewPasswordReg = registerReset('confirmNewPassword');

  return (
    <div className="pt-0.5">
      <div className="text-center mb-5">
        <h1 className="font-display text-[23px] font-bold text-[#FF6B00]">
          Pemulihan Kata Sandi
        </h1>
        <p className="text-[13px] text-[#5C5750] mt-1">
          {sentEmail
            ? `Masukkan kode 6 digit yang dikirim ke ${sentEmail}`
            : 'Masukkan alamat email yang Anda gunakan saat mendaftar.'}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!sentEmail ? (
          <motion.form
            key="request-step"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleSubmit(onRecoverSubmit)}
            noValidate
            className="space-y-4"
          >
            <FormInput
              id="recovery-email"
              label="Email Terdaftar"
              type="email"
              placeholder="nama@contoh.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={{ scale: isSubmitting ? 1 : 1.015 }}
              whileTap={{ scale: isSubmitting ? 1 : 0.975 }}
              className="w-full rounded-[14px] bg-[#FF6B00] hover:bg-[#E85D00] disabled:opacity-70 text-white font-display font-semibold text-[18px] py-3.5 shadow-[0_6px_18px_-4px_rgba(255,107,0,0.55)] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <span>Pulihkan Kata Sandi</span>
              )}
            </motion.button>
          </motion.form>
        ) : (
          <motion.div
            key="verify-step"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3.5"
          >
            <div className="rounded-[14px] bg-[#FFF4EB] border border-[#FF6B00]/40 p-3 text-xs text-[#1A1A1A] flex items-start gap-2.5">
              <MailCheck className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Email pemulihan telah diproses!</p>
                {devResetInfo?.devResetCode && (
                  <p className="text-[#5C5750]">
                    Kode dev lokal:{' '}
                    <span className="font-mono font-bold text-[#1A1A1A] bg-white px-1.5 py-0.5 rounded border border-[#1A1A1A]/20">
                      {devResetInfo.devResetCode}
                    </span>
                  </p>
                )}
                {devResetInfo?.previewUrl && (
                  <a
                    href={devResetInfo.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold underline"
                  >
                    Buka pratinjau email <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <form
              onSubmit={handleResetSubmit(onResetPasswordSubmit)}
              noValidate
              className="space-y-3"
            >
              <FormInput
                id="reset-code"
                label="Kode Verifikasi (6 Digit)"
                placeholder="123456"
                maxLength={6}
                error={resetErrors.code?.message}
                {...registerReset('code')}
              />

              <FormInput
                id="reset-new-password"
                label="Kata Sandi Baru"
                isPassword
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword((prev) => !prev)}
                placeholder="Minimal 8 karakter"
                error={resetErrors.newPassword?.message}
                {...newPasswordReg}
                onFocus={() => setIsPasswordFocused(true)}
                onBlur={(e) => {
                  newPasswordReg.onBlur(e);
                  setIsPasswordFocused(false);
                }}
              />

              <FormInput
                id="reset-confirm-password"
                label="Konfirmasi Kata Sandi Baru"
                isPassword
                showPassword={showConfirmPassword}
                onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
                placeholder="Ulangi kata sandi baru"
                error={resetErrors.confirmNewPassword?.message}
                {...confirmNewPasswordReg}
                onFocus={() => setIsPasswordFocused(true)}
                onBlur={(e) => {
                  confirmNewPasswordReg.onBlur(e);
                  setIsPasswordFocused(false);
                }}
              />

              <motion.button
                type="submit"
                disabled={isSubmitting}
                whileHover={{ scale: isSubmitting ? 1 : 1.015 }}
                whileTap={{ scale: isSubmitting ? 1 : 0.975 }}
                className="w-full rounded-[14px] bg-[#1A1A1A] hover:bg-[#333333] disabled:opacity-70 text-white font-display font-semibold text-[16px] py-3.5 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Simpan Kata Sandi Baru</span>
                  </>
                )}
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 flex items-center justify-center gap-3 text-[13px]">
        <Link
          to="/login"
          className="text-[#5C5750] underline underline-offset-4 hover:text-[#1A1A1A] transition-colors"
        >
          Masuk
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
