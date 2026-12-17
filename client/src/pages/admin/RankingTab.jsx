import { useEffect, useMemo, useState } from 'react';
import IconButton from '../../components/IconButton';
import StudentResultModal from './StudentResultModal';

const nf = (v, digits = 1) => (v === null || v === undefined ? '—' : Number(v).toFixed(digits));
const GENDER = { male: 'Nam', female: 'Nữ' };
const dash = (v) => v || '—';
const KIND_STYLE = { 'Tài khoản': 'bg-emerald-50 text-emerald-700', 'Vào thi nhanh': 'bg-sky-50 text-sky-700' };

export default function RankingTab({ request, notify, download, search = '' }) {
  const [roundId, setRoundId] = useState('');
  const [className, setClassName] = useState('');
  const [detail, setDetail] = useState(null); // mã học viên đang xem chi tiết
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = (id) =>
    request(`/admin/ranking${id ? `?roundId=${id}` : ''}`)
      .then((d) => {
        setData(d);
        setRoundId(d.round?.id || '');
      })
      .catch((e) => notify(e.message));

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = search.trim().toLowerCase();
  const shown = useMemo(
    () =>
      (data?.rows || [])
        .filter((r) => !className || r.className === className)
        .filter((r) => !q || [r.studentId, r.name, r.className, r.phone, r.email].join(' ').toLowerCase().includes(q)),
    [data, className, q],
  );
  const classes = useMemo(() => [...new Set((data?.rows || []).map((r) => r.className).filter(Boolean))].sort(), [data]);

  if (!data) return <p className="text-xs text-slate-400">Đang tải...</p>;
  const { summary, rows, round } = data;

  const exportExcel = async () => {
    setExporting(true);
    try {
      await download('/admin/export/results', { roundId });
    } catch (e) {
      notify(e.message);
    } finally {
      setExporting(false);
    }
  };

  const toggleAnswers = async () => {
    setBusy(true);
    try {
      const { round: next } = await request(`/admin/rounds/${round.id}/answers`, {
        method: 'POST',
        body: { published: !round.answersPublished },
      });
      setData({ ...data, round: next });
      notify(next.answersPublished ? 'Đã công bố đáp án cho thí sinh' : 'Đã ẩn đáp án');
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5">
        <label className="min-w-[260px] text-xs font-bold">
          Vòng thi
          <select
            value={roundId}
            onChange={(e) => {
              setClassName('');
              load(e.target.value);
            }}
            disabled={data.rounds.length === 0}
            className="mt-2 w-full rounded-md border border-slate-200 px-3 py-3 text-sm font-normal"
          >
            {data.rounds.length === 0 && <option value="">Chưa có vòng thi</option>}
            {data.rounds.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        {round && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportExcel}
              disabled={exporting || summary.count === 0}
              className="rounded-md bg-[#173b32] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1f4d41] disabled:opacity-40"
            >
              {exporting ? 'Đang xuất...' : 'Xuất Excel'}
            </button>
            <button
              onClick={toggleAnswers}
              disabled={busy}
              className="rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-40"
            >
              {round.answersPublished ? 'Ẩn đáp án chi tiết' : 'Công bố đáp án chi tiết'}
            </button>
          </div>
        )}
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          [nf(summary.average, 2), 'Điểm trung bình'],
          [nf(summary.highest), 'Điểm cao nhất'],
          [summary.passRate === null ? '—' : `${summary.passRate}%`, `Tỷ lệ đạt (≥ ${summary.passScore} điểm)`],
        ].map(([value, label]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5 text-center">
            <p className="font-serif text-3xl font-bold text-[#9d3339]">{value}</p>
            <p className="mt-1 text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </section>
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-serif text-xl font-bold">Bảng xếp hạng</h2>
            <p className="mt-1 text-xs text-slate-400">
              {summary.count} bài nộp
              {shown.length !== rows.length ? ` · đang hiển thị ${shown.length}` : rows.length < summary.count ? ` · hiển thị ${rows.length} đầu` : ''}
            </p>
          </div>
          {classes.length > 1 && (
            <select value={className} onChange={(e) => setClassName(e.target.value)} aria-label="Lớp" className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#173b32]">
              <option value="">Tất cả các lớp</option>
              {classes.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="p-10 text-center text-xs text-slate-400">Chưa có bài nộp nào trong vòng này.</p>
        ) : shown.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">Không có thí sinh phù hợp bộ lọc.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left md:min-w-[1180px]">
              <thead className="bg-[#f6f7f4] text-xs text-slate-400">
                <tr>
                  <th className="px-4 py-4">Hạng</th>
                  <th className="px-4 py-4">Thí sinh</th>
                  <th className="px-4 py-4">Lớp</th>
                  <th className="whitespace-nowrap px-4 py-4 max-md:hidden">Ngày sinh</th>
                  <th className="whitespace-nowrap px-4 py-4 max-md:hidden">Giới tính</th>
                  <th className="whitespace-nowrap px-4 py-4 max-md:hidden">Số điện thoại</th>
                  <th className="px-4 py-4 max-md:hidden">Email</th>
                  <th className="whitespace-nowrap px-4 py-4 max-md:hidden">Hình thức</th>
                  <th className="px-4 py-4">Điểm</th>
                  <th className="px-4 py-4 max-md:hidden">Thời gian</th>
                  <th className="px-4 py-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((r) => (
                  <tr key={r.studentId} className="text-sm hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className={`grid h-8 w-8 place-items-center rounded-full font-serif font-bold ${r.rank === 1 ? 'bg-[#d4bc7d] text-[#3d321b]' : 'bg-slate-100'}`}>
                        {String(r.rank).padStart(2, '0')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <b className="whitespace-nowrap">{r.name}</b>
                      <span className="block font-mono text-xs text-slate-400">{r.studentId}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{dash(r.className)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 max-md:hidden">{dash(r.birthDate.split('-').reverse().join('/'))}</td>
                    <td className="px-4 py-3 text-slate-600 max-md:hidden">{dash(GENDER[r.gender] || r.gender)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600 max-md:hidden">{dash(r.phone)}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-slate-600 max-md:hidden" title={r.email}>{dash(r.email)}</td>
                    <td className="px-4 py-3 max-md:hidden">
                      {r.kindLabel && <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${KIND_STYLE[r.kindLabel]}`}>{r.kindLabel}</span>}
                    </td>
                    <td className="px-4 py-3 font-serif text-lg font-bold text-[#9d3339]">{r.score.toFixed(1)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 max-md:hidden">{r.time}</td>
                    <td className="px-4 py-2 text-right">
                      <IconButton icon="eye" label="Xem thông tin thi và kết quả" onClick={() => setDetail(r.studentId)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {detail && <StudentResultModal code={detail} roundId={roundId} request={request} onClose={() => setDetail(null)} />}
    </div>
  );
}
