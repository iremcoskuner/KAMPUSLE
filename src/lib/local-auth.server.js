import { randomBytes, randomInt, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/db.server";

const OTP_TTL_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, keyHex] = stored.split(":");
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return timingSafeEqual(keyBuf, derived);
}

function createError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function createSession(db, userId) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at, created_date) VALUES (?, ?, ?, ?)"
  ).run(token, userId, now + SESSION_TTL_MS, new Date(now).toISOString());
  return token;
}

export function registerUser({ email, password }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail || !password) throw createError("E-posta ve şifre zorunludur.", 400);

  const db = getDb();
  const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);
  if (existing && existing.verified) {
    throw createError("Bu e-posta adresi zaten kayıtlı.", 400);
  }

  const otpCode = String(randomInt(100000, 1000000));
  const otpExpiresAt = Date.now() + OTP_TTL_MS;
  const passwordHash = hashPassword(password);

  if (existing) {
    db.prepare(
      "UPDATE users SET password_hash = ?, otp_code = ?, otp_expires_at = ? WHERE id = ?"
    ).run(passwordHash, otpCode, otpExpiresAt, existing.id);
  } else {
    db.prepare(
      "INSERT INTO users (id, email, password_hash, full_name, role, verified, otp_code, otp_expires_at, created_date) VALUES (?, ?, ?, ?, 'user', 0, ?, ?, ?)"
    ).run(randomUUID(), cleanEmail, passwordHash, cleanEmail.split("@")[0], otpCode, otpExpiresAt, new Date().toISOString());
  }

  console.info(`\n[kampüsle] E-posta doğrulama kodu (${cleanEmail}): ${otpCode}\n`);
  return { ok: true, password_breached: false, dev_otp: otpCode };
}

export function verifyUserOtp({ email, otpCode }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const code = String(otpCode || "").trim();
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);
  if (!user) throw createError("Kullanıcı bulunamadı.", 404);
  if (user.verified) throw createError("Account is already verified", 400);
  if (!user.otp_code || user.otp_code !== code) {
    throw createError("Doğrulama kodu geçersiz.", 400);
  }
  if (user.otp_expires_at && Date.now() > user.otp_expires_at) {
    throw createError("Doğrulama kodunun süresi dolmuş. Yeni kod isteyin.", 400);
  }

  db.prepare("UPDATE users SET verified = 1, otp_code = NULL, otp_expires_at = NULL WHERE id = ?").run(user.id);
  const accessToken = createSession(db, user.id);
  return { access_token: accessToken };
}

export function resendUserOtp(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);
  if (!user) throw createError("Kullanıcı bulunamadı.", 404);
  if (user.verified) throw createError("Account is already verified", 400);

  const otpCode = String(randomInt(100000, 1000000));
  const otpExpiresAt = Date.now() + OTP_TTL_MS;
  db.prepare("UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?").run(otpCode, otpExpiresAt, user.id);
  console.info(`\n[kampüsle] Yeni doğrulama kodu (${cleanEmail}): ${otpCode}\n`);
  return { ok: true, dev_otp: otpCode };
}

export function loginUser({ email, password }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw createError("E-posta veya şifre hatalı.", 401);
  }
  if (!user.verified) {
    throw createError("E-posta adresiniz henüz doğrulanmamış.", 403);
  }
  const accessToken = createSession(db, user.id);
  return { access_token: accessToken };
}

export function getUserByToken(token) {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.role, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
  };
}

export function logoutToken(token) {
  if (!token) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function requestPasswordReset(email) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);
  if (!user) return { ok: true };
  const resetToken = randomBytes(24).toString("hex");
  db.prepare("UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?").run(
    resetToken,
    Date.now() + OTP_TTL_MS,
    user.id
  );
  console.info(`\n[kampüsle] Şifre sıfırlama bağlantısı (${cleanEmail}): /reset-password?token=${resetToken}\n`);
  return { ok: true };
}

export function confirmPasswordReset({ token, password }) {
  if (!token || !password) throw createError("Geçersiz şifre sıfırlama isteği.", 400);
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE reset_token = ?").get(token);
  if (!user || !user.reset_expires_at || Date.now() > user.reset_expires_at) {
    throw createError("Sıfırlama bağlantısı geçersiz veya süresi dolmuş.", 400);
  }
  db.prepare("UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL WHERE id = ?").run(
    hashPassword(password),
    user.id
  );
  return { ok: true };
}
