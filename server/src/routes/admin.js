import crypto from 'node:crypto';
import express, { Router } from 'express';
import { db, nextId, save } from '../db.js';
import { hashPassword, requireRole, signToken, verifyPassword } from '../auth.js';
import {
  LEVELS,
  currentRound,
  KIND_LABEL,
  defaultBoardRound,
  drawPaper,
  isParticipant,
  kindOf,
  publicRound,
  rankedSubmissions,
  stockShortages,
} from '../domain.js';
import { fmtDuration, rateLimit } from '../util.js';
import { XLSX_MIME, buildWorkbook, buildXlsx } from '../xlsx.js';
import { readXlsx } from '../xlsxRead.js';

export const authRouter = Router();
export const adminRouter = Router();

// Ngưỡng điểm "đạt" dùng cho thống kê (thang 10).
const PASS_SCORE = 5;

authRouter.post('/login', rateLimit({ windowMs: 15 * 60_000, max: 10, message: 'Đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút.' }), (req, res) => {
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const admin = db().admins.find((a) => a.username === username);
  // luôn chạy verify để thời gian phản hồi không lộ việc tài khoản có tồn tại hay không
  const ok = verifyPassword(password, admin?.passwordHash ?? '00:00') && !!admin;
  if (!ok) return res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không đúng.' });
  const token = signToken({ role: 'admin', sub: admin.username }, 8 * 3600);
  res.json({ token, user: { username: admin.username, name: admin.name, role: admin.role } });
});

adminRouter.use(requireRole('admin'));

const bad = (res, error, status = 400) => res.status(status).json({ error });
const text = (v, max) => String(v ?? '').trim().slice(0, max);
const int = (v) => (Number.isFinite(Number(v)) && Number.isInteger(Number(v)) ? Number(v) : NaN);
const isHttpUrl = (v) => /^https?:\/\/[^\s]+$/i.test(v);

// ───────────────────────── Tổng quan ─────────────────────────

adminRouter.get('/overview', (_req, res) => {
  const data = db();
  const now = Date.now();
  const cur = currentRound(data, now);
  const participants = data.students.filter(isParticipant);
  const subs = cur ? data.submissions.filter((s) => s.roundId === cur.id) : [];
  const doneIds = new Set(subs.map((s) => s.studentId));
  const inProgress = cur ? data.attempts.filter((a) => a.roundId === cur.id && !doneIds.has(a.studentId)).length : 0;
  const completed = subs.length;
  const average = subs.length ? +(subs.reduce((n, s) => n + s.score10, 0) / subs.length).toFixed(2) : null;

  // Lượt hoàn thành theo ngày, 12 ngày gần nhất (giờ máy chủ).
  const days = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (11 - i));
    return d;
  });
  const key = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const counts = new Map(days.map((d) => [key(d), 0]));
  for (const s of data.submissions) {
    const k = key(new Date(s.submittedAt));
    if (counts.has(k)) counts.set(k, counts.get(k) + 1);
  }
  const daily = days.map((d) => ({ date: d.toISOString(), count: counts.get(key(d)) }));

  res.json({
    current: cur ? publicRound(data, cur, now) : null,
    registered: participants.length,
    accounts: participants.filter((s) => kindOf(s) === 'account').length,
    guests: participants.filter((s) => kindOf(s) === 'guest').length,
    completed,
    inProgress,
    notStarted: Math.max(0, participants.length - completed - inProgress),
    questionCount: data.questions.length,
    average,
    daily,
  });
});

// ───────────────────────── Vòng thi ─────────────────────────
// Một vòng thi tự khai báo: tên, thời gian mở/đóng, thời lượng, số câu, ma trận độ khó và chủ đề lấy câu.
// Khi thí sinh vào thi, hệ thống tự rút đề ngẫu nhiên riêng cho từng người theo cấu hình này.

