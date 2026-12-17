// Dữ liệu mẫu để thử toàn bộ chức năng (thí sinh + quản trị): thí sinh, vòng thi, bài nộp, xếp hạng.
//
//   npm run seed:demo               thêm dữ liệu mẫu (chạy lại sẽ thay bộ mẫu cũ bằng bộ mới)
//   npm run seed:demo -- --remove   chỉ xóa dữ liệu mẫu, không đụng tới dữ liệu thật
//
// Mọi bản ghi mẫu đều có cờ `demo: true` nên xóa được sạch, không lẫn với dữ liệu thật.
// Câu hỏi lấy từ ngân hàng câu hỏi hiện có: đề, đáp án đã chọn và điểm được sinh bằng đúng logic của server.
// PHẢI TẮT SERVER trước khi chạy (server giữ dữ liệu trong bộ nhớ và sẽ ghi đè file khi đang chạy);
// bật lại server sau khi chạy xong. Dùng DB_FILE=... để trỏ tới file dữ liệu khác.
import crypto from 'node:crypto';
import { db, nextId, save } from '../src/db.js';
import { hashPassword } from '../src/auth.js';
import { drawPaper, stockShortages } from '../src/domain.js';

const REMOVE_ONLY = process.argv.includes('--remove');
const FORCE = process.argv.includes('--force');
const PORT = Number(process.env.PORT) || 3000;
const DEMO_PASSWORD = 'Demo@1234';
const DAY = 86_400_000;

// ── Không chạy khi server còn sống: nó sẽ ghi đè file dữ liệu bằng bộ nhớ cũ ──
if (!FORCE) {
  const alive = await fetch(`http://localhost:${PORT}/api/overview`, { signal: AbortSignal.timeout(1200) })
    .then((r) => r.ok)
    .catch(() => false);
  if (alive) {
    console.error(`Server đang chạy ở cổng ${PORT}. Hãy tắt server trước (Ctrl+C ở terminal đang chạy "npm run dev"), chạy lại lệnh này rồi bật server lại.`);
    process.exit(1);
  }
}

// ── Số ngẫu nhiên có hạt giống: mỗi lần chạy cho cùng một bộ dữ liệu ──
let seed = 20261217;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a, b) => a + rnd() * (b - a);
const pick = (list) => list[Math.floor(rnd() * list.length)];
const hex = (n) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join('');

const data = db();

// ── Xóa bộ mẫu cũ (chỉ các bản ghi có cờ demo) ──
const demoStudents = new Set(data.students.filter((s) => s.demo).map((s) => s.studentId));
const demoRounds = new Set(data.rounds.filter((r) => r.demo).map((r) => r.id));
const removed = {
  students: demoStudents.size,
  rounds: demoRounds.size,
  submissions: data.submissions.filter((s) => s.demo || demoRounds.has(s.roundId)).length,
};
data.students = data.students.filter((s) => !s.demo);
data.rounds = data.rounds.filter((r) => !r.demo);
data.submissions = data.submissions.filter((s) => !(s.demo || demoRounds.has(s.roundId) || demoStudents.has(s.studentId)));
data.attempts = data.attempts.filter((a) => !(demoRounds.has(a.roundId) || demoStudents.has(a.studentId)));

if (REMOVE_ONLY) {
  save();
  console.log(`Đã xóa dữ liệu mẫu: ${removed.students} thí sinh, ${removed.rounds} vòng thi, ${removed.submissions} bài nộp.`);
  process.exit(0);
}

if (data.questions.length < 60) {
  console.error('Ngân hàng câu hỏi quá ít để sinh đề mẫu (cần ít nhất 60 câu, đủ cả 3 mức độ).');
  process.exit(1);
}

