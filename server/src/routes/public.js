import crypto from 'node:crypto';
import { Router } from 'express';
import { db, save } from '../db.js';
import { hashPassword, requireRole, signToken, verifyPassword } from '../auth.js';
import { currentRound, defaultBoardRound, isParticipant, kindOf, publicRound, rankedSubmissions } from '../domain.js';
import { byRank, fmtDuration, maskId, rateLimit } from '../util.js';

const router = Router();

const STUDENT_ID = /^\d{2}[A-Z]{2}\d{2}[A-Z]\d{3}$/; // VD: 21DH57C001
const PHONE = /^(0|\+84)\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
const str = (v, max = 120) => String(v ?? '').trim().slice(0, max);

export const postDate = (p) => p.publishedAt || p.createdAt;
export const publicPost = (p) => ({ id: p.id, title: p.title, category: p.category, imageUrl: p.imageUrl, sourceUrl: p.sourceUrl || '', createdAt: postDate(p) });

/** Số liệu tổng quan cho trang chủ / trang thí sinh: toàn bộ lấy từ dữ liệu thật. */
router.get('/overview', (_req, res) => {
  const data = db();
  const now = Date.now();
  const cur = currentRound(data, now);
  const startOf = (r) => (r.startAt ? Date.parse(r.startAt) : Infinity);
  res.json({
    settings: data.settings,
    stats: {
      rounds: data.rounds.length,
      students: data.students.filter(isParticipant).length,
      questions: data.questions.length,
      submissions: data.submissions.length,
    },
    rounds: data.rounds.map((r) => publicRound(data, r, now)).sort((a, b) => startOf(a) - startOf(b)),
    current: cur ? publicRound(data, cur, now) : null,
    posts: data.posts
      .filter((p) => p.status === 'published')
      .sort((a, b) => postDate(b).localeCompare(postDate(a)))
      .slice(0, 6)
      .map(publicPost),
  });
});

/** Đăng ký tài khoản (thông tin + mật khẩu): tạo tài khoản và đăng nhập luôn, không cần OTP. */
router.post('/register', rateLimit({ windowMs: 10 * 60_000, max: 30 }), (req, res) => {
  const b = req.body || {};
  const f = {
    studentId: str(b.studentId, 20).toUpperCase(),
    fullName: str(b.fullName, 80),
    className: str(b.className, 20).toUpperCase(),
    trainingSystem: str(b.trainingSystem, 60),
    phone: str(b.phone, 20).replace(/\s/g, ''),
    email: str(b.email, 100).toLowerCase(),
    birthDate: str(b.birthDate, 10),
    gender: str(b.gender, 10),
  };
  const password = String(b.password ?? '');

  if (password.length < 8 || password.length > 100) return res.status(400).json({ error: 'Mật khẩu cần từ 8 ký tự trở lên.' });
  if (password !== String(b.passwordConfirm ?? '')) return res.status(400).json({ error: 'Mật khẩu nhập lại không khớp.' });
  if (!STUDENT_ID.test(f.studentId)) return res.status(400).json({ error: 'Mã học viên không hợp lệ (VD: 21DH57C001).' });
  if (f.fullName.length < 2) return res.status(400).json({ error: 'Vui lòng nhập họ và tên.' });
  if (f.phone && !PHONE.test(f.phone)) return res.status(400).json({ error: 'Số điện thoại không hợp lệ.' });
  if (f.email && !EMAIL.test(f.email)) return res.status(400).json({ error: 'Email không hợp lệ.' });
  if (!f.phone) return res.status(400).json({ error: 'Vui lòng nhập số điện thoại.' });

  const data = db();
  const existing = data.students.find((s) => s.studentId === f.studentId);
  // Mã học viên đã có tài khoản xác thực và đặt mật khẩu thì phải đăng nhập, không đăng ký đè.
  if (existing?.verified && existing.passwordHash) {
    return res.status(409).json({ error: 'Mã học viên này đã có tài khoản. Hãy chuyển sang “Đăng nhập”.' });
  }
  // Mã học viên đã đăng ký thì họ tên phải trùng, tránh người khác chiếm mã.
  if (existing && norm(existing.fullName) !== norm(f.fullName)) {
    return res.status(400).json({ error: 'Mã học viên này đã được đăng ký với họ tên khác.' });
  }

  const passwordHash = hashPassword(password);
  let student = existing;
  if (student) Object.assign(student, { ...f, fullName: student.fullName, passwordHash, kind: 'account', verified: true });
  else {
    student = { ...f, passwordHash, kind: 'account', verified: true, createdAt: new Date().toISOString() };
    data.students.push(student);
  }
  save();
  res.json({ token: signToken({ role: 'student', sub: f.studentId }, 6 * 3600), student: publicStudent(student) });
});

