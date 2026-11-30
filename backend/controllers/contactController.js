import pool from '../config/db.js';
import { logAudit } from '../utils/audit.js';

function normalizeStr(v) {
  return String(v || '').trim().toLowerCase();
}

export async function listContacts(req, res) {
  try {
    const storeId = req.user.store_id;
    const [contacts] = await pool.query(
      'SELECT id, store_id, name, type, phone, email, address, notes, created_at FROM contacts WHERE store_id = ? ORDER BY name ASC',
      [storeId]
    );
    const [debts] = await pool.query(
      `SELECT id, store_id, type, contact_name, contact_phone,
              total_amount, remaining_amount,
              DATE_FORMAT(due_date, '%Y-%m-%d') AS due_date,
              status, description, created_at
       FROM debts WHERE store_id = ?`,
      [storeId]
    );

    const enriched = contacts.map((c) => {
      const cName = normalizeStr(c.name);
      const cPhone = String(c.phone || '').replace(/\D/g, '');
      const matchingDebts = debts.filter((d) => {
        const dName = normalizeStr(d.contact_name);
        const dPhone = String(d.contact_phone || '').replace(/\D/g, '');
        return dName === cName || (cPhone && dPhone && cPhone === dPhone);
      });

      const totalReceivable = matchingDebts
        .filter((d) => d.type === 'receivable' && d.status !== 'paid')
        .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);
      const totalPayable = matchingDebts
        .filter((d) => d.type === 'payable' && d.status !== 'paid')
        .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);

      return {
        ...c,
        total_receivable: totalReceivable,
        total_payable: totalPayable,
        active_debt_count: matchingDebts.filter((d) => d.status !== 'paid').length,
        total_debt_count: matchingDebts.length,
      };
    });

    return res.json({ success: true, contacts: enriched });
  } catch (error) {
    console.error('listContacts error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat data kontak.' });
  }
}

export async function getContactDetail(req, res) {
  try {
    const { id } = req.params;
    const storeId = req.user.store_id;

    const [rows] = await pool.query(
      'SELECT * FROM contacts WHERE id = ? AND store_id = ?',
      [id, storeId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Kontak tidak ditemukan.' });
    }
    const contact = rows[0];
    const cName = normalizeStr(contact.name);
    const cPhone = String(contact.phone || '').replace(/\D/g, '');

    const [debts] = await pool.query(
      `SELECT id, store_id, type, contact_name, contact_phone,
              total_amount, remaining_amount,
              DATE_FORMAT(due_date, '%Y-%m-%d') AS due_date,
              status, description, created_at
       FROM debts WHERE store_id = ?`,
      [storeId]
    );

    const [payments] = await pool.query(
      `SELECT dp.id, dp.debt_id, dp.wallet_id, dp.amount,
              DATE_FORMAT(dp.payment_date, '%Y-%m-%d') AS payment_date,
              dp.note, w.name AS wallet_name
       FROM debt_payments dp
       JOIN wallets w ON w.id = dp.wallet_id
       WHERE dp.store_id = ?
       ORDER BY dp.payment_date DESC, dp.id DESC`,
      [storeId]
    );

    const [transactions] = await pool.query(
      `SELECT id, store_id, wallet_id, to_wallet_id, category_id, user_id, type, amount, description, receipt_url,
              DATE_FORMAT(transaction_date, '%Y-%m-%d') AS transaction_date, created_at
       FROM transactions WHERE store_id = ?`,
      [storeId]
    );
    const [wallets] = await pool.query('SELECT id, name FROM wallets WHERE store_id = ?', [storeId]);
    const [categories] = await pool.query('SELECT id, name FROM categories WHERE store_id = ?', [storeId]);

    const walletMap = Object.fromEntries(wallets.map((w) => [w.id, w.name]));
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

    const contactDebts = debts
      .filter((d) => {
        const dName = normalizeStr(d.contact_name);
        const dPhone = String(d.contact_phone || '').replace(/\D/g, '');
        return dName === cName || (cPhone && dPhone && cPhone === dPhone);
      })
      .map((d) => ({
        ...d,
        payments: payments.filter((p) => Number(p.debt_id) === Number(d.id)),
      }));

    const relatedTx = transactions
      .filter((t) => normalizeStr(t.description).includes(cName))
      .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id)
      .map((t) => ({
        ...t,
        wallet_name: walletMap[t.wallet_id] || 'Dompet',
        category_name: catMap[t.category_id] || (t.type === 'transfer' ? 'Transfer Dompet' : 'Umum'),
      }));

    const totalReceivable = contactDebts
      .filter((d) => d.type === 'receivable' && d.status !== 'paid')
      .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);
    const totalPayable = contactDebts
      .filter((d) => d.type === 'payable' && d.status !== 'paid')
      .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);

    return res.json({
      success: true,
      contact: {
        ...contact,
        total_receivable: totalReceivable,
        total_payable: totalPayable,
      },
      debts: contactDebts,
      transactions: relatedTx,
    });
  } catch (error) {
    console.error('getContactDetail error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat detail kontak.' });
  }
}

export async function createContact(req, res) {
  try {
    const { name, type = 'customer', phone, email, address, notes } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama kontak wajib diisi.' });
    }
    if (!['customer', 'supplier', 'both'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Tipe kontak tidak valid.' });
    }

    const [insert] = await pool.query(
      `INSERT INTO contacts (store_id, name, type, phone, email, address, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.store_id,
        String(name).trim(),
        type,
        phone ? String(phone).trim() : null,
        email ? String(email).trim() : null,
        address ? String(address).trim() : null,
        notes ? String(notes).trim() : null,
      ]
    );

    await logAudit({
      storeId: req.user.store_id,
      userId: req.user.id,
      action: 'CONTACT_CREATED',
      entityType: 'contact',
      entityId: insert.insertId,
      details: { name: String(name).trim(), type },
    });

    const [rows] = await pool.query('SELECT * FROM contacts WHERE id = ? AND store_id = ?', [
      insert.insertId,
      req.user.store_id,
    ]);

    return res.status(201).json({
      success: true,
      message: 'Kontak berhasil ditambahkan.',
      contact: rows[0],
    });
  } catch (error) {
    console.error('createContact error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan kontak.' });
  }
}

export async function updateContact(req, res) {
  try {
    const { id } = req.params;
    const { name, type = 'customer', phone, email, address, notes } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Nama kontak wajib diisi.' });
    }
    if (!['customer', 'supplier', 'both'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Tipe kontak tidak valid.' });
    }

    const [result] = await pool.query(
      `UPDATE contacts SET name = ?, type = ?, phone = ?, email = ?, address = ?, notes = ?
       WHERE id = ? AND store_id = ?`,
      [
        String(name).trim(),
        type,
        phone ? String(phone).trim() : null,
        email ? String(email).trim() : null,
        address ? String(address).trim() : null,
        notes ? String(notes).trim() : null,
        id,
        req.user.store_id,
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Kontak tidak ditemukan.' });
    }

    const [rows] = await pool.query('SELECT * FROM contacts WHERE id = ? AND store_id = ?', [
      id,
      req.user.store_id,
    ]);

    return res.json({
      success: true,
      message: 'Data kontak diperbarui.',
      contact: rows[0],
    });
  } catch (error) {
    console.error('updateContact error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui kontak.' });
  }
}

export async function deleteContact(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      'DELETE FROM contacts WHERE id = ? AND store_id = ?',
      [id, req.user.store_id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Kontak tidak ditemukan.' });
    }
    return res.json({ success: true, message: 'Kontak berhasil dihapus.' });
  } catch (error) {
    console.error('deleteContact error:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kontak.' });
  }
}
