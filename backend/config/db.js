import mysql from 'mysql2/promise';
import pg from 'pg';
import { runLocalQuery, runLocalTransaction } from './localDbFallback.js';

const { Pool: PgPool, types: pgTypes } = pg;

// Pastikan BIGINT (20) dan NUMERIC/DECIMAL (1700) dikembalikan sebagai Number seperti mysql2
pgTypes.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));
pgTypes.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));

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

function replacePlaceholders(sql) {
  let index = 0;
  let inSingleQuote = false;
  let out = '';

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function toPostgresSql(rawSql) {
  let sql = rawSql
    .replace(/DATE_FORMAT\s*\(\s*([^,]+?)\s*,\s*'%Y-%m-%d'\s*\)/gi, "TO_CHAR($1, 'YYYY-MM-DD')")
    .replace(/\bMONTH\s*\(\s*([^)]+?)\s*\)/gi, 'EXTRACT(MONTH FROM $1)::int')
    .replace(/\bYEAR\s*\(\s*([^)]+?)\s*\)/gi, 'EXTRACT(YEAR FROM $1)::int')
    .replace(
      /ON\s+DUPLICATE\s+KEY\s+UPDATE\s+batas_nominal\s*=\s*VALUES\s*\(\s*batas_nominal\s*\)/gi,
      'ON CONFLICT (id_toko, id_kategori, bulan, tahun) DO UPDATE SET batas_nominal = EXCLUDED.batas_nominal'
    );

  sql = replacePlaceholders(sql);

  const trimmed = sql.trim();
  const isInsert = /^INSERT\s+INTO\b/i.test(trimmed);
  if (isInsert && !/\bRETURNING\b/i.test(trimmed)) {
    sql = `${trimmed.replace(/;+\s*$/, '')} RETURNING id`;
  }

  return { sql, isInsert, isWrite: /^(INSERT|UPDATE|DELETE)\b/i.test(trimmed) };
}

async function runPgQuery(clientOrPool, rawSql, params = []) {
  const { sql, isInsert, isWrite } = toPostgresSql(rawSql);
  const result = await clientOrPool.query(sql, params);

  if (isInsert) {
    return [{ insertId: result.rows?.[0]?.id ?? null, affectedRows: result.rowCount ?? 0 }];
  }
  if (isWrite) {
    return [{ affectedRows: result.rowCount ?? 0 }];
  }
  return [result.rows];
}

const mysqlPool = usePostgres
  ? null
  : mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'digi_karya_finance',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      decimalNumbers: true,
    });

let useLocalFallback = false;
let fallbackNoticePrinted = false;

function shouldFallback(error) {
  return ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ER_BAD_DB_ERROR', 'ER_ACCESS_DENIED_ERROR'].includes(
    error?.code
  );
}

function notifyFallback(error) {
  if (!fallbackNoticePrinted) {
    fallbackNoticePrinted = true;
    console.warn(
      `⚠️ MySQL (${error?.code || 'unavailable'}) tidak aktif di ${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 3306}. Menggunakan penyimpanan lokal otomatis (backend/data/local_finance_db.json).`
    );
  }
}

const pool = {
  async query(sql, params = []) {
    if (usePostgres) {
      return runPgQuery(pgPool, sql, params);
    }
    if (useLocalFallback) {
      return runLocalQuery(sql, params);
    }
    try {
      return await mysqlPool.query(sql, params);
    } catch (error) {
      if (shouldFallback(error)) {
        useLocalFallback = true;
        notifyFallback(error);
        return runLocalQuery(sql, params);
      }
      throw error;
    }
  },
};

/**
 * Execute callback inside an atomic transaction (PostgreSQL / MySQL),
 * or atomic local JSON transaction if MySQL is unavailable locally.
 */
export async function withTransaction(callback) {
  if (usePostgres) {
    const client = await pgPool.connect();
    const txConn = {
      query: (sql, params = []) => runPgQuery(client, sql, params),
    };
    try {
      await client.query('BEGIN');
      const result = await callback(txConn);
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

  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export default pool;
