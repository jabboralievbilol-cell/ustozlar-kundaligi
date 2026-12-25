import { supabase } from './supabase';

const PAGE = 1000;
const UPSERT_CHUNK = 500;
const DELETE_CHUNK = 100;

const iso = (ms) => new Date(ms || Date.now()).toISOString();
const ms = (value) => (value ? new Date(value).getTime() : Date.now());

/**
 * Har bir ma’lumot turi uchun: jadval, ilovadagi obyekt ↔ jadval qatori almashtirish.
 * Tartib muhim: avval sinflar, keyin o‘quvchilar, keyin ularga bog‘liq yozuvlar saqlanadi.
 */
const TABLES = [
  {
    slice: 'profile',
    table: 'profiles',
    conflict: 'user_id',
    entries: (profile) => (profile ? [['me', profile]] : []),
    toRow: (_, p) => ({
      first_name: p.firstName || '',
      last_name: p.lastName || '',
      subject: p.subject || '',
      class_ids: p.classIds || [],
      phone: p.phone || '',
      email: p.email || '',
      school: p.school || '',
      experience: Number(p.experience) || 0,
      category: p.category || 'specialist',
      bio: p.bio || '',
    }),
    fromRows: ([r]) =>
      r
        ? {
            firstName: r.first_name,
            lastName: r.last_name,
            subject: r.subject,
            classIds: r.class_ids || [],
            phone: r.phone,
            email: r.email,
            school: r.school,
            experience: r.experience,
            category: r.category,
            bio: r.bio,
          }
        : null,
  },
  {
    slice: 'classes',
    table: 'classes',
    entries: (list) => list.map((c) => [c.id, c]),
    toRow: (id, c) => ({ id, name: c.name, leader: c.leader || '', room: c.room || '', created_at: iso(c.createdAt) }),
    fromRows: (rows) => rows.map((r) => ({ id: r.id, name: r.name, leader: r.leader, room: r.room, createdAt: ms(r.created_at) })),
  },
  {
    slice: 'students',
    table: 'students',
    entries: (list) => list.map((s) => [s.id, s]),
    toRow: (id, s) => ({
      id,
      class_id: s.classId,
      first_name: s.firstName,
      last_name: s.lastName,
      gender: s.gender || 'male',
      parent_phone: s.parentPhone || '',
      created_at: iso(s.createdAt),
    }),
    fromRows: (rows) =>
      rows.map((r) => ({
        id: r.id,
        classId: r.class_id,
        firstName: r.first_name,
        lastName: r.last_name,
        gender: r.gender,
        parentPhone: r.parent_phone,
        createdAt: ms(r.created_at),
      })),
  },
  {
    slice: 'grades',
    table: 'grades',
    entries: (list) => list.map((g) => [g.id, g]),
    toRow: (id, g) => ({ id, student_id: g.studentId, subject: g.subject, value: g.value, date: g.date, created_at: iso(g.createdAt) }),
    fromRows: (rows) =>
      rows.map((r) => ({ id: r.id, studentId: r.student_id, subject: r.subject, value: r.value, date: r.date, createdAt: ms(r.created_at) })),
  },
  {
    slice: 'attendance',
    table: 'attendance',
    entries: (map) => Object.entries(map),
    toRow: (id, a) => ({ id, class_id: a.classId, date: a.date, records: a.records, saved_at: iso(a.savedAt) }),
    fromRows: (rows) =>
      Object.fromEntries(rows.map((r) => [r.id, { classId: r.class_id, date: r.date, records: r.records || {}, savedAt: ms(r.saved_at) }])),
  },
  {
    slice: 'activities',
    table: 'activities',
    entries: (list) => list.map((a) => [a.id, a]),
    toRow: (id, a) => ({ id, type: a.type, action: a.action, params: a.params || {}, group_key: a.groupKey || null, time: iso(a.time) }),
    fromRows: (rows) =>
      rows
        .map((r) => ({ id: r.id, type: r.type, action: r.action, params: r.params || {}, time: ms(r.time), ...(r.group_key && { groupKey: r.group_key }) }))
        .sort((a, b) => b.time - a.time),
  },
];

const BY_TABLE = Object.fromEntries(TABLES.map((t) => [t.table, t]));

