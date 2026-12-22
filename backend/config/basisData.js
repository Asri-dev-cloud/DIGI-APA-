import mysql from 'mysql2/promise';
import pg from 'pg';
import { runLocalRead, runLocalTransaction } from './localStore.js';

const { Pool: PgPool, types: pgTypes } = pg;

// Pastikan BIGINT (20) dan NUMERIC/DECIMAL (1700) dikembalikan sebagai Number
pgTypes.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));
pgTypes.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));
// DATE (1082) dan TIMESTAMP/TIMESTAMPTZ (1114, 1184) dikembalikan sebagai string
// agar konsisten dengan MySQL (dateStrings: true) & JSON lokal saat di-.slice(0, 10)
pgTypes.setTypeParser(1082, (val) => val);
pgTypes.setTypeParser(1114, (val) => val);
pgTypes.setTypeParser(1184, (val) => val);

const POSTGRES_URL = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '';
const usePostgres = Boolean(POSTGRES_URL);

let pgPool = null;
if (usePostgres) {
  pgPool = new PgPool({
    connectionString: POSTGRES_URL,
    ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
    max: Number(process.env.DB_POOL_MAX) || 10,
  });
}

const mysqlPool = usePostgres
  ? null
  : mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'bumi_hade',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
    dateStrings: true,
  });

let useLocalFallback = false;
let fallbackNoticePrinted = false;

function shouldFallback(error) {
  return ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ER_BAD_DB_ERROR', 'ER_ACCESS_DENIED_ERROR', 'ER_NO_SUCH_TABLE'].includes(
    error?.code
  );
}

function notifyFallback(error) {
  if (!fallbackNoticePrinted) {
    fallbackNoticePrinted = true;
    console.warn(
      `⚠️ Database SQL (${error?.code || 'unavailable'}) tidak aktif. Menggunakan penyimpanan lokal otomatis (backend/data/bumi_hade_db.json).`
    );
  }
}

const JSON_COLUMNS = new Set(['izin_modul', 'rincian_item']);

function normalizeRow(row) {
  if (!row) return null;
  const out = { ...row };
  for (const col of JSON_COLUMNS) {
    if (col in out && typeof out[col] === 'string') {
      try {
        out[col] = JSON.parse(out[col]);
      } catch {
        // leave as-is
      }
    }
  }
  if ('status_aktif' in out) {
    out.status_aktif = Boolean(out.status_aktif);
  }
  return out;
}

function serializeValue(col, val) {
  if (val === undefined) return null;
  if (JSON_COLUMNS.has(col) && typeof val !== 'string' && val !== null) {
    return JSON.stringify(val);
  }
  return val;
}

function assertIdent(name) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(`Invalid SQL identifier: ${name}`);
  }
  return name;
}

