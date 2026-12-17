import { useEffect, useState } from 'react';
import { api } from '../api';
import Field from '../components/Field';
import Icon from '../components/Icon';
import Popup from '../components/Popup';
import { primaryButton } from '../components/QuickEntry';

const two = (n) => String(n).padStart(2, '0');
const fmtSubmitted = (iso) => {
  const d = new Date(iso);
  return `${two(d.getHours())}:${two(d.getMinutes())} · ${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
};

/** Một vòng thi đã làm: điểm, số câu đúng/sai, thứ hạng và (nếu Ban tổ chức đã công bố) đáp án chi tiết. */
function RoundResult({ r }) {
  const [showReview, setShowReview] = useState(false);
  const stats = [
    [r.score10.toFixed(1), 'Điểm', 'text-[#9d3339]'],
    [`${r.correct}/${r.total}`, 'Câu đúng', ''],
    [`${r.percent}%`, 'Chính xác', ''],
    [r.time, 'Thời gian', ''],
  ];
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1e2b22] px-5 py-4 text-white">
        <div>
          <h3 className="font-semibold">{r.round}</h3>
          <p className="mt-0.5 text-xs text-white/50">Nộp lúc {fmtSubmitted(r.submittedAt)}</p>
        </div>
        <span className="rounded-full bg-[#d8c187]/15 px-3 py-1 text-xs font-semibold text-[#e4ce95]">
          Hạng {r.rank} / {r.rankTotal}
        </span>
      </div>
      <div className="grid grid-cols-2 divide-x divide-slate-100 sm:grid-cols-4">
        {stats.map(([value, label, color], i) => (
          <div key={label} className={`px-3 py-4 text-center ${i > 1 ? 'max-sm:border-t max-sm:border-slate-100' : ''}`}>
            <p className={`text-2xl font-semibold ${color}`}>{value}</p>
            <p className="mt-1 text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100 px-5 py-3">
        {r.answersPublished ? (
          <button onClick={() => setShowReview((v) => !v)} className="flex items-center gap-2 text-sm font-semibold text-[#173b32]">
            <Icon name="eye" size={15} />
            {showReview ? 'Ẩn đáp án chi tiết' : 'Xem đáp án chi tiết'}
          </button>
        ) : (
          <p className="text-xs text-slate-400">Ban tổ chức chưa công bố đáp án chi tiết của vòng này.</p>
        )}
      </div>
      {showReview && (
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {r.review.length === 0 && <p className="p-5 text-xs text-slate-400">Chưa có chi tiết bài làm cho lượt thi này.</p>}
          {r.review.map((q) => (
            <div key={q.no} className="flex items-start gap-3 px-5 py-3.5">
              <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${q.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {q.isCorrect ? <Icon name="check" size={13} /> : '×'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  Câu {q.no}: {q.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">Đáp án đã chọn: {q.yourAnswer}</p>
              </div>
              <span className={`shrink-0 text-xs font-semibold ${q.isCorrect ? 'text-emerald-700' : 'text-red-700'}`}>{q.isCorrect ? 'Đúng' : 'Sai'}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Tra cứu kết quả: nhập mã học viên là xem được kết quả của tất cả các vòng đã thi. Thí sinh đã đăng nhập được điền sẵn mã. */
export default function LookupPage({ go, student }) {
  const [studentId, setStudentId] = useState(student?.info?.studentId || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const lookup = async (id = studentId) => {
    setBusy(true);
    setError('');
    try {
      setData(await api('/results/lookup', { query: { studentId: id.trim() } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // Đã đăng nhập: xem luôn kết quả của chính mình, không bắt nhập lại.
  useEffect(() => {
    if (student?.info?.studentId) lookup(student.info.studentId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Popup title="Tra cứu kết quả" onClose={() => go('home')} width="max-w-2xl">
      {data ? (
        <div className="space-y-4 p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h2 className="text-lg font-semibold">{data.fullName}</h2>
              <p className="font-mono text-xs text-slate-500">
                {data.studentId}
                {data.className ? ` · Lớp ${data.className}` : ''}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Đã thi {data.results.length} vòng</span>
          </div>
          {data.results.map((r) => (
            <RoundResult key={r.roundId} r={r} />
          ))}
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button
              onClick={() => {
                setData(null);
                setStudentId('');
              }}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-50"
            >
              Tra cứu mã khác
            </button>
            <button onClick={() => go('home')} className="rounded-lg bg-[#173b32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1f4d41]">
              Đóng
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup();
          }}
          className="space-y-4 px-6 pb-6 pt-5"
        >
          <Field label="Mã học viên" placeholder="VD: 21DH57C001" value={studentId} onChange={(v) => setStudentId(v.toUpperCase())} />
          {error && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}
          <button disabled={busy} className={primaryButton}>
            {busy ? 'Đang tra cứu...' : 'Tra cứu kết quả'}
          </button>
        </form>
      )}
    </Popup>
  );
}
