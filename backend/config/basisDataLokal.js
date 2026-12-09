import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DB_DIR, 'local_finance_db.json');

const EMPTY_DB = {
  counters: {
    stores: 0,
    users: 0,
    wallets: 0,
    categories: 0,
    transactions: 0,
    debts: 0,
    debt_payments: 0,
    budgets: 0,
    recurring_bills: 0,
    contacts: 0,
    audit_logs: 0,
    personal_finances: 0,
  },
  stores: [],
  users: [],
  wallets: [],
  categories: [],
  transactions: [],
  debts: [],
  debt_payments: [],
  budgets: [],
  recurring_bills: [],
  contacts: [],
  audit_logs: [],
  personal_finances: [],
};

function loadDb() {
  fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
    return structuredClone(EMPTY_DB);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    const base = structuredClone(EMPTY_DB);
    return {
      ...base,
      ...parsed,
      counters: { ...base.counters, ...(parsed.counters || {}) },
    };
  } catch {
    return structuredClone(EMPTY_DB);
  }
}

function saveDb(db) {
  fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function nextId(db, table) {
  db.counters[table] = (db.counters[table] || 0) + 1;
  return db.counters[table];
}

function nowIso() {
  return new Date().toISOString();
}

function normSql(sql) {
  return sql.replace(/\s+/g, ' ').trim();
}

function extractMonthYear(dateStr) {
  const [y, m] = String(dateStr || '').split('-').map(Number);
  return { year: y || 0, month: m || 0 };
}

/**
 * Lightweight local JSON-backed query executor compatible with Indonesian schema queries
 * when a MySQL server is not running locally.
 */
export function runLocalQuery(sql, params = [], activeDb = null) {
  const db = activeDb || loadDb();
  const s = normSql(sql);
  const persist = () => {
    if (!activeDb) saveDb(db);
  };

  // Ping
  if (/^SELECT 1$/i.test(s)) {
    return [[{ 1: 1 }]];
  }

  // ===== TOKO (stores) =====
  if (/^INSERT INTO toko/i.test(s)) {
    const id = nextId(db, 'stores');
    const row = {
      id,
      name: params[0],
      logo_url: null,
      address: params[1] || null,
      phone: params[2] || null,
      currency: 'IDR',
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.stores.push(row);
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT .* FROM toko WHERE id = \?/i.test(s)) {
    const row = db.stores.find((x) => Number(x.id) === Number(params[0]));
    return [row ? [row] : []];
  }

  if (/^UPDATE toko SET/i.test(s)) {
    const storeId = Number(params[5]);
    const idx = db.stores.findIndex((x) => Number(x.id) === storeId);
    if (idx === -1) return [{ affectedRows: 0 }];
    db.stores[idx] = {
      ...db.stores[idx],
      name: params[0],
      logo_url: params[1],
      address: params[2],
      phone: params[3],
      currency: params[4],
      updated_at: nowIso(),
    };
    persist();
    return [{ affectedRows: 1 }];
  }

  // ===== PENGGUNA (users) =====
  if (/^SELECT id FROM pengguna WHERE email = \?/i.test(s)) {
    const email = String(params[0]).toLowerCase();
    const row = db.users.find((u) => u.email.toLowerCase() === email);
    return [row ? [{ id: row.id }] : []];
  }

  if (/^SELECT id, id_toko AS store_id, nama AS name, email, peran AS role, aktif AS is_active FROM pengguna WHERE id = \? AND id_toko = \?/i.test(s)) {
    const row = db.users.find(
      (u) => Number(u.id) === Number(params[0]) && Number(u.store_id) === Number(params[1])
    );
    return [row ? [row] : []];
  }

  if (/^SELECT u\.id, u\.id_toko AS store_id, .* FROM pengguna u JOIN toko s/i.test(s)) {
    const email = String(params[0]).toLowerCase();
    const u = db.users.find((x) => x.email.toLowerCase() === email);
    if (!u) return [[]];
    const st = db.stores.find((x) => Number(x.id) === Number(u.store_id));
    if (!st) return [[]];
    return [[{
      ...u,
      store_name: st.name,
      logo_url: st.logo_url,
      address: st.address,
      phone: st.phone,
      currency: st.currency,
    }]];
  }

  if (/^SELECT id, kode_reset AS reset_code, kedaluwarsa_reset AS reset_expires_at FROM pengguna WHERE email = \?/i.test(s)) {
    const email = String(params[0]).toLowerCase();
    const u = db.users.find((x) => x.email.toLowerCase() === email);
    return [u ? [{ id: u.id, reset_code: u.reset_code, reset_expires_at: u.reset_expires_at }] : []];
  }

  if (/^SELECT id, nama AS name, email, peran AS role, aktif AS is_active, dibuat_pada AS created_at FROM pengguna WHERE id_toko = \?/i.test(s)) {
    const storeId = Number(params[0]);
    const list = db.users
      .filter((u) => Number(u.store_id) === storeId)
      .sort((a, b) => (a.role === b.role ? a.id - b.id : a.role === 'owner' ? -1 : 1));
    return [list];
  }

  if (/^SELECT id, peran AS role, aktif AS is_active FROM pengguna WHERE id = \? AND id_toko = \?/i.test(s)) {
    const u = db.users.find(
      (x) => Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1])
    );
    return [u ? [{ id: u.id, role: u.role, is_active: u.is_active }] : []];
  }

  if (/^INSERT INTO pengguna/i.test(s)) {
    const id = nextId(db, 'users');
    const isTeamInsert = params.length === 5;
    const row = {
      id,
      store_id: Number(params[0]),
      name: params[1],
      email: params[2],
      password_hash: params[3],
      role: isTeamInsert ? params[4] : 'owner',
      is_active: 1,
      reset_code: null,
      reset_expires_at: null,
      created_at: nowIso(),
    };
    db.users.push(row);
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^UPDATE pengguna SET kode_reset = \?, kedaluwarsa_reset = \? WHERE id = \?/i.test(s)) {
    const u = db.users.find((x) => Number(x.id) === Number(params[2]));
    if (!u) return [{ affectedRows: 0 }];
    u.reset_code = params[0];
    u.reset_expires_at = params[1];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^UPDATE pengguna SET kata_sandi_hash = \?, kode_reset = NULL/i.test(s)) {
    const u = db.users.find((x) => Number(x.id) === Number(params[1]));
    if (!u) return [{ affectedRows: 0 }];
    u.password_hash = params[0];
    u.reset_code = null;
    u.reset_expires_at = null;
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^UPDATE pengguna SET peran = \?, aktif = \? WHERE id = \? AND id_toko = \?/i.test(s)) {
    const u = db.users.find(
      (x) => Number(x.id) === Number(params[2]) && Number(x.store_id) === Number(params[3])
    );
    if (!u) return [{ affectedRows: 0 }];
    u.role = params[0];
    u.is_active = params[1];
    persist();
    return [{ affectedRows: 1 }];
  }

  // ===== DOMPET (wallets) =====
  if (/^INSERT INTO dompet/i.test(s)) {
    const id = nextId(db, 'wallets');
    const row = {
      id,
      store_id: Number(params[0]),
      name: params[1],
      type: params[2] || 'cash',
      balance: Number(params[3] || 0),
      created_at: nowIso(),
    };
    db.wallets.push(row);
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT .* FROM dompet WHERE id_toko = \?/i.test(s)) {
    const list = db.wallets.filter((w) => Number(w.store_id) === Number(params[0]));
    return [list];
  }

  if (/^SELECT .* FROM dompet WHERE id = \? AND id_toko = \?/i.test(s)) {
    const w = db.wallets.find(
      (x) => Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1])
    );
    return [w ? [w] : []];
  }

  if (/^UPDATE dompet SET nama = \?, tipe = \? WHERE id = \? AND id_toko = \?/i.test(s)) {
    const w = db.wallets.find(
      (x) => Number(x.id) === Number(params[2]) && Number(x.store_id) === Number(params[3])
    );
    if (!w) return [{ affectedRows: 0 }];
    w.name = params[0];
    w.type = params[1];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^UPDATE dompet SET saldo = saldo - \?/i.test(s)) {
    const w = db.wallets.find(
      (x) => Number(x.id) === Number(params[1]) && Number(x.store_id) === Number(params[2])
    );
    if (!w) return [{ affectedRows: 0 }];
    w.balance = Number(w.balance) - Number(params[0]);
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^UPDATE dompet SET saldo = saldo \+ \?/i.test(s)) {
    const w = db.wallets.find(
      (x) => Number(x.id) === Number(params[1]) && Number(x.store_id) === Number(params[2])
    );
    if (!w) return [{ affectedRows: 0 }];
    w.balance = Number(w.balance) + Number(params[0]);
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM dompet WHERE id = \? AND id_toko = \?/i.test(s)) {
    const before = db.wallets.length;
    db.wallets = db.wallets.filter(
      (x) => !(Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1]))
    );
    persist();
    return [{ affectedRows: before - db.wallets.length }];
  }

  // ===== KATEGORI (categories) =====
  if (/^INSERT INTO kategori/i.test(s)) {
    const id = nextId(db, 'categories');
    const isDefault = s.includes(', 1)') ? 1 : 0;
    db.categories.push({
      id,
      store_id: Number(params[0]),
      name: params[1],
      type: params[2],
      is_default: isDefault,
      created_at: nowIso(),
    });
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT id FROM kategori WHERE id_toko = \? AND tipe = \? AND nama = \?/i.test(s)) {
    const c = db.categories.find(
      (x) => Number(x.store_id) === Number(params[0]) && x.type === params[1] && x.name === params[2]
    );
    return [c ? [{ id: c.id }] : []];
  }

  if (/^SELECT .* FROM kategori WHERE id_toko = \?/i.test(s)) {
    let list = db.categories.filter((c) => Number(c.store_id) === Number(params[0]));
    if (s.includes('AND tipe = ?') && params[1]) {
      list = list.filter((c) => c.type === params[1]);
    } else {
      const tipeMatch = s.match(/AND\s+tipe\s*=\s*['"](in|out)['"]/i);
      if (tipeMatch) {
        list = list.filter((c) => c.type === tipeMatch[1].toLowerCase());
      }
    }
    const likeMatch = s.match(/AND\s+nama\s+LIKE\s+['"]%([^%'"]+)%['"]/i);
    if (likeMatch) {
      const kw = likeMatch[1].toLowerCase();
      list = list.filter((c) => String(c.name || '').toLowerCase().includes(kw));
    }
    list.sort((a, b) => a.type.localeCompare(b.type) || b.is_default - a.is_default || a.name.localeCompare(b.name));
    return [list];
  }

  if (/^SELECT .* FROM kategori WHERE id = \? AND id_toko = \?/i.test(s)) {
    const c = db.categories.find((x) => {
      const matchBase = Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1]);
      if (!matchBase) return false;
      if (/tipe\s*=\s*['"]out['"]/i.test(s)) return x.type === 'out';
      if (/tipe\s*=\s*['"]in['"]/i.test(s)) return x.type === 'in';
      return true;
    });
    return [c ? [c] : []];
  }

  if (/^UPDATE kategori SET nama = \?, tipe = \? WHERE id = \? AND id_toko = \?/i.test(s)) {
    const c = db.categories.find(
      (x) => Number(x.id) === Number(params[2]) && Number(x.store_id) === Number(params[3])
    );
    if (!c) return [{ affectedRows: 0 }];
    c.name = params[0];
    c.type = params[1];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM kategori WHERE id = \? AND id_toko = \?/i.test(s)) {
    const catId = Number(params[0]);
    const storeId = Number(params[1]);
    const before = db.categories.length;
    db.categories = db.categories.filter(
      (x) => !(Number(x.id) === catId && Number(x.store_id) === storeId)
    );
    if (db.categories.length < before) {
      db.transactions.forEach((t) => {
        if (Number(t.store_id) === storeId && Number(t.category_id) === catId) {
          t.category_id = null;
        }
      });
      db.budgets = db.budgets.filter(
        (b) => !(Number(b.store_id) === storeId && Number(b.category_id) === catId)
      );
    }
    persist();
    return [{ affectedRows: before - db.categories.length }];
  }

  // ===== TRANSAKSI (transactions) =====
  if (/^SELECT id FROM transaksi WHERE \(id_dompet = \? OR id_dompet_tujuan = \?\) AND id_toko = \?/i.test(s)) {
    const wid = Number(params[0]);
    const storeId = Number(params[2]);
    const found = db.transactions.find(
      (t) => Number(t.store_id) === storeId && (Number(t.wallet_id) === wid || Number(t.to_wallet_id) === wid)
    );
    return [found ? [{ id: found.id }] : []];
  }

  if (/^INSERT INTO transaksi/i.test(s)) {
    const id = nextId(db, 'transactions');
    let row;
    if (s.includes('id_dompet_tujuan')) {
      row = {
        id,
        store_id: Number(params[0]),
        wallet_id: Number(params[1]),
        to_wallet_id: Number(params[2]),
        category_id: null,
        user_id: Number(params[3]),
        type: 'transfer',
        amount: Number(params[4]),
        description: params[5] || null,
        receipt_url: null,
        transaction_date: params[6],
        created_at: nowIso(),
      };
    } else if (s.includes('url_nota')) {
      row = {
        id,
        store_id: Number(params[0]),
        wallet_id: Number(params[1]),
        to_wallet_id: null,
        category_id: params[2] ? Number(params[2]) : null,
        user_id: Number(params[3]),
        type: params[4],
        amount: Number(params[5]),
        description: params[6] || null,
        receipt_url: params[7] || null,
        transaction_date: params[8],
        created_at: nowIso(),
      };
    } else {
      row = {
        id,
        store_id: Number(params[0]),
        wallet_id: Number(params[1]),
        to_wallet_id: null,
        category_id: params[2] ? Number(params[2]) : null,
        user_id: Number(params[3]),
        type: params[4],
        amount: Number(params[5]),
        description: params[6] || null,
        receipt_url: null,
        transaction_date: params[7],
        created_at: nowIso(),
      };
    }
    db.transactions.push(row);
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT .* FROM transaksi WHERE id = \? AND id_toko = \?/i.test(s)) {
    const tx = db.transactions.find(
      (x) => Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1])
    );
    return [tx ? [tx] : []];
  }

  if (/^UPDATE transaksi SET/i.test(s)) {
    const tx = db.transactions.find(
      (x) => Number(x.id) === Number(params[7]) && Number(x.store_id) === Number(params[8])
    );
    if (!tx) return [{ affectedRows: 0 }];
    tx.wallet_id = Number(params[0]);
    tx.category_id = params[1] ? Number(params[1]) : null;
    tx.type = params[2];
    tx.amount = Number(params[3]);
    tx.description = params[4];
    tx.receipt_url = params[5];
    tx.transaction_date = params[6];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM transaksi WHERE id = \? AND id_toko = \?/i.test(s)) {
    const before = db.transactions.length;
    db.transactions = db.transactions.filter(
      (x) => !(Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1]))
    );
    persist();
    return [{ affectedRows: before - db.transactions.length }];
  }

  // Filtered listTransactions
  if (/^SELECT t\.id, t\.id_toko AS store_id, t\.id_dompet AS wallet_id/i.test(s)) {
    const storeId = Number(params[0]);
    let idx = 1;
    let list = db.transactions.filter((t) => Number(t.store_id) === storeId);

    if (s.includes('t.tanggal_transaksi >= ?')) {
      const sd = params[idx++];
      list = list.filter((t) => t.transaction_date >= sd);
    }
    if (s.includes('t.tanggal_transaksi <= ?')) {
      const ed = params[idx++];
      list = list.filter((t) => t.transaction_date <= ed);
    }
    if (s.includes('t.id_dompet = ? OR t.id_dompet_tujuan = ?')) {
      const wid = Number(params[idx++]);
      idx++;
      list = list.filter((t) => Number(t.wallet_id) === wid || Number(t.to_wallet_id) === wid);
    }
    if (s.includes('t.id_kategori = ?')) {
      const cid = Number(params[idx++]);
      list = list.filter((t) => Number(t.category_id) === cid);
    }
    if (s.includes('t.tipe = ?')) {
      const tp = params[idx++];
      list = list.filter((t) => t.type === tp);
    }

    const enriched = list
      .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id)
      .slice(0, 250)
      .map((t) => {
        const w = db.wallets.find((x) => Number(x.id) === Number(t.wallet_id));
        const tw = t.to_wallet_id ? db.wallets.find((x) => Number(x.id) === Number(t.to_wallet_id)) : null;
        const c = t.category_id ? db.categories.find((x) => Number(x.id) === Number(t.category_id)) : null;
        const u = db.users.find((x) => Number(x.id) === Number(t.user_id));
        return {
          ...t,
          wallet_name: w?.name || 'Dompet',
          to_wallet_name: tw?.name || null,
          category_name: c?.name || null,
          actor_name: u?.name || 'Pengguna',
        };
      });

    return [enriched];
  }

  // ===== HUTANG PIUTANG & PEMBAYARAN HUTANG (debts & debt_payments) =====
  if (/^INSERT INTO hutang_piutang/i.test(s)) {
    const id = nextId(db, 'debts');
    db.debts.push({
      id,
      store_id: Number(params[0]),
      type: params[1],
      contact_name: params[2],
      contact_phone: params[3],
      total_amount: Number(params[4]),
      remaining_amount: Number(params[5]),
      due_date: params[6],
      status: 'unpaid',
      description: params[7],
      created_at: nowIso(),
    });
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT .* FROM hutang_piutang WHERE id = \? AND id_toko = \?/i.test(s)) {
    const d = db.debts.find(
      (x) => Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1])
    );
    return [d ? [d] : []];
  }

  if (/^SELECT .* FROM hutang_piutang WHERE id_toko = \?/i.test(s)) {
    const storeId = Number(params[0]);
    let idx = 1;
    let list = db.debts.filter((d) => Number(d.store_id) === storeId);
    if (s.includes('AND tipe = ?')) {
      const tp = params[idx++];
      list = list.filter((d) => d.type === tp);
    }
    if (s.includes('AND status = ?')) {
      const st = params[idx++];
      list = list.filter((d) => d.status === st);
    }
    const order = { unpaid: 1, partial: 2, paid: 3 };
    list.sort((a, b) => (order[a.status] || 9) - (order[b.status] || 9) || b.id - a.id);
    return [list];
  }

  if (/^SELECT dp\.id, dp\.id_hutang AS debt_id/i.test(s)) {
    const storeId = Number(params[0]);
    const list = db.debt_payments
      .filter((p) => Number(p.store_id) === storeId)
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id)
      .map((p) => {
        const w = db.wallets.find((x) => Number(x.id) === Number(p.wallet_id));
        return { ...p, wallet_name: w?.name || 'Dompet' };
      });
    return [list];
  }

  if (/^INSERT INTO pembayaran_hutang/i.test(s)) {
    const id = nextId(db, 'debt_payments');
    db.debt_payments.push({
      id,
      store_id: Number(params[0]),
      debt_id: Number(params[1]),
      wallet_id: Number(params[2]),
      amount: Number(params[3]),
      payment_date: params[4],
      note: params[5],
      created_at: nowIso(),
    });
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^UPDATE hutang_piutang SET sisa_nominal = \?, status = \? WHERE id = \? AND id_toko = \?/i.test(s)) {
    const d = db.debts.find(
      (x) => Number(x.id) === Number(params[2]) && Number(x.store_id) === Number(params[3])
    );
    if (!d) return [{ affectedRows: 0 }];
    d.remaining_amount = Number(params[0]);
    d.status = params[1];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM hutang_piutang WHERE id = \? AND id_toko = \?/i.test(s)) {
    const debtId = Number(params[0]);
    const storeId = Number(params[1]);
    const before = db.debts.length;
    db.debts = db.debts.filter(
      (x) => !(Number(x.id) === debtId && Number(x.store_id) === storeId)
    );
    if (db.debts.length < before) {
      db.debt_payments = db.debt_payments.filter(
        (p) => !(Number(p.debt_id) === debtId && Number(p.store_id) === storeId)
      );
    }
    persist();
    return [{ affectedRows: before - db.debts.length }];
  }

  // ===== ANGGARAN & TAGIHAN RUTIN (budgets & recurring_bills) =====
  if (/^SELECT c\.id AS category_id/i.test(s)) {
    const month = Number(params[0]);
    const year = Number(params[1]);
    const storeId = Number(params[4]);
    const outCats = db.categories
      .filter((c) => Number(c.store_id) === storeId && c.type === 'out')
      .sort((a, b) => a.name.localeCompare(b.name));

    const result = outCats.map((c) => {
      const b = db.budgets.find(
        (x) =>
          Number(x.store_id) === storeId &&
          Number(x.category_id) === Number(c.id) &&
          Number(x.month) === month &&
          Number(x.year) === year
      );
      const spent = db.transactions
        .filter((t) => {
          if (Number(t.store_id) !== storeId || t.type !== 'out' || Number(t.category_id) !== Number(c.id)) {
            return false;
          }
          const ym = extractMonthYear(t.transaction_date);
          return ym.month === month && ym.year === year;
        })
        .reduce((acc, t) => acc + Number(t.amount), 0);

      return {
        category_id: c.id,
        category_name: c.name,
        budget_id: b?.id || null,
        amount_limit: Number(b?.amount_limit || 0),
        spent_amount: spent,
      };
    });
    return [result];
  }

  if (/^INSERT INTO anggaran/i.test(s)) {
    const [storeId, categoryId, limit, month, year] = params.map(Number);
    const existing = db.budgets.find(
      (x) =>
        Number(x.store_id) === storeId &&
        Number(x.category_id) === categoryId &&
        Number(x.month) === month &&
        Number(x.year) === year
    );
    if (existing) {
      existing.amount_limit = limit;
    } else {
      db.budgets.push({
        id: nextId(db, 'budgets'),
        store_id: storeId,
        category_id: categoryId,
        amount_limit: limit,
        month,
        year,
        created_at: nowIso(),
      });
    }
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^SELECT .* FROM tagihan_rutin WHERE id_toko = \?/i.test(s)) {
    const storeId = Number(params[0]);
    const list = db.recurring_bills
      .filter((b) => Number(b.store_id) === storeId)
      .sort((a, b) => b.is_active - a.is_active || a.due_day - b.due_day);
    return [list];
  }

  if (/^INSERT INTO tagihan_rutin/i.test(s)) {
    const id = nextId(db, 'recurring_bills');
    db.recurring_bills.push({
      id,
      store_id: Number(params[0]),
      title: params[1],
      amount: Number(params[2]),
      due_day: Number(params[3]),
      is_active: 1,
      created_at: nowIso(),
    });
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^UPDATE tagihan_rutin SET aktif = \? WHERE id = \? AND id_toko = \?/i.test(s)) {
    const b = db.recurring_bills.find(
      (x) => Number(x.id) === Number(params[1]) && Number(x.store_id) === Number(params[2])
    );
    if (!b) return [{ affectedRows: 0 }];
    b.is_active = Number(params[0]);
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM tagihan_rutin WHERE id = \? AND id_toko = \?/i.test(s)) {
    const before = db.recurring_bills.length;
    db.recurring_bills = db.recurring_bills.filter(
      (x) => !(Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1]))
    );
    persist();
    return [{ affectedRows: before - db.recurring_bills.length }];
  }

  // ===== REPORTS =====
  if (/^SELECT COALESCE\(SUM\(CASE WHEN tipe = 'in'/i.test(s)) {
    const [storeId, month, year] = params.map(Number);
    const matching = db.transactions.filter((t) => {
      if (Number(t.store_id) !== storeId) return false;
      const ym = extractMonthYear(t.transaction_date);
      return ym.month === month && ym.year === year;
    });
    const summary = {
      total_income: matching.filter((t) => t.type === 'in').reduce((a, t) => a + Number(t.amount), 0),
      total_expense: matching.filter((t) => t.type === 'out').reduce((a, t) => a + Number(t.amount), 0),
      total_transfer: matching.filter((t) => t.type === 'transfer').reduce((a, t) => a + Number(t.amount), 0),
    };
    return [[summary]];
  }

  if (/^SELECT COALESCE\(c\.nama, 'Tanpa Kategori'\) AS category_name/i.test(s)) {
    const [storeId, month, year] = params.map(Number);
    const matching = db.transactions.filter((t) => {
      if (Number(t.store_id) !== storeId || !['in', 'out'].includes(t.type)) return false;
      const ym = extractMonthYear(t.transaction_date);
      return ym.month === month && ym.year === year;
    });
    const map = new Map();
    for (const t of matching) {
      const c = t.category_id ? db.categories.find((x) => Number(x.id) === Number(t.category_id)) : null;
      const catName = c?.name || 'Tanpa Kategori';
      const key = `${t.type}::${catName}`;
      const prev = map.get(key) || { category_name: catName, type: t.type, total: 0 };
      prev.total += Number(t.amount);
      map.set(key, prev);
    }
    const list = Array.from(map.values()).sort((a, b) => a.type.localeCompare(b.type) || b.total - a.total);
    return [list];
  }

  if (/^SELECT DATE_FORMAT\(t\.tanggal_transaksi/i.test(s)) {
    const [storeId, month, year] = params.map(Number);
    const matching = db.transactions
      .filter((t) => {
        if (Number(t.store_id) !== storeId) return false;
        const ym = extractMonthYear(t.transaction_date);
        return ym.month === month && ym.year === year;
      })
      .sort((a, b) => a.transaction_date.localeCompare(b.transaction_date) || a.id - b.id)
      .map((t) => {
        const w = db.wallets.find((x) => Number(x.id) === Number(t.wallet_id));
        const c = t.category_id ? db.categories.find((x) => Number(x.id) === Number(t.category_id)) : null;
        return {
          transaction_date: t.transaction_date,
          type: t.type,
          amount: t.amount,
          description: t.description,
          wallet_name: w?.name || 'Dompet',
          category_name:
            c?.name || (t.type === 'transfer' ? 'Transfer Dompet' : 'Tanpa Kategori'),
        };
      });
    return [matching];
  }

  // ===== KONTAK (contacts) =====
  if (/^INSERT INTO kontak/i.test(s)) {
    const id = nextId(db, 'contacts');
    const row = {
      id,
      store_id: Number(params[0]),
      name: params[1],
      type: params[2] || 'customer',
      phone: params[3] || null,
      email: params[4] || null,
      address: params[5] || null,
      notes: params[6] || null,
      created_at: nowIso(),
    };
    db.contacts.push(row);
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT .* FROM kontak WHERE id = \? AND id_toko = \?/i.test(s)) {
    const c = (db.contacts || []).find(
      (x) => Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1])
    );
    return [c ? [c] : []];
  }

  if (/^SELECT .* FROM kontak WHERE id_toko = \?/i.test(s)) {
    const storeId = Number(params[0]);
    const list = (db.contacts || [])
      .filter((c) => Number(c.store_id) === storeId)
      .sort((a, b) => a.name.localeCompare(b.name));
    return [list];
  }

  if (/^UPDATE kontak SET/i.test(s)) {
    const c = (db.contacts || []).find(
      (x) => Number(x.id) === Number(params[6]) && Number(x.store_id) === Number(params[7])
    );
    if (!c) return [{ affectedRows: 0 }];
    c.name = params[0];
    c.type = params[1];
    c.phone = params[2];
    c.email = params[3];
    c.address = params[4];
    c.notes = params[5];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM kontak WHERE id = \? AND id_toko = \?/i.test(s)) {
    const before = (db.contacts || []).length;
    db.contacts = (db.contacts || []).filter(
      (x) => !(Number(x.id) === Number(params[0]) && Number(x.store_id) === Number(params[1]))
    );
    persist();
    return [{ affectedRows: before - db.contacts.length }];
  }

  // ===== SIMPLE STORE SCANS FOR ANALYTICS & MUTATIONS =====
  if (/^SELECT id, id_toko AS store_id, id_dompet AS wallet_id, id_dompet_tujuan AS to_wallet_id, id_kategori AS category_id, id_pengguna AS user_id, tipe AS type, nominal AS amount, keterangan AS description, url_nota AS receipt_url, DATE_FORMAT\(tanggal_transaksi/i.test(s)) {
    const storeId = Number(params[0]);
    const list = db.transactions
      .filter((t) => Number(t.store_id) === storeId)
      .sort((a, b) => a.transaction_date.localeCompare(b.transaction_date) || a.id - b.id);
    return [list];
  }

  if (/^SELECT id FROM anggaran WHERE id_toko = \?/i.test(s)) {
    const storeId = Number(params[0]);
    const list = db.budgets
      .filter((b) => Number(b.store_id) === storeId)
      .map((b) => ({ id: b.id }));
    return [list];
  }

  // ===== LOG AUDIT (audit_logs) =====
  if (/^INSERT INTO log_audit/i.test(s)) {
    const id = nextId(db, 'audit_logs');
    db.audit_logs.push({
      id,
      store_id: Number(params[0]),
      user_id: Number(params[1]),
      action: params[2],
      entity_type: params[3],
      entity_id: params[4] ? Number(params[4]) : null,
      details: params[5] ? JSON.parse(params[5]) : null,
      created_at: nowIso(),
    });
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^SELECT a\.id, a\.aksi AS action, a\.tipe_entitas AS entity_type/i.test(s)) {
    const storeId = Number(params[0]);
    const list = db.audit_logs
      .filter((a) => Number(a.store_id) === storeId)
      .sort((a, b) => b.id - a.id)
      .slice(0, 100)
      .map((a) => {
        const u = db.users.find((x) => Number(x.id) === Number(a.user_id));
        return {
          ...a,
          actor_name: u?.name || 'Pengguna',
          actor_role: u?.role || 'owner',
        };
      });
    return [list];
  }

  if (/^CREATE TABLE IF NOT EXISTS keuangan_pribadi/i.test(s) || /^CREATE INDEX IF NOT EXISTS idx_keuangan_pribadi/i.test(s) || /^ALTER TABLE keuangan_pribadi/i.test(s)) {
    return [{ affectedRows: 0 }];
  }

  // ===== KEUANGAN PRIBADI (personal_finances) =====
  if (/^SELECT .* FROM keuangan_pribadi WHERE id_toko = \? AND id_pengguna = \?/i.test(s)) {
    const storeId = Number(params[0]);
    const userId = Number(params[1]);
    let idx = 2;
    let list = (db.personal_finances || []).filter(
      (p) => Number(p.store_id) === storeId && Number(p.user_id) === userId
    );

    if (s.includes('tipe = ?')) {
      const tp = params[idx++];
      list = list.filter((p) => p.type === tp);
    }
    if (s.includes('tanggal_transaksi >= ?')) {
      const sd = params[idx++];
      list = list.filter((p) => p.transaction_date >= sd);
    }
    if (s.includes('tanggal_transaksi <= ?')) {
      const ed = params[idx++];
      list = list.filter((p) => p.transaction_date <= ed);
    }

    list = list.sort(
      (a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
    );
    return [list];
  }

  if (/^SELECT .* FROM keuangan_pribadi WHERE id = \? AND id_toko = \? AND id_pengguna = \?/i.test(s)) {
    const row = (db.personal_finances || []).find(
      (p) =>
        Number(p.id) === Number(params[0]) &&
        Number(p.store_id) === Number(params[1]) &&
        Number(p.user_id) === Number(params[2])
    );
    return [row ? [row] : []];
  }

  if (/^INSERT INTO keuangan_pribadi/i.test(s)) {
    if (!Array.isArray(db.personal_finances)) db.personal_finances = [];
    const id = nextId(db, 'personal_finances');
    const row = {
      id,
      store_id: Number(params[0]),
      user_id: Number(params[1]),
      linked_tx_id: params[2] ? Number(params[2]) : null,
      type: params[3],
      category: params[4],
      source: params[5] || 'Dompet Pribadi',
      amount: Number(params[6]),
      description: params[7] || null,
      transaction_date: params[8],
      created_at: nowIso(),
    };
    db.personal_finances.push(row);
    persist();
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/^UPDATE keuangan_pribadi SET id_transaksi_terkait = NULL WHERE id_transaksi_terkait = \? AND id_toko = \?/i.test(s)) {
    let affected = 0;
    (db.personal_finances || []).forEach((p) => {
      if (
        Number(p.linked_tx_id) === Number(params[0]) &&
        Number(p.store_id) === Number(params[1])
      ) {
        p.linked_tx_id = null;
        affected += 1;
      }
    });
    if (affected > 0) persist();
    return [{ affectedRows: affected }];
  }

  if (/^UPDATE keuangan_pribadi SET/i.test(s)) {
    const row = (db.personal_finances || []).find(
      (p) =>
        Number(p.id) === Number(params[6]) &&
        Number(p.store_id) === Number(params[7]) &&
        Number(p.user_id) === Number(params[8])
    );
    if (!row) return [{ affectedRows: 0 }];
    row.type = params[0];
    row.category = params[1];
    row.source = params[2];
    row.amount = Number(params[3]);
    row.description = params[4];
    row.transaction_date = params[5];
    persist();
    return [{ affectedRows: 1 }];
  }

  if (/^DELETE FROM keuangan_pribadi WHERE id = \? AND id_toko = \? AND id_pengguna = \?/i.test(s)) {
    if (!Array.isArray(db.personal_finances)) db.personal_finances = [];
    const before = db.personal_finances.length;
    db.personal_finances = db.personal_finances.filter(
      (p) =>
        !(
          Number(p.id) === Number(params[0]) &&
          Number(p.store_id) === Number(params[1]) &&
          Number(p.user_id) === Number(params[2])
        )
    );
    persist();
    return [{ affectedRows: before - db.personal_finances.length }];
  }

  throw new Error(`Query lokal belum didukung: ${s}`);
}

export function runLocalTransaction(callback) {
  const db = loadDb();
  const txConn = {
    query(sql, params = []) {
      return Promise.resolve(runLocalQuery(sql, params, db));
    },
  };
  return Promise.resolve(callback(txConn)).then((result) => {
    saveDb(db);
    return result;
  });
}