function createSqlTx(executor, isPg) {
  const ph = (idx) => (isPg ? `$${idx}` : '?');

  function buildWhere(where = {}, startIdx = 1) {
    const entries = Object.entries(where).filter(([, v]) => v !== undefined);
    if (entries.length === 0) return { clause: '', params: [] };
    const parts = [];
    const params = [];
    let i = startIdx;
    for (const [k, v] of entries) {
      assertIdent(k);
      if (v === null) {
        parts.push(`${k} IS NULL`);
      } else {
        parts.push(`${k} = ${ph(i++)}`);
        params.push(v);
      }
    }
    return { clause: ` WHERE ${parts.join(' AND ')}`, params };
  }

  async function exec(sql, params = []) {
    if (isPg) {
      const res = await executor.query(sql, params);
      return res.rows || [];
    }
    const [rows] = await executor.query(sql, params);
    return rows;
  }

  return {
    async getAll(table, where = {}, options = {}) {
      assertIdent(table);
      const { clause, params } = buildWhere(where, 1);
      let sql = `SELECT * FROM ${table}${clause}`;
      if (options.orderBy) {
        assertIdent(options.orderBy);
        const dir = String(options.orderDir || 'ASC').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
        sql += ` ORDER BY ${options.orderBy} ${dir}`;
      }
      const rows = await exec(sql, params);
      return rows.map(normalizeRow);
    },

    async getOne(table, where = {}) {
      assertIdent(table);
      const { clause, params } = buildWhere(where, 1);
      const sql = `SELECT * FROM ${table}${clause} LIMIT 1`;
      const rows = await exec(sql, params);
      return rows[0] ? normalizeRow(rows[0]) : null;
    },

    async getById(table, id) {
      return this.getOne(table, { id: Number(id) });
    },

    async insert(table, data) {
      assertIdent(table);
      const entries = Object.entries(data).filter(([, v]) => v !== undefined);
      const cols = entries.map(([k]) => assertIdent(k));
      const vals = entries.map(([k, v]) => serializeValue(k, v));
      const placeholders = vals.map((_, idx) => ph(idx + 1));

      if (isPg) {
        const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
        const rows = await exec(sql, vals);
        return normalizeRow(rows[0]);
      } else {
        const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`;
        const result = await exec(sql, vals);
        return this.getById(table, result.insertId);
      }
    },

    async updateById(table, id, patch) {
      assertIdent(table);
      const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
      if (entries.length === 0) return this.getById(table, id);
      const sets = [];
      const vals = [];
      let i = 1;
      for (const [k, v] of entries) {
        assertIdent(k);
        sets.push(`${k} = ${ph(i++)}`);
        vals.push(serializeValue(k, v));
      }
      vals.push(Number(id));

      if (isPg) {
        const sql = `UPDATE ${table} SET ${sets.join(', ')} WHERE id = ${ph(i)} RETURNING *`;
        const rows = await exec(sql, vals);
        return rows[0] ? normalizeRow(rows[0]) : null;
      } else {
        const sql = `UPDATE ${table} SET ${sets.join(', ')} WHERE id = ${ph(i)}`;
        await exec(sql, vals);
        return this.getById(table, id);
      }
    },

    async increment(table, id, col, delta) {
      assertIdent(table);
      assertIdent(col);
      if (isPg) {
        const sql = `UPDATE ${table} SET ${col} = ${col} + $1 WHERE id = $2 RETURNING *`;
        const rows = await exec(sql, [Number(delta), Number(id)]);
        return rows[0] ? normalizeRow(rows[0]) : null;
      } else {
        const sql = `UPDATE ${table} SET ${col} = ${col} + ? WHERE id = ?`;
        await exec(sql, [Number(delta), Number(id)]);
        return this.getById(table, id);
      }
    },

    async deleteById(table, id) {
      assertIdent(table);
      if (isPg) {
        const res = await executor.query(`DELETE FROM ${table} WHERE id = $1`, [Number(id)]);
        return (res.rowCount || 0) > 0;
      } else {
        const [res] = await executor.query(`DELETE FROM ${table} WHERE id = ?`, [Number(id)]);
        return (res.affectedRows || 0) > 0;
      }
    },
  };
}

export async function withTransaction(callback) {
  if (usePostgres) {
    const client = await pgPool.connect();
    const tx = createSqlTx(client, true);
    try {
      await client.query('BEGIN');
      const result = await callback(tx);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  if (useLocalFallback) {
    return runLocalTransaction(callback);
  }

  let conn;
  try {
    conn = await mysqlPool.getConnection();
  } catch (error) {
    if (shouldFallback(error)) {
      useLocalFallback = true;
      notifyFallback(error);
      return runLocalTransaction(callback);
    }
    throw error;
  }

  const tx = createSqlTx(conn, false);
  try {
    await conn.beginTransaction();
    const result = await callback(tx);
    await conn.commit();
    return result;
  } catch (error) {
    if (shouldFallback(error)) {
      useLocalFallback = true;
      notifyFallback(error);
      return runLocalTransaction(callback);
    }
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function withRead(callback) {
  if (usePostgres) {
    const tx = createSqlTx(pgPool, true);
    return callback(tx);
  }
  if (useLocalFallback) {
    return runLocalRead(callback);
  }
  try {
    const tx = createSqlTx(mysqlPool, false);
    return await callback(tx);
  } catch (error) {
    if (shouldFallback(error)) {
      useLocalFallback = true;
      notifyFallback(error);
      return runLocalRead(callback);
    }
    throw error;
  }
}

export async function ensureSchemaCompat() {
  if (!usePostgres || !pgPool) return;
  try {
    await pgPool.query(`
      ALTER TABLE kontak ADD COLUMN IF NOT EXISTS tipe_kontak VARCHAR(30) NOT NULL DEFAULT 'LAINNYA';
      ALTER TABLE kontak ADD COLUMN IF NOT EXISTS warga_id INTEGER REFERENCES warga(id) ON DELETE SET NULL;
      ALTER TABLE kontak ADD COLUMN IF NOT EXISTS nama VARCHAR(120);
      ALTER TABLE kontak ADD COLUMN IF NOT EXISTS no_hp VARCHAR(30);
      ALTER TABLE kontak ADD COLUMN IF NOT EXISTS alamat TEXT;
      ALTER TABLE kontak ADD COLUMN IF NOT EXISTS catatan TEXT;
      ALTER TABLE hutang_piutang ADD COLUMN IF NOT EXISTS sumber_modul VARCHAR(30) NOT NULL DEFAULT 'MANUAL';
      ALTER TABLE hutang_piutang ADD COLUMN IF NOT EXISTS referensi_id INTEGER;
      ALTER TABLE dompet ADD COLUMN IF NOT EXISTS unit_usaha VARCHAR(30) NOT NULL DEFAULT 'MART';
      ALTER TABLE dompet ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE transaksi_kas ADD COLUMN IF NOT EXISTS unit_usaha VARCHAR(30) NOT NULL DEFAULT 'MART';
      UPDATE dompet SET unit_usaha = 'BANK_SAMPAH' WHERE LOWER(nama_akun) LIKE '%sampah%' AND unit_usaha <> 'BANK_SAMPAH';
      UPDATE dompet SET is_default = TRUE WHERE LOWER(nama_akun) IN ('tunai mart', 'qris mart', 'tunai bank sampah', 'qris bank sampah');
      UPDATE transaksi_kas SET unit_usaha = 'BANK_SAMPAH' WHERE sumber_modul = 'BANK_SAMPAH' AND unit_usaha <> 'BANK_SAMPAH';
      ALTER TABLE jenis_sampah DROP CONSTRAINT IF EXISTS bs_kategori_sampah_satuan_check;
      ALTER TABLE jenis_sampah DROP CONSTRAINT IF EXISTS jenis_sampah_satuan_check;
      ALTER TABLE jenis_sampah ADD CONSTRAINT jenis_sampah_satuan_check CHECK (satuan IN ('kg', 'liter', 'pcs'));
    `);
    await pgPool.query(`
      DO $$
      DECLARE
        r RECORD;
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'kontak' AND column_name = 'jenis_kontak') THEN
          UPDATE kontak SET tipe_kontak = COALESCE(NULLIF(tipe_kontak, ''), jenis_kontak, 'LAINNYA') WHERE tipe_kontak = 'LAINNYA' AND jenis_kontak IS NOT NULL;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'kontak' AND column_name = 'nama_kontak') THEN
          UPDATE kontak SET nama = COALESCE(NULLIF(nama, ''), nama_kontak) WHERE (nama IS NULL OR nama = '') AND nama_kontak IS NOT NULL;
        END IF;
        FOR r IN
          SELECT table_name, column_name
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('kontak', 'hutang_piutang', 'cicilan_hutang', 'pesanan', 'transaksi_kas', 'warga')
            AND is_nullable = 'NO'
            AND column_name NOT IN (
              'id', 'tipe_kontak', 'nama',
              'jenis', 'kontak_id', 'tanggal', 'total_nominal', 'sisa_nominal', 'status',
              'hutang_piutang_id', 'nominal', 'akun_id',
              'no_pesanan', 'tanggal_pesan', 'nama_pemesan',
              'no_transaksi', 'kategori_kas',
              'kode_warga', 'nama_warga'
            )
        LOOP
          EXECUTE format('ALTER TABLE %I ALTER COLUMN %I DROP NOT NULL', r.table_name, r.column_name);
        END LOOP;
      END $$;
    `);
  } catch (err) {
    console.warn('Schema compat check warning:', err?.message || err);
  }
}

export async function checkHealth() {
  if (usePostgres) {
    await pgPool.query('SELECT 1');
    return { engine: 'postgresql', connected: true };
  }
  if (useLocalFallback) {
    return { engine: 'local_json', connected: true };
  }
  try {
    await mysqlPool.query('SELECT 1');
    return { engine: 'mysql', connected: true };
  } catch (error) {
    if (shouldFallback(error)) {
      useLocalFallback = true;
      notifyFallback(error);
      return { engine: 'local_json', connected: true };
    }
    throw error;
  }
}

export default { withTransaction, withRead, checkHealth, ensureSchemaCompat };