/** Đăng nhập thí sinh đã có tài khoản (mã học viên + mật khẩu). */
router.post('/student/login', rateLimit({ windowMs: 15 * 60_000, max: 20, message: 'Đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút.' }), (req, res) => {
  const studentId = str(req.body?.studentId, 20).toUpperCase();
  const password = String(req.body?.password ?? '');
  const student = db().students.find((s) => s.studentId === studentId);
  const usable = !!student?.verified && !!student.passwordHash;
  // luôn chạy verify để thời gian phản hồi không lộ việc tài khoản có tồn tại hay không
  const ok = verifyPassword(password, student?.passwordHash ?? '00:00') && usable;
  if (!ok) return res.status(401).json({ error: 'Mã học viên hoặc mật khẩu không đúng. Nếu bạn chưa có tài khoản hoặc chưa đặt mật khẩu, hãy đăng ký.' });
  res.json({ token: signToken({ role: 'student', sub: studentId }, 6 * 3600), student: publicStudent(student) });
});

// ───────────── Hồ sơ và đổi mật khẩu (quên mật khẩu thì liên hệ Ban tổ chức để được cấp mật khẩu tạm) ─────────────

const profileOf = (s) => ({
  studentId: s.studentId,
  fullName: s.fullName,
  className: s.className || '',
  birthDate: s.birthDate || '',
  gender: s.gender || '',
  phone: s.phone || '',
  email: s.email || '',
  kind: kindOf(s),
  hasPassword: !!s.passwordHash,
});

/** Kiểm tra mật khẩu mới + nhập lại; trả về thông báo lỗi hoặc '' nếu hợp lệ. */
const passwordError = (password, confirm) => {
  if (password.length < 8 || password.length > 100) return 'Mật khẩu cần từ 8 ký tự trở lên.';
  if (password !== confirm) return 'Mật khẩu nhập lại không khớp.';
  return '';
};

const studentOnly = requireRole('student');

/** Hồ sơ của thí sinh đang đăng nhập. */
router.get('/student/me', studentOnly, (req, res) => {
  const student = db().students.find((s) => s.studentId === req.user.sub);
  if (!student) return res.status(401).json({ error: 'Bạn chưa đăng nhập hoặc phiên đã hết hạn.' });
  res.json({ profile: profileOf(student) });
});

