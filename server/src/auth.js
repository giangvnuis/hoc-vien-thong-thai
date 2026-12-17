import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Khóa ký token. Production BẮT BUỘC đặt JWT_SECRET.
// Dev: sinh khóa ngẫu nhiên một lần rồi lưu cạnh file dữ liệu để khởi động lại server không làm mọi phiên hết hạn.
function devSecret() {
  const dir = process.env.DB_FILE
    ? path.dirname(path.resolve(process.env.DB_FILE))
    : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
  const file = path.join(dir, '.dev-secret');
  try {
    const saved = fs.readFileSync(file, 'utf8').trim();
    if (saved.length >= 32) return saved;
  } catch {
    /* chưa có khóa → tạo mới bên dưới */
  }
  const fresh = crypto.randomBytes(32).toString('hex');
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, fresh, { mode: 0o600 });
  } catch {
    /* không ghi được thì dùng khóa theo lần chạy */
  }
  return fresh;
}
const SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : devSecret());
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('Thiếu biến môi trường JWT_SECRET ở chế độ production');
}

const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 32);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [saltHex, hashHex] = String(stored).split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

/** Tạo token dạng `payload.signature` (HMAC-SHA256), hết hạn sau `ttlSeconds`. */
export function signToken(payload, ttlSeconds) {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const sig = b64(crypto.createHmac('sha256', SECRET).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}

/** Middleware: yêu cầu Bearer token có `role` tương ứng. */
export function requireRole(role) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const payload = verifyToken(header.startsWith('Bearer ') ? header.slice(7) : '');
    if (!payload || payload.role !== role) {
      return res.status(401).json({ error: 'Bạn chưa đăng nhập hoặc phiên đã hết hạn.' });
    }
    req.user = payload;
    next();
  };
}
