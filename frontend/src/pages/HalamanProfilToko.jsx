import { useEffect, useState } from 'react';
import {
  Store,
  Save,
  Lock,
  Upload,
  Phone,
  MapPin,
  Coins,
  FileText,
  CheckCircle2,
  Circle,
  Eye,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import { Card, Button } from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, getApiErrorMessage, getAssetUrl } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

export default function StoreProfilePage() {
  const { store, isOwner, updateStore } = useAuth();
  const [name, setName] = useState(store?.name || '');
  const [address, setAddress] = useState(store?.address || '');
  const [phone, setPhone] = useState(store?.phone || '');
  const [currency, setCurrency] = useState(store?.currency || 'IDR');
  const [logoFile, setLogoFile] = useState(null);
  const [objectUrl, setObjectUrl] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const syncStore = async () => {
      try {
        const { data } = await api.get('/store');
        if (active && data?.success && data.store) {
          updateStore(data.store);
        }
      } catch {
        // Abaikan jika offline; tetap gunakan state store dari konteks
      }
    };
    syncStore();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncStore();
    };
    window.addEventListener(DATA_CHANGED_EVENT, syncStore);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      window.removeEventListener(DATA_CHANGED_EVENT, syncStore);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [updateStore]);

  useEffect(() => {
    if (store) {
      setName(store.name || '');
      setAddress(store.address || '');
      setPhone(store.phone || '');
      setCurrency(store.currency || 'IDR');
    }
  }, [store]);

  useEffect(() => {
    if (!logoFile) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('address', address);
      formData.append('phone', phone);
      formData.append('currency', currency);
      if (logoFile) formData.append('logo', logoFile);

      const { data } = await api.put('/store', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateStore(data.store);
      setLogoFile(null);
      toast.success(data.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const previewLogo = objectUrl || (store?.logo_url ? getAssetUrl(store.logo_url) : null);

  const completenessItems = [
    { label: 'Logo Usaha', done: Boolean(previewLogo) },
    { label: 'Nama Toko / UMKM', done: Boolean(name.trim()) },
    { label: 'Nomor WhatsApp', done: Boolean(phone.trim()) },
    { label: 'Alamat Lengkap', done: Boolean(address.trim()) },
  ];
  const completedCount = completenessItems.filter((item) => item.done).length;

  return (
    <AppShell
      title="Profil & Branding Toko"
      subtitle="Nama usaha, logo, nomor WhatsApp, dan alamat akan tampil otomatis di nota tagihan & Kop Surat laporan resmi."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Form Identitas Usaha (7 cols) */}
        <Card className="lg:col-span-7 space-y-6" padding="p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFEAD8]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#A3D929]/25 border border-[#A3D929]/50 text-[#0F4C36] flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F4C36] tracking-tight">
                  Identitas Usaha
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Lengkapi profil ini agar nota dan laporan PDF terlihat profesional.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tabular-nums ${
                completedCount === completenessItems.length
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {completedCount}/{completenessItems.length} Lengkap
            </span>
          </div>

          {!isOwner && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-medium text-amber-800 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Hanya Pemilik (Owner) toko yang dapat mengubah profil dan branding usaha.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Logo Upload Row */}
            <div className="pb-5 border-b border-[#EFEAD8] flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-[#FAF7E8] border border-[#E6DFCE] flex items-center justify-center overflow-hidden shrink-0">
                {previewLogo ? (
                  <img src={previewLogo} alt="Logo Toko" className="w-full h-full object-cover" />
                ) : (
                  <Store className="w-8 h-8 text-[#0F4C36]" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <p className="text-xs font-bold text-[#0F4C36]">
                    Logo Usaha (JPG / PNG / WebP)
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Disarankan rasio persegi (1:1), ukuran maksimal 5 MB.
                  </p>
                </div>

                {isOwner && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7E8] hover:bg-[#EFEAD8] text-[#0F4C36] border border-[#E6DFCE] text-xs font-bold px-3.5 py-1.5 transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#0F4C36]" />
                      <span>{previewLogo ? 'Ganti Logo' : 'Unggah Logo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>

                    {logoFile && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3D929]/25 border border-[#A3D929]/50 text-[#0F4C36] text-[11px] font-semibold px-2.5 py-1 max-w-[220px]">
                        <span className="truncate">{logoFile.name}</span>
                        <button
                          type="button"
                          onClick={() => setLogoFile(null)}
                          className="hover:text-[#0F4C36] cursor-pointer shrink-0"
                          title="Batalkan pilihan file"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Nama Toko / UMKM
              </label>
              <input
                required
                disabled={!isOwner}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Surabi Hangat Bandung"
                className="w-full rounded-xl border border-[#E6DFCE] bg-white px-3.5 py-2.5 text-sm text-[#0F4C36] disabled:bg-stone-50 focus:outline-none focus:border-[#0F4C36] transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                  Nomor Telepon / WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    disabled={!isOwner}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full rounded-xl border border-[#E6DFCE] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F4C36] tabular-nums disabled:bg-stone-50 focus:outline-none focus:border-[#0F4C36] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                  Mata Uang
                </label>
                <div className="relative">
                  <Coins className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    disabled={!isOwner}
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFCE] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F4C36] uppercase disabled:bg-stone-50 focus:outline-none focus:border-[#0F4C36] transition-colors"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Alamat Lengkap Toko
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <textarea
                  rows={3}
                  disabled={!isOwner}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Merdeka No. 10, Bandung"
                  className="w-full rounded-xl border border-[#E6DFCE] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F4C36] disabled:bg-stone-50 focus:outline-none focus:border-[#0F4C36] transition-colors"
                />
              </div>
            </div>

            {isOwner && (
              <div className="pt-3 border-t border-[#EFEAD8] flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-stone-500">
                  Perubahan langsung diterapkan ke sidebar &amp; dokumen cetak.
                </p>
                <Button type="submit" variant="primary" icon={Save} loading={saving}>
                  Simpan Profil Toko
                </Button>
              </div>
            )}
          </form>
        </Card>

        {/* Right: Unified Live Branding & Letterhead Preview (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-white border border-[#E6DFCE] shadow-[0_14px_38px_-16px_rgba(15,76,54,0.12)] overflow-hidden">
          {/* Top: Lime Store Identity Banner */}
          <div className="relative bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-6 overflow-hidden">
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern
                  id="profileBasketweave"
                  width="32"
                  height="32"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect x="2" y="2" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                  <rect x="2" y="6.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                  <rect x="2" y="11.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                  <rect x="18" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                  <rect x="22.7" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                  <rect x="27.4" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                  <rect x="2" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                  <rect x="6.7" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                  <rect x="11.4" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
                  <rect x="18" y="18" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                  <rect x="18" y="22.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                  <rect x="18" y="27.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#profileBasketweave)" />
            </svg>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
            />

            <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F4C36]/75">
                <Eye className="w-3.5 h-3.5" />
                Pratinjau Live
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#0F4C36] text-[#A3D929]">
                {currency || 'IDR'}
              </span>
            </div>

            <div className="relative z-10 flex items-center gap-3.5">
              {previewLogo ? (
                <img
                  src={previewLogo}
                  alt={name || 'Logo Toko'}
                  className="w-14 h-14 rounded-2xl bg-white object-cover border-2 border-white shadow-sm shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-[#0F4C36] text-[#A3D929] flex items-center justify-center text-xl font-extrabold shrink-0">
                  {(name || 'K').trim().charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <p className="text-base font-extrabold text-[#0F4C36] truncate">
                  {name || 'Nama Toko Anda'}
                </p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C36]/75 mt-0.5">
                  Manajemen Kas
                </p>
                <p className="text-xs text-[#0F4C36]/85 truncate mt-1">
                  {phone ? `WA: ${phone}` : 'Nomor WhatsApp belum diisi'}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom: Seamless Official Letterhead Preview */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#0F4C36]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F4C36]">
                  Tampilan Kop Surat Laporan
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F06418]">
                Siap Cetak A4
              </span>
            </div>

            <div className="pt-2 border-t border-b border-[#EFEAD8] py-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#FAF7E8] border border-[#E6DFCE] flex items-center justify-center overflow-hidden shrink-0">
                  {previewLogo ? (
                    <img
                      src={previewLogo}
                      alt="Logo Kop Surat"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-5 h-5 text-[#0F4C36]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold uppercase text-[#0F4C36] truncate">
                    {name || 'Nama Usaha Anda'}
                  </p>
                  <p className="text-[11px] text-stone-500 truncate">
                    {address || 'Alamat lengkap usaha belum diisi'}
                  </p>
                  <p className="text-[11px] text-stone-400 tabular-nums">
                    {phone ? `Telp / WA: ${phone}` : 'Telp / WA: -'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-2 border-t border-dashed border-[#E6DFCE] text-stone-500">
                <span className="font-semibold text-[#0F4C36]">LAPORAN KEUANGAN RESMI</span>
                <span className="tabular-nums">Mata Uang: {currency || 'IDR'}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {completenessItems.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center gap-1.5 text-[11px] font-medium py-0.5 ${
                    item.done ? 'text-[#0F4C36]' : 'text-stone-400'
                  }`}
                >
                  {item.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
