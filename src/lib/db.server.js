import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const globalKey = Symbol.for("kampusle.sqlite.db");

function getDbPath() {
  const dir = path.resolve(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return path.join(dir, "kampusle.db");
}

function initSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user',
      verified INTEGER NOT NULL DEFAULT 0,
      otp_code TEXT,
      otp_expires_at INTEGER,
      reset_token TEXT,
      reset_expires_at INTEGER,
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_date TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS kampus_kullanicilar (
      id TEXT PRIMARY KEY,
      ad_soyad TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      universite TEXT NOT NULL DEFAULT 'Manisa Celal Bayar Üniversitesi',
      bolum TEXT NOT NULL DEFAULT 'Bölüm belirtilmedi',
      rol TEXT NOT NULL DEFAULT 'ogrenci',
      durum TEXT NOT NULL DEFAULT 'aktif',
      demo INTEGER NOT NULL DEFAULT 0,
      ban_gerekce TEXT NOT NULL DEFAULT '',
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS odalar (
      id TEXT PRIMARY KEY,
      baslik TEXT NOT NULL,
      kategori TEXT NOT NULL,
      alt_kategori TEXT NOT NULL DEFAULT '',
      ders TEXT NOT NULL DEFAULT '',
      bolum TEXT NOT NULL DEFAULT '',
      sinif TEXT NOT NULL DEFAULT '',
      seviye TEXT NOT NULL DEFAULT '',
      mod TEXT NOT NULL DEFAULT '',
      kontenjan INTEGER NOT NULL,
      tarih TEXT NOT NULL,
      bulusma_noktasi TEXT NOT NULL,
      ev_sahibi_id TEXT NOT NULL,
      ev_sahibi_ad TEXT NOT NULL,
      katilimcilar TEXT NOT NULL DEFAULT '[]',
      katilimci_adlari TEXT NOT NULL DEFAULT '[]',
      etiketler TEXT NOT NULL DEFAULT '[]',
      durum TEXT NOT NULL DEFAULT 'acik',
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sikayetler (
      id TEXT PRIMARY KEY,
      sikayet_eden_id TEXT NOT NULL,
      sikayet_eden_ad TEXT NOT NULL,
      sikayet_edilen_id TEXT NOT NULL,
      sikayet_edilen_ad TEXT NOT NULL,
      oda_id TEXT NOT NULL,
      oda_baslik TEXT NOT NULL,
      sebep TEXT NOT NULL,
      aciklama TEXT NOT NULL,
      durum TEXT NOT NULL DEFAULT 'inceleniyor',
      karar TEXT NOT NULL DEFAULT '',
      cozum_notu TEXT NOT NULL DEFAULT '',
      moderasyon_tarihi TEXT NOT NULL DEFAULT '',
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bildirimler (
      id TEXT PRIMARY KEY,
      kullanici_id TEXT NOT NULL,
      baslik TEXT NOT NULL,
      mesaj TEXT NOT NULL,
      tur TEXT NOT NULL DEFAULT 'sistem',
      okundu INTEGER NOT NULL DEFAULT 0,
      oda_id TEXT NOT NULL DEFAULT '',
      created_date TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db) {
  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM kampus_kullanicilar").get();
  if (countRow && countRow.cnt > 0) return;

  const now = new Date().toISOString();
  const ogrenciId = "demo-ogrenci-1";
  const modId = "demo-moderator-1";

  const insertUser = db.prepare(`
    INSERT INTO kampus_kullanicilar (id, ad_soyad, email, universite, bolum, rol, durum, demo, ban_gerekce, created_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(
    ogrenciId,
    "Deniz Yılmaz",
    "demo.ogrenci@mcbu.edu.tr",
    "Manisa Celal Bayar Üniversitesi",
    "Bilgisayar Mühendisliği",
    "ogrenci",
    "aktif",
    1,
    "",
    now
  );

  insertUser.run(
    modId,
    "Ahmet Kaya",
    "demo.moderator@mcbu.edu.tr",
    "Manisa Celal Bayar Üniversitesi",
    "Kampüs Moderasyon",
    "moderator",
    "aktif",
    1,
    "",
    now
  );

  const yarin = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const ikiGunSonra = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const ucGunSonra = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

  const insertOda = db.prepare(`
    INSERT INTO odalar (
      id, baslik, kategori, alt_kategori, ders, bolum, sinif, seviye, mod,
      kontenjan, tarih, bulusma_noktasi, ev_sahibi_id, ev_sahibi_ad,
      katilimcilar, katilimci_adlari, etiketler, durum, created_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertOda.run(
    "oda-demo-1",
    "Basketbol • Orta Seviye",
    "spor",
    "Basketbol",
    "",
    "",
    "",
    "Orta Seviye",
    "",
    6,
    yarin,
    "Muradiye Kampüsü Açık Basketbol Sahası",
    ogrenciId,
    "Deniz Yılmaz",
    JSON.stringify([ogrenciId]),
    JSON.stringify(["Deniz Yılmaz"]),
    JSON.stringify(["Basketbol", "Orta Seviye"]),
    "acik",
    now
  );

  insertOda.run(
    "oda-demo-2",
    "Veri Yapıları • Vize/Final Çalışması",
    "ders",
    "",
    "Veri Yapıları",
    "Bilgisayar Mühendisliği",
    "2. Sınıf",
    "",
    "Vize/Final Çalışması",
    4,
    ikiGunSonra,
    "Merkez Kütüphane 2. Kat Grup Çalışma Alanı",
    ogrenciId,
    "Deniz Yılmaz",
    JSON.stringify([ogrenciId]),
    JSON.stringify(["Deniz Yılmaz"]),
    JSON.stringify(["Bilgisayar Mühendisliği", "Veri Yapıları", "2. Sınıf", "Vize/Final Çalışması"]),
    "acik",
    now
  );

  insertOda.run(
    "oda-demo-3",
    "Akustik Gitar • Jam Session",
    "muzik",
    "Akustik Gitar",
    "",
    "",
    "",
    "Başlangıç",
    "Jam Session",
    5,
    ucGunSonra,
    "Öğrenci Merkezi Çim Alan",
    ogrenciId,
    "Deniz Yılmaz",
    JSON.stringify([ogrenciId]),
    JSON.stringify(["Deniz Yılmaz"]),
    JSON.stringify(["Akustik Gitar", "Başlangıç", "Jam Session"]),
    "acik",
    now
  );
}

export function getDb() {
  if (!globalThis[globalKey]) {
    const db = new DatabaseSync(getDbPath());
    initSchema(db);
    seedIfEmpty(db);
    globalThis[globalKey] = db;
  }
  return globalThis[globalKey];
}

export function withTransaction(fn) {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

const JSON_FIELDS = new Set(["katilimcilar", "katilimci_adlari", "etiketler"]);
const BOOL_FIELDS = new Set(["demo", "okundu", "verified"]);

function deserializeRow(row) {
  if (!row) return null;
  const out = { ...row };
  for (const key of Object.keys(out)) {
    if (JSON_FIELDS.has(key) && typeof out[key] === "string") {
      try {
        out[key] = JSON.parse(out[key]);
      } catch {
        out[key] = [];
      }
    } else if (BOOL_FIELDS.has(key)) {
      out[key] = Boolean(out[key]);
    }
  }
  return out;
}

function serializeValue(key, val) {
  if (JSON_FIELDS.has(key)) return JSON.stringify(val ?? []);
  if (BOOL_FIELDS.has(key)) return val ? 1 : 0;
  return val ?? "";
}

function buildWhere(where = {}, allowedCols) {
  const clauses = [];
  const params = [];
  for (const [k, v] of Object.entries(where)) {
    if (!allowedCols.has(k) || v === undefined) continue;
    clauses.push(`${k} = ?`);
    params.push(BOOL_FIELDS.has(k) ? (v ? 1 : 0) : v);
  }
  return {
    sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

function buildOrder(sort, allowedCols) {
  if (!sort || typeof sort !== "string") return "";
  const desc = sort.startsWith("-");
  const col = desc ? sort.slice(1) : sort;
  if (!allowedCols.has(col)) return "";
  return `ORDER BY ${col} ${desc ? "DESC" : "ASC"}`;
}

function createEntityRepo(table, columns) {
  const allowedCols = new Set(columns);

  return {
    get(id) {
      const db = getDb();
      const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
      if (!row) {
        const err = new Error(`${table} kaydı bulunamadı.`);
        err.status = 404;
        throw err;
      }
      return deserializeRow(row);
    },

    filter(where = {}, opts) {
      const db = getDb();
      const { sql: whereSql, params } = buildWhere(where, allowedCols);
      const orderSql = buildOrder(opts?.sort, allowedCols);
      const limitVal = Number.isFinite(opts?.limit) ? Math.max(1, Math.min(500, opts.limit)) : null;
      const limitSql = limitVal ? `LIMIT ${limitVal}` : "";
      const rows = db.prepare(`SELECT * FROM ${table} ${whereSql} ${orderSql} ${limitSql}`).all(...params);
      const mapped = rows.map(deserializeRow);
      return opts ? { items: mapped } : mapped;
    },

    create(data) {
      const db = getDb();
      const now = new Date().toISOString();
      const record = {
        id: data.id || randomUUID(),
        created_date: now,
        ...data,
      };
      const cols = Object.keys(record).filter((k) => allowedCols.has(k));
      const placeholders = cols.map(() => "?").join(", ");
      const values = cols.map((k) => serializeValue(k, record[k]));
      db.prepare(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${placeholders})`).run(...values);
      return this.get(record.id);
    },

    update(id, patch) {
      const db = getDb();
      const cols = Object.keys(patch).filter((k) => allowedCols.has(k) && k !== "id" && k !== "created_date");
      if (!cols.length) return this.get(id);
      const sets = cols.map((k) => `${k} = ?`).join(", ");
      const values = cols.map((k) => serializeValue(k, patch[k]));
      db.prepare(`UPDATE ${table} SET ${sets} WHERE id = ?`).run(...values, id);
      return this.get(id);
    },

    bulkCreate(items = []) {
      return withTransaction(() => items.map((item) => this.create(item)));
    },

    bulkUpdate(items = []) {
      return withTransaction(() =>
        items.map(({ id, ...patch }) => this.update(id, patch))
      );
    },

    updateMany(where = {}, updateObj = {}) {
      const db = getDb();
      const patch = updateObj.$set || updateObj;
      const cols = Object.keys(patch).filter((k) => allowedCols.has(k) && k !== "id" && k !== "created_date");
      if (!cols.length) return { updated: 0 };
      const sets = cols.map((k) => `${k} = ?`).join(", ");
      const setVals = cols.map((k) => serializeValue(k, patch[k]));
      const { sql: whereSql, params } = buildWhere(where, allowedCols);
      const info = db.prepare(`UPDATE ${table} SET ${sets} ${whereSql}`).run(...setVals, ...params);
      return { updated: info.changes };
    },
  };
}

export function getLocalEntities() {
  return {
    KampusKullanici: createEntityRepo("kampus_kullanicilar", [
      "id",
      "ad_soyad",
      "email",
      "universite",
      "bolum",
      "rol",
      "durum",
      "demo",
      "ban_gerekce",
      "created_date",
    ]),
    Oda: createEntityRepo("odalar", [
      "id",
      "baslik",
      "kategori",
      "alt_kategori",
      "ders",
      "bolum",
      "sinif",
      "seviye",
      "mod",
      "kontenjan",
      "tarih",
      "bulusma_noktasi",
      "ev_sahibi_id",
      "ev_sahibi_ad",
      "katilimcilar",
      "katilimci_adlari",
      "etiketler",
      "durum",
      "created_date",
    ]),
    Sikayet: createEntityRepo("sikayetler", [
      "id",
      "sikayet_eden_id",
      "sikayet_eden_ad",
      "sikayet_edilen_id",
      "sikayet_edilen_ad",
      "oda_id",
      "oda_baslik",
      "sebep",
      "aciklama",
      "durum",
      "karar",
      "cozum_notu",
      "moderasyon_tarihi",
      "created_date",
    ]),
    Bildirim: createEntityRepo("bildirimler", [
      "id",
      "kullanici_id",
      "baslik",
      "mesaj",
      "tur",
      "okundu",
      "oda_id",
      "created_date",
    ]),
  };
}