function parseRound(body) {
  const topics = Array.isArray(body?.topics) ? [...new Set(body.topics.map((t) => text(t, 80)).filter(Boolean))].slice(0, 30) : [];
  const r = {
    name: text(body?.name, 80),
    description: text(body?.description, 300),
    topics,
    questionCount: int(body?.questionCount),
    durationMinutes: int(body?.durationMinutes),
    easy: int(body?.easy),
    medium: int(body?.medium),
    hard: int(body?.hard),
  };
  if (!r.name) return { error: 'Vui lòng nhập tên vòng thi.' };
  if (!(r.questionCount >= 1 && r.questionCount <= 200)) return { error: 'Số câu hỏi phải từ 1 đến 200.' };
  if (!(r.durationMinutes >= 1 && r.durationMinutes <= 300)) return { error: 'Thời gian làm bài phải từ 1 đến 300 phút.' };
  if (![r.easy, r.medium, r.hard].every((n) => n >= 0)) return { error: 'Ma trận độ khó không hợp lệ.' };
  if (r.easy + r.medium + r.hard !== r.questionCount) return { error: 'Tổng ma trận độ khó phải bằng số câu hỏi.' };

  const hasStart = body?.startAt !== '' && body?.startAt != null;
  const hasEnd = body?.endAt !== '' && body?.endAt != null;
  if (hasStart !== hasEnd) return { error: 'Hãy đặt cả thời gian mở và thời gian đóng (hoặc để trống cả hai).' };
  if (hasStart) {
    const start = Date.parse(body.startAt);
    const end = Date.parse(body.endAt);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return { error: 'Thời gian mở/đóng không hợp lệ.' };
    if (end <= start) return { error: 'Thời gian đóng phải sau thời gian mở.' };
    r.startAt = new Date(start).toISOString();
    r.endAt = new Date(end).toISOString();
  } else {
    r.startAt = null;
    r.endAt = null;
  }
  return { value: r };
}

const hasAttempts = (data, roundId) => data.attempts.some((a) => a.roundId === roundId) || data.submissions.some((s) => s.roundId === roundId);

/** Thống kê của một vòng thi: số người vào thi, đã nộp, điểm trung bình/cao nhất, tỷ lệ đạt. */
function roundStats(data, r) {
  const subs = data.submissions.filter((s) => s.roundId === r.id);
  const started = data.attempts.filter((a) => a.roundId === r.id).length;
  const n = subs.length;
  return {
    started,
    submitted: n,
    inProgress: Math.max(0, started - n),
    average: n ? +(subs.reduce((t, s) => t + s.score10, 0) / n).toFixed(2) : null,
    highest: n ? Math.max(...subs.map((s) => s.score10)) : null,
    passRate: n ? +((subs.filter((s) => s.score10 >= PASS_SCORE).length / n) * 100).toFixed(1) : null,
    passScore: PASS_SCORE,
  };
}

const adminRound = (data, r) => ({
  ...publicRound(data, r),
  locked: hasAttempts(data, r.id),
  shortages: stockShortages(data, r),
  stats: roundStats(data, r),
});

adminRouter.get('/rounds', (_req, res) => {
  const data = db();
  res.json({ rounds: data.rounds.map((r) => adminRound(data, r)) });
});

adminRouter.post('/rounds', (req, res) => {
  const { value, error } = parseRound(req.body);
  if (error) return bad(res, error);
  const data = db();
  const round = { id: nextId(data.rounds, 'R'), ...value, answersPublished: false };
  data.rounds.push(round);
  save();
  res.status(201).json({ round: adminRound(data, round) });
});

adminRouter.put('/rounds/:id', (req, res) => {
  const data = db();
  const idx = data.rounds.findIndex((r) => r.id === req.params.id);
  if (idx < 0) return bad(res, 'Không tìm thấy vòng thi.', 404);
  const { value, error } = parseRound(req.body);
  if (error) return bad(res, error);
  const prev = data.rounds[idx];
  if (hasAttempts(data, prev.id)) {
    const same = ['questionCount', 'durationMinutes', 'easy', 'medium', 'hard'].every((k) => prev[k] === value[k]) &&
      JSON.stringify([...prev.topics].sort()) === JSON.stringify([...value.topics].sort());
    if (!same) return bad(res, 'Đã có thí sinh vào thi nên không thể đổi số câu, thời lượng, ma trận hay chủ đề. Vẫn có thể đổi tên, mô tả và thời gian mở/đóng.', 409);
  }
  data.rounds[idx] = { ...prev, ...value };
  save();
  res.json({ round: adminRound(data, data.rounds[idx]) });
});

