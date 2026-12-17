import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import Icon from '../components/Icon';
import Popup from '../components/Popup';
import { fmtDateTime, two } from '../format';

const MESSAGES = {
  none: ['Chưa có vòng thi', 'Ban tổ chức chưa công bố lịch thi. Vui lòng quay lại sau.'],
  upcoming: ['Đang chờ mở vòng thi', 'Bài thi sẽ mở khi đồng hồ đếm ngược kết thúc.'],
  preparing: ['Đề thi chưa sẵn sàng', 'Ngân hàng câu hỏi chưa đủ theo cấu hình vòng thi. Vui lòng báo Ban tổ chức; màn hình sẽ tự cập nhật.'],
  open: ['Vòng thi đã mở', 'Đề được rút riêng cho bạn và thời gian tính từ lúc bạn bấm bắt đầu.'],
  closed: ['Vòng thi đã kết thúc', 'Vòng thi này đã đóng. Hãy theo dõi lịch thi của các vòng tiếp theo.'],
  done: ['Bạn đã hoàn thành vòng thi này', 'Mỗi học viên chỉ có một lượt thi trong mỗi vòng.'],
};

/** Phòng chờ: hiện vòng thi hiện tại, đếm ngược đến giờ mở và nút bắt đầu làm bài. */
export default function WaitingPage({ go, student, onExpired }) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0); // chênh lệch giờ máy chủ - giờ máy khách
  const [now, setNow] = useState(Date.now());

  const load = useCallback(
    () =>
      api('/exam/status', { token: student.token })
        .then((d) => {
          setStatus(d);
          setOffset(d.serverNow - Date.now());
          setError('');
        })
        .catch((e) => (e.status === 401 ? onExpired() : setError(e.message))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [student.token],
  );

  useEffect(() => {
    load();
    const poll = window.setInterval(load, 15000);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [load]);

  const round = status?.round;
  const state = status?.state;
  const remaining = Math.max(0, Math.ceil(((round && state === 'upcoming' ? Date.parse(round.startAt) : 0) - (now + offset)) / 1000));

  // Đến giờ mở: hỏi lại máy chủ ngay để chuyển trạng thái.
  useEffect(() => {
    if (state === 'upcoming' && remaining === 0) load();
  }, [state, remaining, load]);

  const [title, hint] = MESSAGES[state] || ['Đang kiểm tra…', ''];
  const ready = state === 'open';
  const counter = [
    [two(Math.floor(remaining / 3600)), 'Giờ'],
    [two(Math.floor((remaining % 3600) / 60)), 'Phút'],
    [two(remaining % 60), 'Giây'],
  ];

  return (
    <Popup title="Phòng chờ thi" onClose={() => go('home')} width="max-w-xl">
      <div className="bg-[#1e2b22] px-6 py-7 text-white">
        <p className="flex items-center gap-2 text-xs text-white/60">
          <i className={`h-2 w-2 rounded-full ${ready ? 'bg-emerald-400' : 'animate-pulse bg-amber-400'}`} />
          {title}
        </p>
        <h3 className="mt-3 text-2xl font-bold">{round ? round.name : title}</h3>
        {round && (
          <p className="mt-2 text-sm text-[#d7bd7a]">{round.topics.length ? round.topics.join(' · ') : 'Tất cả chủ đề'}</p>
        )}
        <p className="mt-3 text-sm leading-6 text-white/60">{error || hint}</p>
      </div>
      {round && (
        <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
          {[
            [round.questionCount, 'Câu hỏi'],
            [round.durationMinutes, 'Phút'],
            ['01', 'Lượt thi'],
          ].map(([v, label]) => (
            <div key={label} className="p-4 text-center">
              <p className="text-2xl font-bold">{v}</p>
              <p className="mt-1 text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      )}
      <div className="p-6 text-center">
        {state === 'upcoming' && (
          <>
            <p className="text-sm text-slate-500">{`Còn lại đến ${fmtDateTime(round.startAt)}`}</p>
            <div className="my-5 flex items-center justify-center gap-3">
              {counter.map(([v, label], i) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="min-w-[78px] rounded-lg border border-[#d9d3c4] bg-[#f7f5ef] px-3 py-3">
                    <p className="font-mono text-3xl font-bold">{v}</p>
                    <p className="mt-1 text-xs text-slate-500">{label}</p>
                  </div>
                  {i < 2 && <span className="text-2xl font-bold text-[#a68a4b]">:</span>}
                </div>
              ))}
            </div>
          </>
        )}
        {state === 'done' || state === 'closed' ? (
          <button
            onClick={() => go(state === 'done' ? 'lookup' : 'leaderboard')}
            className="rounded-lg mx-auto flex min-w-[240px] items-center justify-center gap-2 bg-[#173b32] px-8 py-3.5 text-sm font-bold text-white"
          >
            {state === 'done' ? 'Tra cứu kết quả' : 'Xem bảng xếp hạng'}
            <Icon name="arrow" size={17} />
          </button>
        ) : (
          <button
            disabled={!ready}
            onClick={() => go('exam')}
            className={`mx-auto flex min-w-[240px] items-center justify-center gap-2 rounded-lg px-8 py-3.5 text-sm font-bold transition ${ready ? 'bg-[#c9a86a] text-[#24342c] hover:bg-[#d7bd7e]' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`}
          >
            {ready ? 'Bắt đầu làm bài' : 'Chưa đến giờ làm bài'}
            <Icon name={ready ? 'arrow' : 'clock'} size={17} />
          </button>
        )}
      </div>
    </Popup>
  );
}