/** Sửa thông tin cá nhân (không đổi được mã học viên). Tên và lớp được cập nhật cả trên các bài đã nộp. */
router.put('/student/me', studentOnly, rateLimit({ windowMs: 10 * 60_000, max: 30 }), (req, res) => {
  const data = db();
  const student = data.students.find((s) => s.studentId === req.user.sub);
  if (!student) return res.status(401).json({ error: 'Bạn chưa đăng nhập hoặc phiên đã hết hạn.' });
  const b = req.body || {};
  const f = {
    fullName: str(b.fullName, 80),
    className: str(b.className, 20).toUpperCase(),
    birthDate: str(b.birthDate, 10),
    gender: str(b.gender, 10),
    phone: str(b.phone, 20).replace(/\s/g, ''),
    email: str(b.email, 100).toLowerCase(),
  };
  if (f.fullName.length < 2) return res.status(400).json({ error: 'Vui lòng nhập họ và tên.' });
  const born = /^\d{4}-\d{2}-\d{2}$/.test(f.birthDate) ? Date.parse(f.birthDate) : NaN;
  if (!(born >= Date.parse('1940-01-01') && born <= Date.now())) return res.status(400).json({ error: 'Ngày sinh không hợp lệ.' });
  if (!['Nam', 'Nữ'].includes(f.gender)) return res.status(400).json({ error: 'Vui lòng chọn giới tính.' });
  if (!f.className) return res.status(400).json({ error: 'Vui lòng nhập lớp.' });
  if (!PHONE.test(f.phone)) return res.status(400).json({ error: 'Số điện thoại không hợp lệ.' });
  if (f.email && !EMAIL.test(f.email)) return res.status(400).json({ error: 'Email không hợp lệ.' });

  Object.assign(student, f);
  for (const sub of data.submissions) {
    if (sub.studentId === student.studentId) Object.assign(sub, { fullName: f.fullName, className: f.className });
  }
  save();
  res.json({ profile: profileOf(student), student: publicStudent(student) });
});

/** Đổi mật khẩu khi đang đăng nhập: cần mật khẩu hiện tại. */
router.post('/student/password', studentOnly, rateLimit({ windowMs: 15 * 60_000, max: 10, message: 'Thử quá nhiều lần, vui lòng thử lại sau 15 phút.' }), (req, res) => {
  const student = db().students.find((s) => s.studentId === req.user.sub);
  if (!student?.passwordHash) return res.status(400).json({ error: 'Tài khoản này chưa đặt mật khẩu (vào thi nhanh). Hãy đăng ký tài khoản để có mật khẩu.' });
  const b = req.body || {};
  if (!verifyPassword(String(b.current ?? ''), student.passwordHash)) return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  const password = String(b.password ?? '');
  const bad = passwordError(password, String(b.passwordConfirm ?? ''));
  if (bad) return res.status(400).json({ error: bad });
  student.passwordHash = hashPassword(password);
  save();
  res.json({ ok: true });
});

/** Vào thi nhanh: điền thông tin cơ bản, không cần tài khoản. */
router.post('/enter', rateLimit({ windowMs: 10 * 60_000, max: 60 }), (req, res) => {
  const b = req.body || {};
  const studentId = str(b.studentId, 20).toUpperCase();
  const fullName = str(b.fullName, 80);
  const className = str(b.className, 20).toUpperCase();
  const birthDate = str(b.birthDate, 10);
  const gender = str(b.gender, 10);
  const phone = str(b.phone, 20).replace(/\s/g, '');
  if (fullName.length < 2) return res.status(400).json({ error: 'Vui lòng nhập họ và tên.' });
  const born = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? Date.parse(birthDate) : NaN;
  if (!(born >= Date.parse('1940-01-01') && born <= Date.now())) return res.status(400).json({ error: 'Ngày sinh không hợp lệ.' });
  if (!['Nam', 'Nữ'].includes(gender)) return res.status(400).json({ error: 'Vui lòng chọn giới tính.' });
  if (!STUDENT_ID.test(studentId)) return res.status(400).json({ error: 'Mã học viên không hợp lệ (VD: 21DH57C001).' });
  if (!className) return res.status(400).json({ error: 'Vui lòng nhập lớp.' });
  if (!PHONE.test(phone)) return res.status(400).json({ error: 'Số điện thoại không hợp lệ.' });

  const data = db();
  let student = data.students.find((s) => s.studentId === studentId);
  if (student) {
    if (kindOf(student) === 'account' && student.verified) {
      return res.status(409).json({ error: 'Mã học viên này đã đăng ký tài khoản. Hãy chuyển sang “Đăng nhập”.' });
    }
    if (norm(student.fullName) !== norm(fullName)) {
      return res.status(400).json({ error: 'Mã học viên này đã được dùng với họ tên khác.' });
    }
    Object.assign(student, { className, birthDate, gender, phone });
  } else {
    student = { studentId, fullName, className, birthDate, gender, phone, kind: 'guest', verified: false, createdAt: new Date().toISOString() };
    data.students.push(student);
  }
  save();
  res.json({ token: signToken({ role: 'student', sub: studentId }, 6 * 3600), student: publicStudent(student) });
});

