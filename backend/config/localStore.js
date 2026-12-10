import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DB_DIR, 'bumi_hade_db.json');

export const TABLES = [
  'users',
  'warga',
  'kontak',
  'kas_akun',
  'kas_transaksi',
  'kas_pesanan',
  'kas_pesanan_detail',
  'kas_hutang_piutang',
  'kas_cicilan_hp',
  'kas_anggaran',
  'kas_tagihan_rutin',
  'pos_produk',
  'pos_penjualan',
  'pos_penjualan_detail',
  'bs_kategori_sampah',
  'bs_setoran',
  'bs_setoran_detail',
  'bs_penarikan',
  'bs_mutasi_saldo',
  'bs_jual_pengepul',
];

function createEmptyDb() {
  const counters = {};
  const data = { counters };
  for (const t of TABLES) {
    counters[t] = 0;
    data[t] = [];
  }
  return data;
}

export function loadLocalDb() {
  fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const empty = createEmptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2), 'utf-8');
    return empty;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    const base = createEmptyDb();
    for (const t of TABLES) {
      base[t] = Array.isArray(parsed[t]) ? parsed[t] : [];
      base.counters[t] = Number(parsed.counters?.[t] || base[t].reduce((m, r) => Math.max(m, Number(r.id || 0)), 0));
    }
    return base;
  } catch {
    return createEmptyDb();
  }
}

export function saveLocalDb(db) {
  fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function matchesWhere(row, where = {}) {
  for (const [k, v] of Object.entries(where)) {
    if (v === undefined) continue;
    if (row[k] !== v) return false;
  }
  return true;
}

function createLocalTx(db) {
  const now = () => new Date().toISOString();

  return {
    async getAll(table, where = {}, options = {}) {
      let rows = (db[table] || []).filter((r) => matchesWhere(r, where)).map((r) => structuredClone(r));
      if (options.orderBy) {
        const col = options.orderBy;
        const dir = String(options.orderDir || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
        rows.sort((a, b) => {
          const av = a[col];
          const bv = b[col];
          if (av === bv) return 0;
          if (av === null || av === undefined) return 1;
          if (bv === null || bv === undefined) return -1;
          return av > bv ? dir : -dir;
        });
      }
      return rows;
    },

    async getOne(table, where = {}) {
      const found = (db[table] || []).find((r) => matchesWhere(r, where));
      return found ? structuredClone(found) : null;
    },

    async getById(table, id) {
      const numId = Number(id);
      const found = (db[table] || []).find((r) => Number(r.id) === numId);
      return found ? structuredClone(found) : null;
    },

    async insert(table, data) {
      db.counters[table] = (db.counters[table] || 0) + 1;
      const row = {
        id: db.counters[table],
        ...structuredClone(data),
      };
      if (row.created_at === undefined) row.created_at = now();
      db[table].push(row);
      return structuredClone(row);
    },

    async updateById(table, id, patch) {
      const numId = Number(id);
      const idx = (db[table] || []).findIndex((r) => Number(r.id) === numId);
      if (idx === -1) return null;
      const updated = {
        ...db[table][idx],
        ...structuredClone(patch),
      };
      if ('updated_at' in db[table][idx] || 'updated_at' in patch) {
        updated.updated_at = now();
      }
      db[table][idx] = updated;
      return structuredClone(updated);
    },

    async increment(table, id, col, delta) {
      const numId = Number(id);
      const idx = (db[table] || []).findIndex((r) => Number(r.id) === numId);
      if (idx === -1) return null;
      const current = Number(db[table][idx][col] || 0);
      const next = Number((current + Number(delta)).toFixed(4));
      db[table][idx][col] = next;
      if ('updated_at' in db[table][idx]) {
        db[table][idx].updated_at = now();
      }
      return structuredClone(db[table][idx]);
    },

    async deleteById(table, id) {
      const numId = Number(id);
      const before = (db[table] || []).length;
      db[table] = (db[table] || []).filter((r) => Number(r.id) !== numId);
      return (db[table] || []).length < before;
    },
  };
}

// Simple mutex queue to serialize local transactions safely
let txQueue = Promise.resolve();

export function runLocalTransaction(callback) {
  const run = txQueue.then(async () => {
    const db = loadLocalDb();
    const tx = createLocalTx(db);
    const result = await callback(tx);
    saveLocalDb(db);
    return result;
  });
  txQueue = run.catch(() => {});
  return run;
}

export async function runLocalRead(callback) {
  await txQueue.catch(() => {});
  const db = loadLocalDb();
  const tx = createLocalTx(db);
  return callback(tx);
}
