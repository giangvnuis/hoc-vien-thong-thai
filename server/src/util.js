/** Giới hạn số lần gọi theo IP trong một khoảng thời gian (bộ nhớ, đủ cho một tiến trình). */
export function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    const entry = hits.get(key);
    const recent = (entry || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      return res.status(429).json({ error: message || 'Thao tác quá nhanh, vui lòng thử lại sau.' });
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
    next();
  };
}

export const maskId = (id) => `${id.slice(0, 4)}•••${id.slice(-3)}`;

export const fmtDuration = (sec) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

/** Điểm cao hơn xếp trên; bằng điểm thì thời gian làm bài ngắn hơn xếp trên. */
export const byRank = (a, b) => b.score10 - a.score10 || a.durationSec - b.durationSec;

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
