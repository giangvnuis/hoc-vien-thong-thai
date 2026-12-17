import { useEffect, useState } from 'react';
import { api } from '../api';
import Popup from '../components/Popup';
import { fmtDateTime, two } from '../format';

const maskId = (id) => `${id.slice(0, 4)}•••${id.slice(-3)}`;
const select =
  'mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-[#17352e] outline-none focus:border-[#173b32] disabled:bg-slate-50';
const medal = (rank) => (rank === 1 ? 'bg-[#c9a86a] text-[#28382f]' : rank === 2 ? 'bg-slate-200' : rank === 3 ? 'bg-[#ead2b4]' : 'text-slate-500');

export default function LeaderboardPage({ go, student }) {
  const [roundId, setRoundId] = useState(''); // '' = máy chủ tự chọn vòng phù hợp
  const [className, setClassName] = useState('all');
  const [board, setBoard] = useState({ rows: [], total: 0, updatedAt: null, rounds: [], classes: [], roundId: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const myMask = student ? maskId(student.info.studentId) : null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api('/leaderboard', { query: { roundId, className } })
      .then((data) => !cancelled && setBoard(data))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [roundId, className]);

  return (
    <Popup title="Bảng xếp hạng" onClose={() => go('home')} width="max-w-4xl">
      <div className="p-5 md:p-6">
        <p className="mb-4 text-sm text-slate-500">
          {board.updatedAt ? `Cập nhật gần nhất lúc ${fmtDateTime(board.updatedAt)}` : 'Chưa có dữ liệu cho lựa chọn này'}
        </p>
        <section className="mb-6 grid gap-4 rounded-lg border border-[#d9d3c4] bg-white p-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-600">
            Vòng thi
            <select
              value={board.roundId}
              disabled={board.rounds.length === 0}
              onChange={(e) => {
                setRoundId(e.target.value);
                setClassName('all');
              }}
              className={select}
            >
              {board.rounds.length === 0 && <option value="">Chưa có vòng thi</option>}
              {board.rounds.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-600">
            Lớp
            <select value={className} onChange={(e) => setClassName(e.target.value)} className={select}>
              <option value="all">Tất cả các lớp</option>
              {board.classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </section>
        <section className="overflow-hidden rounded-lg border border-[#d9d3c4] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Hạng</th>
                  <th className="px-6 py-3.5">Mã học viên</th>
                  <th className="px-6 py-3.5">Lớp</th>
                  <th className="px-6 py-3.5">Điểm</th>
                  <th className="px-6 py-3.5">Thời gian làm bài</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {board.rows.map((x) => (
                  <tr key={x.rank} className={x.studentId === myMask ? 'bg-[#fffaf0]' : 'hover:bg-slate-50'}>
                    <td className="px-6 py-3.5">
                      <span className={`grid h-8 w-8 place-items-center rounded-full font-bold ${medal(x.rank)}`}>{two(x.rank)}</span>
                    </td>
                    <td className="px-6 py-3.5 font-mono font-medium">
                      {x.studentId}
                      {x.studentId === myMask && <span className="ml-2 rounded-full bg-[#173b32] px-2 py-0.5 font-sans text-xs text-white">Bạn</span>}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{x.className || '—'}</td>
                    <td className="px-6 py-3.5 text-lg font-bold text-[#9d3339]">{x.score.toFixed(1)}</td>
                    <td className="px-6 py-3.5 font-mono text-slate-500">{x.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(error || (!loading && board.rows.length === 0)) && (
            <p className="border-t border-slate-100 px-6 py-6 text-center text-sm text-slate-500">{error || 'Chưa có kết quả nào.'}</p>
          )}
          <div className="border-t border-slate-100 px-6 py-3.5 text-sm text-slate-500">
            {loading ? 'Đang tải...' : `Hiển thị ${board.rows.length} / ${board.total.toLocaleString('vi-VN')} học viên`}
          </div>
        </section>
        <p className="mt-4 text-center text-xs leading-5 text-slate-500">
          Mã học viên được ẩn một phần để bảo vệ thông tin cá nhân. Khi đồng điểm, thí sinh có thời gian làm bài ngắn hơn được xếp trên.
        </p>
      </div>
    </Popup>
  );
}
