import { useEffect, useState } from 'react';
import { Store, Save, Lock } from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/AppShell';
import { Card, CardHeader, Button } from '../components/ui';
import { api, getApiErrorMessage, getAssetUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function StoreProfilePage() {
  const { store, isOwner, updateStore } = useAuth();
  const [name, setName] = useState(store?.name || '');
  const [address, setAddress] = useState(store?.address || '');
  const [phone, setPhone] = useState(store?.phone || '');
  const [currency, setCurrency] = useState(store?.currency || 'IDR');
  const [logoFile, setLogoFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (store) {
      setName(store.name || '');
      setAddress(store.address || '');
      setPhone(store.phone || '');
      setCurrency(store.currency || 'IDR');
    }
  }, [store]);

  const handleSubmit = async (e) => {
    e.preventDefault();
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

  const previewLogo = logoFile
    ? URL.createObjectURL(logoFile)
    : store?.logo_url
    ? getAssetUrl(store.logo_url)
    : null;

  return (
    <AppShell
      title="Profil & Branding Toko"
      subtitle="Nama usaha, logo, nomor WhatsApp, dan alamat akan tampil otomatis di nota tagihan & Kop Surat laporan resmi."
    >
      <div className="max-w-2xl">
        <Card className="space-y-6">
          <CardHeader
            title="Identitas Usaha"
            subtitle="Lengkapi profil ini agar nota dan laporan PDF terlihat profesional."
          />

          {!isOwner && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-medium text-amber-800 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Hanya Pemilik (Owner) toko yang dapat mengubah profil dan branding usaha.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                {previewLogo ? (
                  <img src={previewLogo} alt="Logo Toko" className="w-full h-full object-cover" />
                ) : (
                  <Store className="w-8 h-8 text-orange-500" />
                )}
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Logo Usaha (JPG / PNG / WebP)
                </label>
                <input
                  type="file"
                  disabled={!isOwner}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-200 file:bg-slate-50 file:font-semibold file:text-slate-700 hover:file:bg-slate-100"
                />
                <p className="text-[11px] text-slate-400">
                  Disarankan rasio persegi (1:1), ukuran maksimal 5 MB.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Toko / UMKM
              </label>
              <input
                required
                disabled={!isOwner}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nomor Telepon / WhatsApp
                </label>
                <input
                  disabled={!isOwner}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mata Uang
                </label>
                <input
                  disabled={!isOwner}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alamat Lengkap Toko
              </label>
              <textarea
                rows={3}
                disabled={!isOwner}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Merdeka No. 10, Bandung"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:outline-none focus:border-orange-500"
              />
            </div>

            {isOwner && (
              <div className="pt-2">
                <Button type="submit" variant="primary" icon={Save} loading={saving}>
                  Simpan Profil Toko
                </Button>
              </div>
            )}
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
