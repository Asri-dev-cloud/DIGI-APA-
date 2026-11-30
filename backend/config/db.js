import mysql from 'mysql2/promise';
import { runLocalQuery, runLocalTransaction } from './localDbFallback.js';

const mysqlPool = mysql.createPool({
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
 * Execute callback inside an atomic MySQL transaction (BEGIN ... COMMIT / ROLLBACK),
 * or atomic local JSON transaction if MySQL is unavailable.
 */
export async function withTransaction(callback) {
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
