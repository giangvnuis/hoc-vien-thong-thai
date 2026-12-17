import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const FILE = process.env.DB_FILE || path.join(DIR, 'db.json');

let data;

/** Cơ sở dữ liệu rỗng: không có dữ liệu mẫu, mọi thứ do Ban tổ chức và thí sinh tạo ra. */
const empty = () => ({
  admins: [],
  settings: { organizer: '', contactEmail: '', hotline: '' },
  // Vòng thi: tự khai báo toàn bộ cấu hình; đề được rút ngẫu nhiên riêng cho từng thí sinh lúc vào thi.
  // { id, name, description, topics[], questionCount, durationMinutes, easy, medium, hard, startAt, endAt, answersPublished }
  rounds: [],
  questions: [],
  topics: [], // chủ đề tạo trước (kể cả chưa có câu hỏi); chủ đề đang có câu hỏi được tính thêm từ ngân hàng câu hỏi
  // Thí sinh: kind = 'account' (đăng ký tài khoản có mật khẩu) | 'guest' (vào thi nhanh, chỉ điền thông tin cơ bản)
  students: [],
  submissions: [], // { id, studentId, fullName, className, roundId, roundName, score10, ... }
  attempts: [], // { studentId, roundId, startedAt, paper } — paper là đề riêng của thí sinh (xóa sau khi nộp)
  posts: [], // { id, title, category, imageUrl, status, createdAt }
});

/** Bổ sung trường mới cho vòng thi lưu từ phiên bản cũ. */
const normalizeRound = (r) => ({
  topics: [],
  startAt: null,
  endAt: null,
  answersPublished: false,
  ...r,
});

function bootstrapAdmin(obj) {
  if (obj.admins.length) return false;
  const password = process.env.ADMIN_PASSWORD;
  if (!password && process.env.NODE_ENV === 'production') {
    throw new Error('Lần chạy đầu ở chế độ production cần biến môi trường ADMIN_PASSWORD để tạo tài khoản quản trị.');
  }
  const username = (process.env.ADMIN_EMAIL || 'admin@hvqy.edu.vn').trim().toLowerCase();
  if (!password) console.warn(`[!] Chưa đặt ADMIN_PASSWORD: tạo tài khoản quản trị ${username} với mật khẩu mặc định "admin123". Hãy đổi trước khi triển khai.`);
  obj.admins.push({
    username,
    name: 'Quản trị viên',
    role: 'Ban tổ chức cuộc thi',
    passwordHash: hashPassword(password || 'admin123'),
  });
  return true;
}

function load() {
  const base = empty();
  const stored = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
  const obj = { ...base, ...stored, settings: { ...base.settings, ...(stored.settings || {}) } };
  delete obj.sessions; // mô hình cũ (vòng → đợt thi) đã gộp vào vòng thi
  obj.rounds = obj.rounds.map(normalizeRound);
  // Chương / tags: nhãn cũ không dùng ở đâu, đã bỏ khỏi mô hình câu hỏi.
  for (const q of obj.questions) {
    delete q.chapter;
    delete q.tags;
  }
  if (bootstrapAdmin(obj) || !fs.existsSync(FILE)) persist(obj);
  return obj;
}

function persist(obj) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, FILE); // ghi nguyên tử, tránh hỏng file khi đang ghi dở
}

/** Trả về toàn bộ cơ sở dữ liệu trong bộ nhớ (nạp lần đầu khi gọi). */
export function db() {
  if (!data) data = load();
  return data;
}

/** Lưu trạng thái hiện tại xuống đĩa. Gọi sau mỗi thay đổi. */
export function save() {
  persist(db());
}

/** Sinh mã tăng dần theo tiền tố, VD nextId(list, 'R') → R001. */
export function nextId(list, prefix) {
  const max = Math.max(0, ...list.map((x) => parseInt(String(x.id).slice(prefix.length), 10) || 0));
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}
