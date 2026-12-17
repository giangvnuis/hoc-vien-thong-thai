// Nhập hàng loạt câu hỏi vào ngân hàng câu hỏi qua API quản trị.
//
//   npm run import:questions -- server/import/nhom3-400-cau.json
//
// Cần server đang chạy. Biến môi trường (có mặc định cho môi trường dev):
//   API_URL         http://localhost:3000
//   ADMIN_EMAIL     admin@hvqy.edu.vn
//   ADMIN_PASSWORD  admin123
//
// Câu đã có trong ngân hàng (trùng nội dung) sẽ được bỏ qua, nên chạy lại nhiều lần không bị nhân đôi.
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Cách dùng: npm run import:questions -- <file.json>');
  process.exit(1);
}
const API = (process.env.API_URL || 'http://localhost:3000').replace(/\/$/, '') + '/api';
const username = process.env.ADMIN_EMAIL || 'admin@hvqy.edu.vn';
const password = process.env.ADMIN_PASSWORD || 'admin123';

const items = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!Array.isArray(items) || !items.length) {
  console.error('File phải là một mảng câu hỏi không rỗng.');
  process.exit(1);
}

async function call(method, path, body, token) {
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`Không kết nối được ${API}. Hãy chạy server trước (npm run dev).`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${data.error || 'lỗi'}`);
  return data;
}

const { token } = await call('POST', '/auth/login', { username, password });
const { questions: existing } = await call('GET', '/admin/questions', null, token);
const have = new Set(existing.map((q) => q.text.trim()));

let added = 0;
let skipped = 0;
const failed = [];
for (const [i, q] of items.entries()) {
  if (have.has(String(q.text).trim())) {
    skipped += 1;
    continue;
  }
  try {
    await call('POST', '/admin/questions', q, token);
    added += 1;
  } catch (e) {
    failed.push(`#${i + 1}: ${e.message}`);
  }
}
console.log(`Đã thêm ${added} câu · bỏ qua ${skipped} câu trùng · lỗi ${failed.length}`);
if (failed.length) {
  console.log(failed.slice(0, 10).join('\n'));
  process.exit(1);
}
