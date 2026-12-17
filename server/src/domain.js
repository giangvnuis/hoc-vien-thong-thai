// Logic nghiệp vụ dùng chung: trạng thái vòng thi, vòng hiện hành, rút đề ngẫu nhiên, xếp hạng.
import crypto from 'node:crypto';
import { byRank } from './util.js';

/** Hình thức tham gia. Bản ghi cũ không có `kind` được coi là tài khoản. */
export const kindOf = (s) => s.kind || 'account';
export const KIND_LABEL = { account: 'Tài khoản', guest: 'Vào thi nhanh' };
/** Thí sinh thực sự tham gia: vào thi nhanh, hoặc tài khoản đã đăng ký xong (verified; bản ghi đăng ký dở từ thời có OTP thì bị loại). */
export const isParticipant = (s) => kindOf(s) === 'guest' || !!s.verified;

export const LEVELS = ['Dễ', 'Trung bình', 'Khó'];
export const MATRIX = [
  ['easy', 'Dễ'],
  ['medium', 'Trung bình'],
  ['hard', 'Khó'],
];

/** unscheduled: chưa đặt lịch · upcoming · open · closed */
export function roundStatus(round, now = Date.now()) {
  if (!round.startAt || !round.endAt) return 'unscheduled';
  if (now < Date.parse(round.startAt)) return 'upcoming';
  if (now > Date.parse(round.endAt)) return 'closed';
  return 'open';
}

const byStart = (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt);

/**
 * Vòng hiện hành: ưu tiên vòng đang mở mà thí sinh chưa nộp bài → vòng đang mở khác →
 * vòng sắp diễn ra gần nhất → vòng đã đóng gần nhất. null nếu chưa vòng nào có lịch.
 */
export function currentRound(data, now = Date.now(), studentId = null) {
  const scheduled = data.rounds.filter((r) => r.startAt && r.endAt);
  const open = scheduled.filter((r) => roundStatus(r, now) === 'open').sort(byStart);
  if (open.length) {
    const todo = studentId ? open.find((r) => !data.submissions.some((s) => s.studentId === studentId && s.roundId === r.id)) : null;
    return todo || open[0];
  }
  const upcoming = scheduled.filter((r) => roundStatus(r, now) === 'upcoming').sort(byStart);
  if (upcoming.length) return upcoming[0];
  return [...scheduled].sort((a, b) => Date.parse(b.endAt) - Date.parse(a.endAt))[0] || null;
}

export const publicRound = (data, r, now = Date.now()) => ({
  id: r.id,
  name: r.name,
  description: r.description,
  topics: r.topics,
  questionCount: r.questionCount,
  durationMinutes: r.durationMinutes,
  easy: r.easy,
  medium: r.medium,
  hard: r.hard,
  startAt: r.startAt,
  endAt: r.endAt,
  status: roundStatus(r, now),
  answersPublished: !!r.answersPublished,
  submissionCount: data.submissions.filter((s) => s.roundId === r.id).length,
});

// ───────────── Rút đề ngẫu nhiên ─────────────

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Câu hỏi thuộc phạm vi chủ đề của vòng (danh sách chủ đề rỗng = tất cả). */
export const poolFor = (data, round) =>
  round.topics?.length ? data.questions.filter((q) => round.topics.includes(q.topic)) : data.questions;

/** Mô tả những mức độ còn thiếu câu so với ma trận của vòng; mảng rỗng nghĩa là rút đề được. */
export function stockShortages(data, round) {
  const pool = poolFor(data, round);
  return MATRIX.flatMap(([key, level]) => {
    const have = pool.filter((q) => q.level === level).length;
    return have < round[key] ? [`${level}: cần ${round[key]}, hiện có ${have}`] : [];
  });
}

// Đáp án dạng "Cả A và B", "Tất cả các ý trên"… phụ thuộc vị trí nên không được xáo thứ tự.
const POSITIONAL = /(tất cả|cả [A-D]\b|đáp án [A-D]\b|các ý trên|không đáp án)/i;

function toPaperQuestion(q) {
  const keepOrder = q.type === 'trueFalse' || q.answers.some((a) => POSITIONAL.test(a));
  const base = { id: q.id, type: q.type, text: q.text, topic: q.topic, level: q.level };
  if (keepOrder) return { ...base, answers: q.answers, correct: q.correct };
  const perm = shuffle(q.answers.map((_, i) => i)); // perm[newIndex] = oldIndex
  const answers = perm.map((old) => q.answers[old]);
  const correct = Array.isArray(q.correct)
    ? q.correct.map((c) => perm.indexOf(c)).sort((a, b) => a - b)
    : perm.indexOf(q.correct);
  return { ...base, answers, correct };
}

/** Đề riêng cho một thí sinh: đúng ma trận, ngẫu nhiên câu, thứ tự câu và thứ tự đáp án. */
export function drawPaper(data, round) {
  const pool = poolFor(data, round);
  const picked = MATRIX.flatMap(([key, level]) => shuffle(pool.filter((q) => q.level === level)).slice(0, round[key]));
  return shuffle(picked).map(toPaperQuestion);
}

// ───────────── Xếp hạng ─────────────

/** Bài nộp của một vòng, đã sắp theo hạng. */
export const rankedSubmissions = (data, roundId) => data.submissions.filter((s) => s.roundId === roundId).sort(byRank);

/** Vòng mặc định cho bảng xếp hạng: vòng hiện hành nếu đã có bài nộp, ngược lại vòng gần nhất có bài nộp. */
export function defaultBoardRound(data) {
  const cur = currentRound(data);
  const has = (id) => data.submissions.some((s) => s.roundId === id);
  if (cur && has(cur.id)) return cur;
  const withSubs = data.rounds.filter((r) => has(r.id)).sort((a, b) => (Date.parse(b.startAt) || 0) - (Date.parse(a.startAt) || 0));
  return withSubs[0] || cur || data.rounds[0] || null;
}