// ── Thí sinh ──
const PEOPLE = [
  ['Nguyễn Minh Anh', 'Nữ'], ['Trần Quốc Bảo', 'Nam'], ['Lê Thị Cẩm Tú', 'Nữ'], ['Phạm Đức Dũng', 'Nam'],
  ['Hoàng Thu Hà', 'Nữ'], ['Vũ Hoàng Long', 'Nam'], ['Đặng Khánh Linh', 'Nữ'], ['Bùi Gia Huy', 'Nam'],
  ['Đỗ Phương Thảo', 'Nữ'], ['Ngô Thanh Sơn', 'Nam'], ['Dương Ngọc Mai', 'Nữ'], ['Lý Tuấn Kiệt', 'Nam'],
  ['Phan Hải Yến', 'Nữ'], ['Võ Minh Quân', 'Nam'], ['Trịnh Bảo Châu', 'Nữ'], ['Đinh Công Danh', 'Nam'],
  ['Mai Thùy Dương', 'Nữ'], ['Cao Văn Hiếu', 'Nam'], ['Tạ Lan Hương', 'Nữ'], ['Lương Đình Phúc', 'Nam'],
  ['Hà Quỳnh Như', 'Nữ'], ['Chu Anh Tuấn', 'Nam'], ['Kiều Diệu Linh', 'Nữ'], ['Tô Nhật Nam', 'Nam'],
];
const CLASSES = ['DH57A', 'DH57B', 'DH58A', 'DH58B'];
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const passwordHash = hashPassword(DEMO_PASSWORD);

const students = PEOPLE.map(([fullName, gender], i) => {
  const className = CLASSES[i % CLASSES.length];
  const studentId = `${className.startsWith('DH57') ? '21' : '22'}${className}${String(i + 1).padStart(3, '0')}`;
  const account = i % 3 !== 2; // 2/3 là tài khoản, 1/3 vào thi nhanh
  const late = i >= 20; // 4 người đăng ký sau khi vòng loại đã đóng
  const base = {
    studentId,
    fullName,
    className,
    birthDate: `${2002 + (i % 3)}-${String(1 + (i * 5) % 12).padStart(2, '0')}-${String(1 + (i * 7) % 28).padStart(2, '0')}`,
    gender,
    phone: `09${String(10000000 + Math.floor(rnd() * 89999999))}`,
    createdAt: iso(late ? now - between(0.2, 1.5) * DAY : now - between(8, 12) * DAY),
    demo: true,
  };
  return account
    ? { ...base, trainingSystem: '', email: `${studentId.toLowerCase()}@mau.hvqy.edu.vn`, passwordHash, kind: 'account', verified: true }
    : { ...base, kind: 'guest', verified: false };
});
data.students.push(...students);