adminRouter.delete('/rounds/:id', (req, res) => {
  const data = db();
  if (!data.rounds.some((r) => r.id === req.params.id)) return bad(res, 'Không tìm thấy vòng thi.', 404);
  if (data.submissions.some((s) => s.roundId === req.params.id)) return bad(res, 'Vòng thi đã có bài nộp, không thể xóa.', 409);
  data.rounds = data.rounds.filter((r) => r.id !== req.params.id);
  data.attempts = data.attempts.filter((a) => a.roundId !== req.params.id);
  save();
  res.status(204).end();
});

/** Rút thử một đề ngẫu nhiên (không lưu) để Ban tổ chức kiểm tra cấu hình. */
adminRouter.post('/rounds/:id/preview', (req, res) => {
  const data = db();
  const round = data.rounds.find((r) => r.id === req.params.id);
  if (!round) return bad(res, 'Không tìm thấy vòng thi.', 404);
  const missing = stockShortages(data, round);
  if (missing.length) return bad(res, `Ngân hàng câu hỏi chưa đủ (${missing.join(' · ')}).`, 409);
  res.json({ questions: drawPaper(data, round).map((q) => ({ id: q.id, text: q.text, topic: q.topic, level: q.level })) });
});

/** Công bố / ẩn đáp án chi tiết cho thí sinh khi tra cứu. */
adminRouter.post('/rounds/:id/answers', (req, res) => {
  const data = db();
  const round = data.rounds.find((r) => r.id === req.params.id);
  if (!round) return bad(res, 'Không tìm thấy vòng thi.', 404);
  round.answersPublished = !!req.body?.published;
  save();
  res.json({ round: adminRound(data, round) });
});

// ───────────────────────── Ngân hàng câu hỏi ─────────────────────────

const TYPES = new Set(['single', 'multiple', 'trueFalse']);

function parseQuestion(body) {
  const qText = String(body?.text ?? '').trim();
  const type = body?.type ?? 'single';
  const answers = Array.isArray(body?.answers) ? body.answers.map((a) => String(a).trim()) : [];
  if (!qText || qText.length > 1000) return { error: 'Nội dung câu hỏi không hợp lệ.' };
  if (!TYPES.has(type)) return { error: 'Loại câu hỏi không hợp lệ.' };
  if (answers.length < 2 || answers.length > 8 || answers.some((a) => !a)) return { error: 'Cần từ 2 đến 8 phương án, không để trống.' };
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < answers.length;
  let correct = body.correct;
  if (type === 'multiple') {
    if (!Array.isArray(correct) || !correct.length || !correct.every(valid)) return { error: 'Đáp án đúng không hợp lệ.' };
    correct = [...new Set(correct)].sort((a, b) => a - b);
  } else if (!valid(correct)) return { error: 'Đáp án đúng không hợp lệ.' };
  const topic = text(body.topic, 60);
  if (!topic) return { error: 'Vui lòng nhập chủ đề.' };
  return {
    value: {
      type, text: qText, answers, correct, topic,
      level: LEVELS.includes(body.level) ? body.level : 'Trung bình',
      explanation: text(body.explanation, 1000),
    },
  };
}

adminRouter.get('/questions', (_req, res) => res.json({ questions: db().questions }));

adminRouter.post('/questions', (req, res) => {
  const { value, error } = parseQuestion(req.body);
  if (error) return bad(res, error);
  const data = db();
  const question = { id: nextId(data.questions, 'Q'), ...value, createdAt: new Date().toISOString() };
  data.questions.push(question);
  save();
  res.status(201).json({ question });
});

adminRouter.put('/questions/:id', (req, res) => {
  const data = db();
  const idx = data.questions.findIndex((q) => q.id === req.params.id);
  if (idx < 0) return bad(res, 'Không tìm thấy câu hỏi.', 404);
  const { value, error } = parseQuestion(req.body);
  if (error) return bad(res, error);
  data.questions[idx] = { id: req.params.id, ...value, createdAt: data.questions[idx].createdAt };
  save();
  res.json({ question: data.questions[idx] });
});