/** Jadvallar hali yaratilmaganini bildiradi (schema.sql ishga tushirilmagan). */
export const isMissingSchema = (error) => error?.code === 'PGRST205' || error?.code === '42P01';

const CHECK_VIOLATION = '23514';

/** Qayta urinish foydasiz bo‘lgan xatolar: noto‘g‘ri qiymat yoki bog‘langan yozuv o‘chirilgan. */
const isRowRejected = (error) => /^(22|23)/.test(error?.code || '');

async function fetchTable(table) {
  const orderBy = BY_TABLE[table].conflict ?? 'id';
  const rows = [];
  let total = Infinity;
  while (rows.length < total) {
    const { data, error, count } = await supabase
      .from(table)
      .select('*', { count: 'exact' })
      .order(orderBy)
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    if (data.length === 0) break;
    rows.push(...data);
    total = count ?? total;
  }
  return rows;
}

/** Ustozning barcha ma’lumotlari, ustiga hali yuborilmagan o‘zgarishlar (pending) bilan. profile === null bo‘lsa — yangi akkaunt. */
export async function fetchAll(pending = []) {
  const parts = await Promise.all(
    TABLES.map(async (t) => {
      const rows = new Map((await fetchTable(t.table)).map((r) => [t.conflict ? 'me' : r.id, r]));
      for (const op of pending) {
        if (op.table !== t.table) continue;
        if (op.row) rows.set(op.id, op.row);
        else rows.delete(op.id);
      }
      return [t.slice, t.fromRows([...rows.values()])];
    }),
  );
  return Object.fromEntries(parts);
}

/**
 * O‘zgarishlarni Supabase’ga yuboradi.
 * Har bir o‘zgarish avval navbatga (localStorage) yoziladi, keyin yuboriladi — internet uzilsa
 * yoki sahifa yopilsa ham yo‘qolmaydi va keyingi safar yuboriladi.
 */
export class CloudSync {
  constructor(userId) {
    this.userId = userId;
    this.storageKey = `ustozlar-kundaligi:outbox:${userId}`;
    this.listeners = new Set();
    this.running = null;
    this.timer = null;
    this.retries = 0;
    this.localOnly = false; // jadvallar hali yo‘q: hammasi navbatda, ya’ni shu brauzerda turadi
    this.persisted = true;
    this.outbox = new Map();
    try {
      this.outbox = new Map(JSON.parse(window.localStorage.getItem(this.storageKey) || '[]'));
    } catch {
      /* buzilgan navbat e’tiborga olinmaydi */
    }
    this.status = this.outbox.size ? 'saving' : 'synced';
  }

  /* ---- Holat: 'synced' | 'saving' | 'local' | 'error' ---- */

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getStatus = () => this.status;

  setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.listeners.forEach((l) => l());
  }

  get pending() {
    return this.outbox.size;
  }

  persist() {
    try {
      if (this.outbox.size) window.localStorage.setItem(this.storageKey, JSON.stringify([...this.outbox]));
      else window.localStorage.removeItem(this.storageKey);
      this.persisted = true;
    } catch (error) {
      this.persisted = false;
      console.warn('Navbatni saqlab bo‘lmadi:', error);
    }
  }

  /** Jurnalni navbatning o‘zidan tiklaydi. Jadvallar hali yo‘q paytda hech narsa yuborilmagan, demak navbatda hammasi bor. */
  restore() {
    const ops = [...this.outbox.values()].filter((op) => op.row);
    return Object.fromEntries(TABLES.map((t) => [t.slice, t.fromRows(ops.filter((op) => op.table === t.table).map((op) => op.row))]));
  }

  /** Ikki holat orasidagi farqni topib, faqat o‘zgargan yozuvlarni navbatga qo‘yadi. */
  enqueueDiff(prev, next) {
    let changed = false;
    for (const t of TABLES) {
      if (prev[t.slice] === next[t.slice]) continue;
      const before = new Map(t.entries(prev[t.slice]));
      const after = new Map(t.entries(next[t.slice]));
      for (const [id, item] of after) {
        if (before.get(id) === item) continue;
        this.outbox.set(`${t.table}|${id}`, { table: t.table, id, row: { ...t.toRow(id, item), user_id: this.userId } });
        changed = true;
      }
      for (const id of before.keys()) {
        if (after.has(id)) continue;
        this.outbox.set(`${t.table}|${id}`, { table: t.table, id, row: null });
        changed = true;
      }
    }
    if (!changed) return;
    this.persist();
    if (this.status !== 'local') this.setStatus('saving');
    this.schedule(500);
  }

  schedule(delay) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush().catch(() => {}), delay);
  }

  /** Navbatni yuboradi. Xato bo‘lsa — reject qiladi va o‘zi keyinroq qayta urinadi. */
  flush() {
    if (!this.running) {
      clearTimeout(this.timer);
      this.running = this.send().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  async send() {
    const held = new Set(); // baza hozircha qabul qilmaydigan qatorlar: navbatda qoladi
    try {
      for (;;) {
        const batch = [...this.outbox].filter(([, op]) => !held.has(op.row));
        if (batch.length === 0) break;
        if (this.status !== 'local') this.setStatus('saving');
        const ops = batch.map(([, op]) => op);

        // Avval saqlash, keyin o‘chirish: boshqa sinfga ko‘chirilgan o‘quvchi eski sinf bilan birga o‘chib ketmasin
        for (const t of TABLES) {
          const rejected = await this.upsert(t, ops.filter((op) => op.table === t.table && op.row).map((op) => op.row));
          rejected.forEach((row) => held.add(row));
        }
        for (const t of [...TABLES].reverse()) {
          await this.remove(t, ops.filter((op) => op.table === t.table && !op.row).map((op) => op.id));
        }

        // Yuborish vaqtida qayta o‘zgargan yozuvlar navbatda qoladi
        for (const [key, op] of batch) if (!held.has(op.row) && this.outbox.get(key) === op) this.outbox.delete(key);
        this.persist();
      }
      this.retries = 0;
      this.localOnly = false;
      if (held.size === 0) {
        this.setStatus('synced');
      } else {
        this.setStatus(this.persisted ? 'local' : 'error');
        this.schedule(60000);
      }
    } catch (error) {
      this.localOnly = isMissingSchema(error);
      if (!this.localOnly) console.warn('Supabase’ga saqlab bo‘lmadi:', error);
      this.setStatus(this.localOnly && this.persisted ? 'local' : 'error');
      this.retries += 1;
      this.schedule(Math.min(60000, 3000 * 2 ** this.retries));
      throw error;
    }
  }

  /** Qatorlarni saqlaydi. Baza keyinroq qabul qilishi mumkin bo‘lgan qatorlarni qaytaradi. */
  async upsert(t, rows) {
    const onConflict = t.conflict ?? 'user_id,id';
    const held = [];
    for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
      const chunk = rows.slice(i, i + UPSERT_CHUNK);
      const { error } = await supabase.from(t.table).upsert(chunk, { onConflict });
      if (!error) continue;
      if (!isRowRejected(error)) throw error;
      if (t.table === 'grades' && error.code === CHECK_VIOLATION) {
        // Bazada hali eski 5 ballik cheklov turibdi (yangi schema.sql ishga tushirilmagan): boshqa baholar yo‘qolmaydi, kutib turadi
        const fits = chunk.filter((row) => row.value >= 2 && row.value <= 5);
        if (fits.length < chunk.length) {
          held.push(...chunk.filter((row) => !fits.includes(row)), ...(await this.upsert(t, fits)));
          continue;
        }
      }
      // Bitta yaroqsiz qator qolganlarini to‘xtatib qo‘ymasligi uchun birma-bir yuboriladi
      for (const row of chunk) {
        const single = await supabase.from(t.table).upsert(row, { onConflict });
        if (single.error && !isRowRejected(single.error)) throw single.error;
        if (single.error) console.warn('Yozuv rad etildi:', t.table, row.id, single.error.message);
      }
    }
    return held;
  }

  async remove(t, ids) {
    for (let i = 0; i < ids.length; i += DELETE_CHUNK) {
      const { error } = await supabase.from(t.table).delete().eq('user_id', this.userId).in('id', ids.slice(i, i + DELETE_CHUNK));
      if (error) throw error;
    }
  }

  stop() {
    clearTimeout(this.timer);
  }
}
