export const DEFAULT_CATEGORIES = [
  { name: 'Penjualan Produk', type: 'in' },
  { name: 'Jasa & Layanan', type: 'in' },
  { name: 'Penerimaan Piutang', type: 'in' },
  { name: 'Modal & Pemasukan Lain', type: 'in' },
  { name: 'Belanja Bahan Baku', type: 'out' },
  { name: 'Operasional & Listrik', type: 'out' },
  { name: 'Gaji & Upah Tim', type: 'out' },
  { name: 'Sewa & Peralatan', type: 'out' },
  { name: 'Pembayaran Hutang', type: 'out' },
];

/**
 * Seeds default wallet & default income/expense categories for a newly registered UMKM store.
 */
export async function seedStoreDefaults(conn, storeId) {
  await conn.query(
    `INSERT INTO wallets (store_id, name, type, balance) VALUES (?, ?, ?, ?)`,
    [storeId, 'Kas Tunai', 'cash', 0]
  );

  for (const cat of DEFAULT_CATEGORIES) {
    await conn.query(
      `INSERT INTO categories (store_id, name, type, is_default) VALUES (?, ?, ?, 1)`,
      [storeId, cat.name, cat.type]
    );
  }
}