adminRouter.delete('/questions/:id', (req, res) => {
  const data = db();
  const before = data.questions.length;
  data.questions = data.questions.filter((q) => q.id !== req.params.id);
  if (data.questions.length === before) return bad(res, 'Không tìm thấy câu hỏi.', 404);
  save();
  res.status(204).end();
});

/** Xóa nhiều câu hỏi cùng lúc: body { ids: ['Q001', ...] }. Mã không tồn tại thì bỏ qua. */
adminRouter.post('/questions/bulk-delete', (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 5000 || ids.some((x) => typeof x !== 'string')) {
    return bad(res, 'Danh sách câu hỏi cần xóa không hợp lệ.');
  }
  const set = new Set(ids);
  const data = db();
  const before = data.questions.length;
  data.questions = data.questions.filter((q) => !set.has(q.id));
  const deleted = before - data.questions.length;
  if (deleted) save();
  res.json({ deleted, total: data.questions.length });
});

// ── Chủ đề ──

/** Danh sách chủ đề = chủ đề tạo trước + chủ đề đang có câu hỏi, kèm số câu. */
function topicList(data) {
  const counts = new Map(data.topics.map((t) => [t, 0]));
  for (const q of data.questions) counts.set(q.topic, (counts.get(q.topic) || 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
const sameTopic = (a, b) => a.toLowerCase() === b.toLowerCase();

adminRouter.get('/topics', (_req, res) => res.json({ topics: topicList(db()) }));

adminRouter.post('/topics', (req, res) => {
  const data = db();
  const name = text(req.body?.name, 60);
  if (!name) return bad(res, 'Vui lòng nhập tên chủ đề.');
  if (topicList(data).some((t) => sameTopic(t.name, name))) return bad(res, 'Chủ đề này đã tồn tại.');
  data.topics.push(name);
  save();
  res.status(201).json({ topics: topicList(data) });
});

/** Đổi tên chủ đề: cập nhật cả câu hỏi và cấu hình các vòng thi đang dùng chủ đề đó. */
adminRouter.put('/topics', (req, res) => {
  const data = db();
  const from = text(req.body?.from, 60);
  const to = text(req.body?.to, 60);
  if (!to) return bad(res, 'Vui lòng nhập tên chủ đề.');
  const list = topicList(data);
  if (!list.some((t) => t.name === from)) return bad(res, 'Không tìm thấy chủ đề.', 404);
  if (list.some((t) => t.name !== from && sameTopic(t.name, to))) return bad(res, 'Đã có chủ đề trùng tên này.');
  data.topics = data.topics.map((t) => (t === from ? to : t));
  for (const q of data.questions) if (q.topic === from) q.topic = to;
  for (const r of data.rounds) r.topics = r.topics.map((t) => (t === from ? to : t));
  save();
  res.json({ topics: topicList(data) });
});

adminRouter.delete('/topics', (req, res) => {
  const data = db();
  const name = text(req.query.name, 60);
  const topic = topicList(data).find((t) => t.name === name);
  if (!topic) return bad(res, 'Không tìm thấy chủ đề.', 404);
  if (topic.count) return bad(res, `Chủ đề còn ${topic.count} câu hỏi. Hãy chuyển hoặc xóa các câu hỏi đó trước.`);
  const used = data.rounds.find((r) => r.topics.includes(name));
  if (used) return bad(res, `Chủ đề đang được dùng trong “${used.name}”.`);
  data.topics = data.topics.filter((t) => t !== name);
  save();
  res.json({ topics: topicList(data) });
});

// ── Nhập câu hỏi từ Excel ──

// Thứ tự cột của file mẫu.
const IMPORT_HEADER = ['Chủ đề', 'Mức độ', 'Nội dung câu hỏi', 'Phương án A', 'Phương án B', 'Phương án C', 'Phương án D', 'Phương án E', 'Phương án F', 'Đáp án đúng', 'Giải thích'];
const MAX_IMPORT_ROWS = 2000;

adminRouter.get('/questions/template', (_req, res) => {
  const example = '(Ví dụ — dòng này sẽ được bỏ qua)';
  const guide = [
    ['Chủ đề', 'Bắt buộc, tối đa 60 ký tự. Chủ đề chưa có sẽ được tạo tự động.'],
    ['Mức độ', 'Bắt buộc: Dễ, Trung bình hoặc Khó.'],
    ['Nội dung câu hỏi', 'Bắt buộc, tối đa 1000 ký tự.'],
    ['Phương án A–F', 'Cần ít nhất 2 phương án, điền liên tục từ A, tối đa 6. Để trống các cột phương án không dùng.'],
    ['Đáp án đúng', 'Ghi chữ cái của phương án đúng, ví dụ B. Câu nhiều đáp án đúng ghi nhiều chữ cái, ví dụ A, C.'],
    ['Giải thích', 'Không bắt buộc.'],
    ['Loại câu hỏi', 'Tự nhận biết: một chữ cái là câu một đáp án; nhiều chữ cái là câu nhiều đáp án; hai phương án “Đúng” và “Sai” là câu Đúng/Sai.'],
    ['Lưu ý', 'Dòng đầu tiên là tiêu đề, không đổi thứ tự cột. Câu có nội dung trùng với câu đã có trong ngân hàng sẽ được bỏ qua. Nếu có dòng lỗi, không câu nào được nhập và hệ thống nêu rõ từng dòng.'],
  ];
  const rows = [
    [example, 'Dễ', 'Nội dung câu hỏi một đáp án đúng?', 'Phương án sai', 'Phương án đúng', 'Phương án sai', 'Phương án sai', '', '', 'B', 'Vì sao phương án B đúng'],
    [example, 'Trung bình', 'Nội dung câu hỏi nhiều đáp án đúng?', 'Đúng 1', 'Sai', 'Đúng 2', 'Sai', '', '', 'A, C', ''],
  ];
  res.set({ 'Content-Type': XLSX_MIME, 'Content-Disposition': 'attachment; filename="mau-nhap-cau-hoi.xlsx"' });
  res.send(buildWorkbook([
    { name: 'Câu hỏi', header: IMPORT_HEADER, rows },
    { name: 'Hướng dẫn', header: ['Cột', 'Cách điền'], rows: guide },
  ]));
});

adminRouter.post('/questions/import', express.raw({ type: () => true, limit: '5mb' }), (req, res) => {
  if (!Buffer.isBuffer(req.body) || !req.body.length) return bad(res, 'Chưa chọn file Excel.');
  let sheet;
  try {
    sheet = readXlsx(req.body);
  } catch {
    return bad(res, 'Không đọc được file. Hãy dùng file Excel (.xlsx), tốt nhất là tải file mẫu về điền.');
  }
  const norm = (v) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (norm(sheet[0]?.[0]) !== 'chủ đề' || norm(sheet[0]?.[2]) !== 'nội dung câu hỏi') {
    return bad(res, 'File không đúng mẫu (thiếu hàng tiêu đề). Hãy tải file mẫu về và điền vào đó.');
  }
  const body = sheet.slice(1);
  if (body.length > MAX_IMPORT_ROWS) return bad(res, `File có quá nhiều dòng (tối đa ${MAX_IMPORT_ROWS}).`);

  const data = db();
  const have = new Set(data.questions.map((q) => q.text.trim()));
  const errors = [];
  const valid = [];
  let skipped = 0;
  let examples = 0;
  body.forEach((row, idx) => {
    const line = idx + 2; // số dòng trong Excel
    const cell = (i) => String(row?.[i] ?? '').trim();
    if (!row || row.every((c) => !String(c ?? '').trim())) return;
    if (cell(0).startsWith('(Ví dụ')) {
      examples += 1;
      return;
    }
    const level = LEVELS.find((l) => norm(l) === norm(cell(1)));
    if (!level) return errors.push(`Dòng ${line}: Mức độ phải là Dễ, Trung bình hoặc Khó.`);
    const cols = [3, 4, 5, 6, 7, 8].map(cell);
    let n = cols.length;
    while (n > 0 && !cols[n - 1]) n -= 1;
    const answers = cols.slice(0, n);
    if (answers.some((a) => !a)) return errors.push(`Dòng ${line}: các phương án phải điền liên tục từ A, không bỏ trống ở giữa.`);
    const raw = cell(9).toUpperCase();
    const letters = [...new Set(raw.match(/[A-F]/g) || [])];
    if (!raw || raw.replace(/[A-F\s,;/]/g, '')) return errors.push(`Dòng ${line}: Đáp án đúng ghi chữ cái phương án, ví dụ B hoặc A, C.`);
    const idxs = letters.map((l) => l.charCodeAt(0) - 65).sort((a, b) => a - b);
    if (idxs.some((i) => i >= answers.length)) return errors.push(`Dòng ${line}: Đáp án đúng trỏ tới phương án không có nội dung.`);
    const trueFalse = answers.length === 2 && norm(answers[0]) === 'đúng' && norm(answers[1]) === 'sai';
    const type = idxs.length > 1 ? 'multiple' : trueFalse ? 'trueFalse' : 'single';
    const { value, error } = parseQuestion({
      type, topic: cell(0), level, text: cell(2), answers,
      correct: type === 'multiple' ? idxs : idxs[0], explanation: cell(10),
    });
    if (error) return errors.push(`Dòng ${line}: ${error}`);
    if (have.has(value.text)) {
      skipped += 1;
      return;
    }
    have.add(value.text); // trùng ngay trong file cũng chỉ lấy một lần
    valid.push(value);
  });

  if (errors.length) {
    const shown = errors.slice(0, 20);
    if (errors.length > shown.length) shown.push(`… và ${errors.length - shown.length} dòng lỗi khác.`);
    return res.status(400).json({ error: `File có ${errors.length} dòng lỗi, chưa câu nào được nhập.`, errors: shown });
  }
  if (!valid.length && !skipped) return bad(res, 'File không có câu hỏi nào để nhập.');

  const now = new Date().toISOString();
  for (const value of valid) data.questions.push({ id: nextId(data.questions, 'Q'), ...value, createdAt: now });
  if (valid.length) save();
  res.json({ added: valid.length, skipped, examples, total: data.questions.length });
});

// ───────────────────────── Thí sinh ─────────────────────────

/** Thông tin cá nhân của một thí sinh (kết quả thi xem ở mục Kết quả & xếp hạng). */
function participantRow(s) {
  return {
    code: s.studentId,
    name: s.fullName,
    className: s.className || '',
    kind: kindOf(s),
    kindLabel: KIND_LABEL[kindOf(s)],
    birthDate: s.birthDate || '',
    gender: s.gender || '',
    phone: s.phone || '',
    email: s.email || '',
    registeredAt: s.createdAt,
  };
}

adminRouter.get('/participants', (_req, res) => {
  const data = db();
  res.json({ participants: data.students.filter(isParticipant).map(participantRow) });
});

/** Thông tin cá nhân + kết quả từng vòng (kèm bài làm chi tiết) của một thí sinh. */
adminRouter.get('/participants/:code/results', (req, res) => {
  const data = db();
  const s = data.students.find((x) => x.studentId === req.params.code);
  if (!s) return bad(res, 'Không tìm thấy thí sinh.', 404);
  const subs = data.submissions.filter((x) => x.studentId === s.studentId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const inProgress = data.attempts.filter((a) => a.studentId === s.studentId && !subs.some((x) => x.roundId === a.roundId));
  res.json({
    profile: participantRow(s),
    rounds: [
      ...inProgress.map((a) => ({ roundId: a.roundId, round: data.rounds.find((r) => r.id === a.roundId)?.name || '', state: 'inProgress' })),
      ...subs.map((x) => ({
        roundId: x.roundId,
        round: x.roundName,
        state: 'done',
        score: x.score10,
        correct: x.correct,
        total: x.total,
        time: fmtDuration(x.durationSec),
        submittedAt: x.submittedAt,
        review: x.review,
      })),
    ],
  });
});

/**
 * Ban tổ chức đổi mật khẩu cho thí sinh có tài khoản (khi họ quên). Body { password } tùy chọn (8–100 ký tự);
 * bỏ trống thì hệ thống tạo mật khẩu ngẫu nhiên. Trả về mật khẩu đã đặt để gửi cho thí sinh.
 */
adminRouter.post('/participants/:code/reset-password', (req, res) => {
  const student = db().students.find((s) => s.studentId === req.params.code);
  if (!student) return bad(res, 'Không tìm thấy thí sinh.', 404);
  if (kindOf(student) !== 'account') return bad(res, 'Thí sinh vào thi nhanh không có mật khẩu để đổi.');
  let password = req.body?.password;
  if (password === undefined || password === '') {
    const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm: l I 1 O 0 o
    password = Array.from({ length: 10 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 100) return bad(res, 'Mật khẩu cần từ 8 ký tự trở lên.');
  student.passwordHash = hashPassword(password);
  student.verified = true;
  save();
  res.json({ password });
});

// ───────────────────────── Kết quả & xếp hạng ─────────────────────────

adminRouter.get('/ranking', (req, res) => {
  const data = db();
  const round = data.rounds.find((r) => r.id === req.query.roundId) || defaultBoardRound(data);
  const ranked = round ? rankedSubmissions(data, round.id) : [];
  res.json({
    rounds: data.rounds
      .slice()
      .sort((a, b) => (Date.parse(a.startAt) || 0) - (Date.parse(b.startAt) || 0))
      .map((r) => ({ id: r.id, label: r.name, count: data.submissions.filter((x) => x.roundId === r.id).length })),
    round: round && adminRound(data, round),
    summary: {
      count: ranked.length,
      average: ranked.length ? +(ranked.reduce((n, s) => n + s.score10, 0) / ranked.length).toFixed(2) : null,
      highest: ranked.length ? ranked[0].score10 : null,
      passRate: ranked.length ? +((ranked.filter((s) => s.score10 >= PASS_SCORE).length / ranked.length) * 100).toFixed(1) : null,
      passScore: PASS_SCORE,
    },
    rows: ranked.slice(0, 500).map((s, i) => {
      const st = data.students.find((x) => x.studentId === s.studentId);
      return {
        rank: i + 1,
        name: s.fullName,
        studentId: s.studentId,
        className: s.className || '',
        kindLabel: st ? KIND_LABEL[kindOf(st)] : '',
        birthDate: st?.birthDate || '',
        gender: st?.gender || '',
        phone: st?.phone || '',
        email: st?.email || '',
        score: s.score10,
        correct: s.correct,
        total: s.total,
        time: fmtDuration(s.durationSec),
      };
    }),
  });
});

// ───────────────────────── Xuất Excel (.xlsx) ─────────────────────────

const GENDER = { male: 'Nam', female: 'Nữ', nam: 'Nam', nu: 'Nữ', Nam: 'Nam', 'Nữ': 'Nữ' };
const dateTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false }) : '');

function sendXlsx(res, filename, sheet, header, rows) {
  res.set({ 'Content-Type': XLSX_MIME, 'Content-Disposition': `attachment; filename="${filename}.xlsx"` });
  res.send(buildXlsx(sheet, header, rows));
}

/** Danh sách thí sinh (thông tin cá nhân). Lọc theo hình thức bằng ?kind=account|guest. */
adminRouter.get('/export/participants', (req, res) => {
  const data = db();
  const kind = req.query.kind === 'account' || req.query.kind === 'guest' ? req.query.kind : null;
  const list = data.students.filter(isParticipant).map(participantRow).filter((p) => !kind || p.kind === kind);
  const header = ['STT', 'Mã học viên', 'Họ và tên', 'Lớp', 'Hình thức', 'Ngày sinh', 'Giới tính', 'Số điện thoại', 'Email', 'Đăng ký lúc'];
  const rows = list.map((p, i) => [i + 1, p.code, p.name, p.className, p.kindLabel, p.birthDate.split('-').reverse().join('/'), GENDER[p.gender] || p.gender, p.phone, p.email, dateTime(p.registeredAt)]);
  sendXlsx(res, `thi-sinh${kind ? `-${kind}` : ''}`, 'Thí sinh', header, rows);
});

/** Kết quả và xếp hạng của một vòng thi. */
adminRouter.get('/export/results', (req, res) => {
  const data = db();
  const round = data.rounds.find((r) => r.id === req.query.roundId) || defaultBoardRound(data);
  if (!round) return bad(res, 'Chưa có vòng thi nào để xuất dữ liệu.', 404);
  const byId = new Map(data.students.map((s) => [s.studentId, s]));
  const rows = rankedSubmissions(data, round.id).map((s, i) => {
    const st = byId.get(s.studentId);
    return [
      i + 1, s.studentId, s.fullName, s.className || '', st ? KIND_LABEL[kindOf(st)] : '',
      (st?.birthDate || '').split('-').reverse().join('/'), GENDER[st?.gender] || st?.gender || '', st?.phone || '', st?.email || '',
      s.score10, s.correct, s.total, fmtDuration(s.durationSec), dateTime(s.submittedAt),
    ];
  });
  sendXlsx(
    res,
    `ket-qua-${round.id}`,
    'Kết quả',
    ['Hạng', 'Mã học viên', 'Họ và tên', 'Lớp', 'Hình thức', 'Ngày sinh', 'Giới tính', 'Số điện thoại', 'Email', 'Điểm', 'Số câu đúng', 'Tổng số câu', 'Thời gian làm bài', 'Nộp lúc'],
    rows,
  );
});

// ───────────────────────── Tin tức & thông tin liên hệ ─────────────────────────

function parsePost(body) {
  const title = text(body?.title, 200);
  const imageUrl = text(body?.imageUrl, 500);
  const sourceUrl = text(body?.sourceUrl, 500);
  if (!title) return { error: 'Vui lòng nhập tiêu đề.' };
  if (imageUrl && !isHttpUrl(imageUrl)) return { error: 'Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://.' };
  if (sourceUrl && !isHttpUrl(sourceUrl)) return { error: 'Đường dẫn bài gốc phải bắt đầu bằng http:// hoặc https://.' };
  let publishedAt = null;
  if (body?.publishedAt) {
    const t = Date.parse(body.publishedAt);
    if (!Number.isFinite(t)) return { error: 'Ngày đăng không hợp lệ.' };
    publishedAt = new Date(t).toISOString();
  }
  return {
    value: {
      title,
      category: text(body?.category, 40) || 'Tin tức',
      imageUrl,
      sourceUrl,
      publishedAt,
      status: body?.status === 'published' ? 'published' : 'draft',
    },
  };
}

const postDate = (p) => p.publishedAt || p.createdAt;
adminRouter.get('/posts', (_req, res) => res.json({ posts: [...db().posts].sort((a, b) => postDate(b).localeCompare(postDate(a))) }));

adminRouter.post('/posts', (req, res) => {
  const { value, error } = parsePost(req.body);
  if (error) return bad(res, error);
  const data = db();
  const post = { id: nextId(data.posts, 'P'), ...value, createdAt: new Date().toISOString() };
  data.posts.push(post);
  save();
  res.status(201).json({ post });
});

adminRouter.put('/posts/:id', (req, res) => {
  const data = db();
  const idx = data.posts.findIndex((p) => p.id === req.params.id);
  if (idx < 0) return bad(res, 'Không tìm thấy bài viết.', 404);
  const { value, error } = parsePost(req.body);
  if (error) return bad(res, error);
  data.posts[idx] = { ...data.posts[idx], ...value };
  save();
  res.json({ post: data.posts[idx] });
});

adminRouter.delete('/posts/:id', (req, res) => {
  const data = db();
  const before = data.posts.length;
  data.posts = data.posts.filter((p) => p.id !== req.params.id);
  if (data.posts.length === before) return bad(res, 'Không tìm thấy bài viết.', 404);
  save();
  res.status(204).end();
});

adminRouter.get('/settings', (_req, res) => res.json({ settings: db().settings }));

adminRouter.put('/settings', (req, res) => {
  const email = text(req.body?.contactEmail, 100).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 'Email liên hệ không hợp lệ.');
  const data = db();
  data.settings = { organizer: text(req.body?.organizer, 120), contactEmail: email, hotline: text(req.body?.hotline, 30) };
  save();
  res.json({ settings: data.settings });
});
