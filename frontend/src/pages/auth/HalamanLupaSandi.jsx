import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, MailCheck, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import FormInput from '../../components/InputFormulir';
import { api, getApiErrorMessage } from '../../lib/klienApi';

const recoverySchema = z.object({
  identifier: z.string().trim().min(1, 'Email atau username wajib diisi.'),
  last4Hp: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Masukkan 4 digit terakhir No. HP (4 angka).'),
});

const resetSchema = z
  .object({
    code: z.string().length(6, 'Kode harus 6 digit.').regex(/^\d{6}$/, 'Kode berupa angka.'),
    newPassword: z
      .string()
      .min(6, 'Kata sandi baru minimal 6 karakter.'),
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
  const [sentIdentifier, setSentIdentifier] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [devResetCode, setDevResetCode] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(recoverySchema), mode: 'onChange' });

  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    setValue: setResetValue,
    formState: { errors: resetErrors },
  } = useForm({ resolver: zodResolver(resetSchema), mode: 'onChange' });

  const newPasswordReg = registerReset('newPassword');
  const confirmNewPasswordReg = registerReset('confirmNewPassword');

  const onRecoverSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', values);
      setSentIdentifier(values.identifier);
      setResetToken(data.resetToken || '');
      const code = data.devResetCode || '';
      setDevResetCode(code);
      if (code) {
        setResetValue('code', code, { shouldValidate: true });
      }
      toast.success(data.message || 'Verifikasi berhasil! Silakan buat kata sandi baru.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memverifikasi akun.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onResetPasswordSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        resetToken,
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

  return (
    <div className="pt-0.5">
      <div className="text-center mb-5">
        <h1 className="font-display text-[23px] font-bold text-[#0F4C36]">
          Pemulihan Kata Sandi
        </h1>
        <p className="text-[13px] text-[#436152] mt-1">
          {sentIdentifier
            ? `Buat kata sandi baru untuk akun ${sentIdentifier}`
            : 'Masukkan email/username dan 4 digit terakhir No. HP yang terdaftar.'}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!sentIdentifier ? (
          <motion.form
            key="request"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleSubmit(onRecoverSubmit)}
            noValidate
            className="space-y-4"
          >
            <FormInput
              id="recovery-identifier"
              label="Email atau Username Terdaftar"
              type="text"
              placeholder="nama@contoh.com atau username"
              error={errors.identifier?.message}
              {...register('identifier')}
            />
            <FormInput
              id="recovery-last4hp"
              label="4 Digit Terakhir No. HP"
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="Contoh: 7801"
              error={errors.last4Hp?.message}
              {...register('last4Hp')}
            />
            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={{ scale: isSubmitting ? 1 : 1.015 }}
              whileTap={{ scale: isSubmitting ? 1 : 0.975 }}
              className="w-full rounded-[14px] bg-[#A3D929] hover:bg-[#93C91E] text-[#0F4C36] font-display font-bold text-[18px] py-3.5 shadow-[0_6px_18px_-4px_rgba(163,217,41,0.5)] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verifikasi Akun'}
            </motion.button>
          </motion.form>
        ) : (
          <motion.div
            key="verify"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3.5"
          >
            <div className="rounded-[14px] bg-[#FFF0E6] border border-[#F06418]/40 p-3 text-xs text-[#0F4C36] flex items-start gap-2.5">
              <MailCheck className="w-4 h-4 text-[#F06418] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Akun terverifikasi! Berlaku 15 menit.</p>
                {devResetCode && (
                  <p className="text-[#436152] mt-0.5">
                    Kode verifikasi Anda: <span className="font-mono font-bold">{devResetCode}</span>
                  </p>
                )}
              </div>
            </div>

            <form onSubmit={handleResetSubmit(onResetPasswordSubmit)} className="space-y-3">
              <FormInput
                id="reset-code"
                label="Kode Verifikasi"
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
                placeholder="Minimal 6 karakter"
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
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-[14px] bg-[#0F4C36] hover:bg-[#146346] text-white font-display font-semibold py-3.5 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Simpan Kata Sandi Baru</span>
                  </>
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 flex items-center justify-center gap-3 text-[13px]">
        <Link to="/login" className="text-[#436152] underline underline-offset-4 hover:text-[#0F4C36]">
          Masuk
        </Link>
        <span className="text-[#D6DFC8]">•</span>
        <Link to="/register" className="font-bold text-[#F06418] underline underline-offset-4 hover:text-[#0F4C36]">
          Daftar
        </Link>
      </div>
    </div>
  );
}