export const publicStudent = (s) => ({
  studentId: s.studentId,
  fullName: s.fullName,
  className: s.className,
  trainingSystem: s.trainingSystem,
  hasPassword: !!s.passwordHash,
});

/** Bảng xếp hạng học viên của một vòng thi. */
router.get('/leaderboard', (req, res) => {
  const data = db();
  const round = data.rounds.find((r) => r.id === req.query.roundId) || defaultBoardRound(data);
  const className = req.query.className && req.query.className !== 'all' ? String(req.query.className) : null;

  const rounds = data.rounds
    .map((r) => ({ id: r.id, label: r.name, at: r.startAt ? Date.parse(r.startAt) : 0 }))
    .sort((a, b) => b.at - a.at)
    .map(({ id, label }) => ({ id, label }));
  const inScope = round ? rankedSubmissions(data, round.id) : [];
  const classes = [...new Set(inScope.map((s) => s.className).filter(Boolean))].sort();
  const updatedAt = inScope.map((s) => s.submittedAt).sort().at(-1) || null;

  const rows = inScope
    .map((s, i) => ({ s, rank: i + 1 }))
    .filter(({ s }) => !className || s.className === className)
    .slice(0, 50)
    .map(({ s, rank }) => ({
      rank,
      studentId: maskId(s.studentId),
      className: s.className || '',
      score: s.score10,
      time: fmtDuration(s.durationSec),
    }));
  res.json({ rows, total: className ? rows.length : inScope.length, rounds, classes, roundId: round?.id || '', updatedAt });
});

/** Tra cứu kết quả không cần đăng nhập: nhập mã học viên, trả về kết quả của mọi vòng đã thi (mới nhất trước). */
router.get('/results/lookup', rateLimit({ windowMs: 10 * 60_000, max: 30, message: 'Bạn tra cứu quá nhiều lần, vui lòng thử lại sau.' }), (req, res) => {
  const studentId = str(req.query.studentId, 20).toUpperCase();
  if (!STUDENT_ID.test(studentId)) return res.status(400).json({ error: 'Mã học viên không hợp lệ (VD: 21DH57C001).' });
  const data = db();
  const mine = data.submissions.filter((s) => s.studentId === studentId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  if (!mine.length) return res.status(404).json({ error: 'Chưa có kết quả nào cho mã học viên này. Hãy kiểm tra lại mã hoặc hoàn thành bài thi trước.' });

  const student = data.students.find((s) => s.studentId === studentId);
  const results = mine.map((sub) => {
    const round = data.rounds.find((r) => r.id === sub.roundId);
    const scope = rankedSubmissions(data, sub.roundId);
    return {
      roundId: sub.roundId,
      round: sub.roundName,
      submittedAt: sub.submittedAt,
      score10: sub.score10,
      correct: sub.correct,
      wrong: sub.total - sub.correct,
      total: sub.total,
      percent: sub.total ? +((sub.correct / sub.total) * 100).toFixed(1) : 0,
      time: fmtDuration(sub.durationSec),
      rank: scope.findIndex((x) => x.id === sub.id) + 1,
      rankTotal: scope.length,
      answersPublished: !!round?.answersPublished,
      review: round?.answersPublished ? sub.review : [],
    };
  });
  res.json({
    studentId,
    fullName: student?.fullName || mine[0].fullName,
    className: student?.className || mine[0].className || '',
    results,
  });
});

export default router;