// ── Vòng thi: đã đóng · đang mở · sắp diễn ra ──
const at = (days, hour = 8) => {
  const d = new Date(now + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const roundSpecs = [
  { name: 'Vòng loại (mẫu)', description: 'Vòng loại dành cho toàn bộ học viên.', questionCount: 20, durationMinutes: 20, easy: 10, medium: 8, hard: 2, startAt: at(-9), endAt: at(-6, 22), answersPublished: true },
  { name: 'Vòng bán kết (mẫu)', description: 'Vòng bán kết: câu hỏi khó hơn.', questionCount: 20, durationMinutes: 25, easy: 6, medium: 10, hard: 4, startAt: at(-1), endAt: at(4, 22), answersPublished: false },
  { name: 'Vòng chung kết (mẫu)', description: 'Vòng chung kết, chưa mở.', questionCount: 30, durationMinutes: 40, easy: 8, medium: 14, hard: 8, startAt: at(10), endAt: at(11, 22), answersPublished: false },
];
const rounds = roundSpecs.map((spec) => {
  const round = { id: nextId(data.rounds, 'R'), topics: [], demo: true, ...spec };
  const missing = stockShortages(data, round);
  if (missing.length) {
    console.error(`Ngân hàng câu hỏi chưa đủ cho "${round.name}": ${missing.join('; ')}`);
    process.exit(1);
  }
  data.rounds.push(round);
  return round;
});
const [closedRound, openRound] = rounds;

// ── Bài nộp: sinh đề riêng, chọn đáp án theo "năng lực" của thí sinh, chấm như server ──
const PENALTY = { Dễ: 0, 'Trung bình': 0.07, Khó: 0.18 };

/** Một lượt làm bài: skill 0..1 là xác suất làm đúng câu dễ; forceCorrect cố định số câu đúng nếu cần. */
function sit(student, round, skill, { submittedAt, durationFrac, forceCorrect } = {}) {
  const paper = drawPaper(data, round);
  const durationSec = Math.max(60, Math.round(round.durationMinutes * 60 * (durationFrac ?? between(0.4, 0.92))));
  let order = paper.map((_, i) => i);
  if (forceCorrect != null) order = order.sort(() => rnd() - 0.5);
  const winners = forceCorrect != null ? new Set(order.slice(0, forceCorrect)) : null;
  let correct = 0;
  const review = paper.map((q, i) => {
    const ok = winners ? winners.has(i) : rnd() < Math.max(0.05, skill - PENALTY[q.level]);
    const skipped = !ok && rnd() < 0.04;
    const wrong = pick(q.answers.map((_, k) => k).filter((k) => k !== q.correct));
    if (ok) correct += 1;
    return { no: String(i + 1).padStart(2, '0'), title: q.text, yourAnswer: skipped ? 'Không trả lời' : q.answers[ok ? q.correct : wrong], isCorrect: ok };
  });
  const total = paper.length;
  data.submissions.push({
    id: `S${hex(8)}`,
    studentId: student.studentId,
    fullName: student.fullName,
    className: student.className,
    roundId: round.id,
    roundName: round.name,
    score10: Math.round((correct / total) * 100) / 10,
    correct,
    total,
    durationSec,
    submittedAt: iso(submittedAt),
    review,
    demo: true,
  });
  data.attempts.push({ studentId: student.studentId, roundId: round.id, startedAt: submittedAt - durationSec * 1000, paper: null, demo: true });
}

const skills = students.map((_, i) => 0.42 + ((i * 37) % 53) / 100); // 0.42 … 0.94, trộn đều
// Thời điểm nộp bài ngẫu nhiên trong [from, to], nhưng không sớm hơn lúc thí sinh đăng ký (+20 phút).
const within = (st, from, to) => {
  const lo = Math.max(from, Date.parse(st.createdAt) + 20 * 60_000);
  return lo >= to ? to : lo + rnd() * (to - lo);
};

// Vòng loại (đã đóng): 20 thí sinh đầu; có 1 bài điểm 10, 2 cặp bằng điểm khác thời gian (kiểm tra xếp hạng phụ)
students.slice(0, 20).forEach((st, i) => {
  const span = [Date.parse(closedRound.startAt) + 3600_000, Date.parse(closedRound.endAt) - 3600_000];
  const opts = { submittedAt: within(st, ...span) };
  if (i === 3) Object.assign(opts, { forceCorrect: 20, durationFrac: 0.45 });
  if (i === 7 || i === 8) Object.assign(opts, { forceCorrect: 15, durationFrac: i === 7 ? 0.5 : 0.7 });
  if (i === 11 || i === 12) Object.assign(opts, { forceCorrect: 12, durationFrac: i === 11 ? 0.6 : 0.8 });
  sit(st, closedRound, skills[i], opts);
});

// Vòng bán kết (đang mở): 10 người đã nộp (6 từ vòng loại + 4 người mới), 2 người đang làm dở, còn lại chưa thi
const semiDone = [0, 1, 3, 5, 7, 9, 20, 21, 22, 23];
semiDone.forEach((i) => sit(students[i], openRound, Math.max(0.35, skills[i] - 0.06), { submittedAt: within(students[i], Date.parse(openRound.startAt) + 1800_000, now - 900_000) }));
[2, 4].forEach((i) => {
  data.attempts.push({ studentId: students[i].studentId, roundId: openRound.id, startedAt: now - (4 + i) * 60_000, paper: drawPaper(data, openRound), demo: true });
});

save();

const subs = data.submissions.filter((s) => s.demo);
console.log(`Đã thêm dữ liệu mẫu${removed.students ? ' (thay bộ mẫu cũ)' : ''}:`);
console.log(`  • ${students.length} thí sinh (${students.filter((s) => s.kind === 'account').length} tài khoản, ${students.filter((s) => s.kind === 'guest').length} vào thi nhanh)`);
console.log(`  • ${rounds.length} vòng thi: ${rounds.map((r) => r.name).join(' | ')}`);
console.log(`  • ${subs.length} bài nộp (${subs.filter((s) => s.roundId === closedRound.id).length} vòng loại, ${subs.filter((s) => s.roundId === openRound.id).length} bán kết), 2 lượt đang làm dở`);
const acc = students.filter((s) => s.kind === 'account').slice(0, 3).map((s) => s.studentId).join(', ');
console.log(`\nĐăng nhập thí sinh bằng tài khoản mẫu: ${acc} ... — mật khẩu chung "${DEMO_PASSWORD}".`);
console.log(`Thí sinh "vào thi nhanh" mẫu: ${students.filter((s) => s.kind === 'guest').slice(0, 2).map((s) => `${s.studentId} (${s.fullName})`).join(', ')}.`);
console.log('Xóa sạch dữ liệu mẫu bằng: npm run seed:demo -- --remove');
