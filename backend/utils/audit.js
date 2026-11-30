import pool from '../config/db.js';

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
    `INSERT INTO audit_logs (store_id, user_id, action, entity_type, entity_id, details)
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
