import crypto from 'node:crypto';
import { Router } from 'express';
import { db, save } from '../db.js';
import { requireRole } from '../auth.js';
import { currentRound, drawPaper, publicRound, roundStatus, stockShortages } from '../domain.js';

const router = Router();
router.use(requireRole('student'));

const toPublic = (q) => ({ id: q.id, type: q.type, text: q.text, answers: q.answers });

const findSubmission = (data, studentId, roundId) =>
  data.submissions.find((s) => s.studentId === studentId && s.roundId === roundId);
const findAttempt = (data, studentId, roundId) =>
  data.attempts.find((a) => a.studentId === studentId && a.roundId === roundId);

/** Chấm một câu. Đáp án là chỉ số (single/trueFalse) hoặc mảng chỉ số (multiple). */
export function isCorrect(q, given) {
  if (q.type === 'multiple') {
    if (!Array.isArray(given) || !Array.isArray(q.correct)) return false;
    const a = [...new Set(given)].sort((x, y) => x - y).join(',');
    const b = [...q.correct].sort((x, y) => x - y).join(',');
    return a === b;
  }
  return Number.isInteger(given) && given === q.correct;
}

const describe = (q, given) => {
  const list = Array.isArray(given) ? given : given === undefined ? [] : [given];
  const text = list.map((i) => q.answers[i]).filter(Boolean).join('; ');
  return text || 'Không trả lời';
};

/** Trạng thái vòng hiện hành đối với thí sinh này (dùng cho phòng chờ). */
router.get('/status', (req, res) => {
  const data = db();
  const now = Date.now();
  const round = currentRound(data, now, req.user.sub);
  if (!round) return res.json({ state: 'none', serverNow: now });
  const sub = findSubmission(data, req.user.sub, round.id);
  const status = roundStatus(round, now);
  let state = status; // upcoming | open | closed
  if (sub) state = 'done';
  else if (status === 'open' && stockShortages(data, round).length) state = 'preparing';
  res.json({ state, serverNow: now, round: publicRound(data, round, now) });
});

/** Vào thi: rút đề riêng cho thí sinh (lần đầu) hoặc trả lại đúng đề đã rút (khi tải lại trang). */
router.get('/', (req, res) => {
  const data = db();
  const now = Date.now();
  const round = currentRound(data, now, req.user.sub);
  if (!round || roundStatus(round, now) !== 'open') return res.status(409).json({ error: 'Hiện chưa có vòng thi nào đang mở.' });
  const prev = findSubmission(data, req.user.sub, round.id);
  if (prev) return res.status(409).json({ error: 'Bạn đã hoàn thành bài thi của vòng này.' });

  let attempt = findAttempt(data, req.user.sub, round.id);
  if (!attempt?.paper) {
    const missing = stockShortages(data, round);
    if (missing.length) {
      return res.status(409).json({ error: 'Đề thi chưa sẵn sàng: ngân hàng câu hỏi chưa đủ theo cấu hình vòng thi. Vui lòng báo Ban tổ chức.' });
    }
    attempt = { studentId: req.user.sub, roundId: round.id, startedAt: now, paper: drawPaper(data, round) };
    data.attempts.push(attempt);
    save();
  }
  const durationSeconds = round.durationMinutes * 60;
  const elapsed = Math.floor((now - attempt.startedAt) / 1000);
  res.json({
    round: round.name,
    roundId: round.id,
    durationSeconds,
    remainingSeconds: Math.max(0, durationSeconds - elapsed),
    questions: attempt.paper.map(toPublic),
  });
});

/** Nộp bài: máy chủ tự chấm theo đề riêng đã rút, client không bao giờ nhận đáp án đúng trước khi nộp. */
router.post('/submit', (req, res) => {
  const data = db();
  const studentId = req.user.sub;
  const round = currentRound(data, Date.now(), studentId);
  if (!round) return res.status(409).json({ error: 'Không có vòng thi nào để nộp bài.' });
  if (findSubmission(data, studentId, round.id)) return res.status(409).json({ error: 'Bạn đã nộp bài rồi.' });
  const attempt = findAttempt(data, studentId, round.id);
  if (!attempt?.paper) return res.status(409).json({ error: 'Bạn chưa bắt đầu làm bài.' });

  const student = data.students.find((s) => s.studentId === studentId);
  if (!student) return res.status(400).json({ error: 'Không tìm thấy học viên.' });

  const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const limit = round.durationMinutes * 60;
  const durationSec = Math.min(limit, Math.max(1, Math.round((Date.now() - attempt.startedAt) / 1000)));

  const questions = attempt.paper;
  let correct = 0;
  const review = questions.map((q, i) => {
    const ok = isCorrect(q, answers[q.id]);
    if (ok) correct += 1;
    return { no: String(i + 1).padStart(2, '0'), title: q.text, yourAnswer: describe(q, answers[q.id]), isCorrect: ok };
  });
  const total = questions.length;
  const score10 = total ? Math.round((correct / total) * 100) / 10 : 0;

  const submission = {
    id: `S${crypto.randomUUID().slice(0, 8)}`,
    studentId,
    fullName: student.fullName,
    className: student.className || '',
    roundId: round.id,
    roundName: round.name,
    score10, correct, total, durationSec,
    submittedAt: new Date().toISOString(),
    review,
  };
  data.submissions.push(submission);
  attempt.paper = null; // đề đã chấm xong, giữ lại bản ghi lượt thi nhưng bỏ nội dung đề cho nhẹ file
  save();

  res.json({
    score10,
    correct,
    total,
    percent: total ? Math.round((correct / total) * 100) : 0,
    round: submission.roundName,
  });
});

export default router;
