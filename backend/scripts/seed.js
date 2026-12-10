import 'dotenv/config';
import { ensureSeeded } from '../utils/seedData.js';

async function main() {
  await ensureSeeded();
  console.log('✅ Seeding data awal Sistem Manajemen Bumi Hade selesai.');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Gagal menjalankan seed:', err);
  process.exit(1);
});
