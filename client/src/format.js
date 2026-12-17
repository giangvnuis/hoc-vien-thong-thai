export const two = (n) => String(n).padStart(2, '0');

export const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
};

export const fmtDateTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${two(d.getHours())}:${two(d.getMinutes())} · ${fmtDate(iso)}`;
};

/** 22.04 — 28.04.2026 (hoặc một ngày nếu trùng nhau). */
export const fmtRange = (a, b) => {
  if (!a || !b) return 'Chưa có lịch';
  if (fmtDate(a) === fmtDate(b)) return fmtDate(a);
  const da = new Date(a);
  const db = new Date(b);
  const sameYear = da.getFullYear() === db.getFullYear();
  return `${sameYear ? `${two(da.getDate())}.${two(da.getMonth() + 1)}` : fmtDate(a)} — ${fmtDate(b)}`;
};

/** Giá trị cho <input type="datetime-local"> từ chuỗi ISO (giờ địa phương). */
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
};

export const STATUS_LABEL = {
  open: 'Đang diễn ra',
  upcoming: 'Sắp diễn ra',
  closed: 'Đã kết thúc',
  unscheduled: 'Chưa có lịch',
};

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
