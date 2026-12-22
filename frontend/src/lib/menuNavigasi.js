import {
  ArrowLeftRight,
  Banknote,
  ClipboardList,
  Contact,
  FileBarChart2,
  Package,
  Recycle,
  Scale,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';

/**
 * Mengembalikan daftar grup menu navigasi berdasarkan hak akses modul pengguna.
 * Menggunakan palet warna terpadu SakuBumi (#0F4C36, #F06418, #1664B0).
 */
export function getMenuGroups({ hasModule }) {
  return [
    {
      key: 'kas',
      title: 'Kas & Keuangan',
      shortTitle: 'Kas',
      icon: Wallet,
      prefix: '/kas/',
      show: hasModule('KAS'),
      items: [
        {
          to: '/kas/transaksi',
          label: 'Kas Masuk & Keluar',
          shortLabel: 'Catat Kas',
          badge: 'Utama',
          badgeTone: 'bg-[#0F4C36] text-[#A3D929]',
          icon: ArrowLeftRight,
          tone: 'bg-[#EBF5D6] text-[#0F4C36] border-[#D6DFC8]',
        },
        {
          to: '/kas/pesanan',
          label: 'Pencatatan Pesanan',
          shortLabel: 'Pesanan',
          badge: 'Harian',
          badgeTone: 'bg-[#F06418] text-white',
          icon: ClipboardList,
          tone: 'bg-[#FFF3EC] text-[#F06418] border-[#FADAC7]',
        },
        {
          to: '/kas/dompet',
          label: 'Dompet & Rekening',
          shortLabel: 'Dompet',
          icon: Wallet,
          tone: 'bg-[#EBF5D6] text-[#0F4C36] border-[#D6DFC8]',
        },
        {
          to: '/kas/laporan',
          label: 'Laporan Keuangan',
          shortLabel: 'Laporan Kas',
          icon: FileBarChart2,
          tone: 'bg-[#EAF2FA] text-[#1664B0] border-[#CFE0F2]',
        },
      ],
    },
    {
      key: 'pos',
      title: 'Buruan Sae',
      shortTitle: 'Buruan Sae',
      icon: ShoppingCart,
      prefix: '/pos/',
      show: hasModule('POS'),
      items: [
        {
          to: '/pos/produk',
          label: 'Stok Produk Panen',
          shortLabel: 'Produk Panen',
          badge: 'Stok',
          badgeTone: 'bg-[#0F4C36] text-white',
          icon: Package,
          tone: 'bg-[#EBF5D6] text-[#0F4C36] border-[#D6DFC8]',
        },
      ],
    },
    {
      key: 'bank_sampah',
      title: 'Bank Sampah',
      shortTitle: 'Bank Sampah',
      icon: Recycle,
      prefix: '/bank-sampah/',
      show: hasModule('BANK_SAMPAH'),
      items: [
        {
          to: '/bank-sampah/setoran',
          label: 'Input Setoran Sampah',
          shortLabel: 'Setor Sampah',
          badge: 'Aktif',
          badgeTone: 'bg-[#0F4C36] text-[#A3D929]',
          icon: Scale,
          tone: 'bg-[#EBF5D6] text-[#0F4C36] border-[#D6DFC8]',
        },
        {
          to: '/bank-sampah/penarikan',
          label: 'Saldo Tabungan',
          shortLabel: 'Tabungan',
          icon: Banknote,
          tone: 'bg-[#EBF5D6] text-[#0F4C36] border-[#D6DFC8]',
        },
        {
          to: '/bank-sampah/jual-pengepul',
          label: 'Jual ke Bank Sampah Bersinar',
          shortLabel: 'Jual Pengepul',
          icon: Truck,
          tone: 'bg-[#EBF5D6] text-[#0F4C36] border-[#D6DFC8]',
        },
        {
          to: '/bank-sampah/harga',
          label: 'Master Harga Sampah',
          shortLabel: 'Harga Sampah',
          icon: Tags,
          tone: 'bg-[#FFF3EC] text-[#F06418] border-[#FADAC7]',
        },
      ],
    },
    {
      key: 'master',
      title: 'Master Data',
      shortTitle: 'Data',
      icon: Users,
      prefix: '/master/',
      show: true,
      items: [
        {
          to: '/master/warga',
          label: 'Data Warga',
          shortLabel: 'Data Warga',
          icon: Users,
          tone: 'bg-[#EAF2FA] text-[#1664B0] border-[#CFE0F2]',
        },
        {
          to: '/master/kontak',
          label: 'Data Kontak',
          shortLabel: 'Kontak',
          icon: Contact,
          tone: 'bg-[#EAF2FA] text-[#1664B0] border-[#CFE0F2]',
        },
      ],
    },
  ].filter((g) => g.show);
}
