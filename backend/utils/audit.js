import pool from '../config/basisData.js';

/**
 * Record critical financial & tenant activities in audit_logs.
 */
export async function logAudit({
  conn = null,
  storeId,
  userId,
  action,
  entityType,
  entityId = null,
  details = null,
}) {
  const executor = conn || pool;
  await executor.query(
    `INSERT INTO log_audit (id_toko, id_pengguna, aksi, tipe_entitas, id_entitas, detail)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      storeId,
      userId,
      action,
      entityType,
      entityId,
      details ? JSON.stringify(details) : null,
    ]
  );
}
