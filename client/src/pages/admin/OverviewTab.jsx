import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { two } from '../../format';

const nf = (n) => Number(n).toLocaleString('vi-VN');

export default function OverviewTab({ request, notify }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    request('/admin/overview')
      .then(setData)
      .catch((e) => notify(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <p className="text-xs text-slate-400">Đang tải số liệu...</p>;

  const { registered, completed, inProgress, notStarted, daily, current } = data;
  const completionRate = registered ? Math.round((completed / registered) * 100) : 0;
  const maxDaily = Math.max(1, ...daily.map((d) => d.count));
  const donePct = registered ? (completed / registered) * 100 : 0;
  const progressPct = registered ? (inProgress / registered) * 100 : 0;
  const donut = registered
    ? `conic-gradient(#315f52 0 ${donePct}%, #c5aa66 ${donePct}% ${donePct + progressPct}%, #e9e9e5 ${donePct + progressPct}% 100%)`
    : '#e9e9e5';

  const cards = [
    [nf(registered), 'Thí sinh', `${data.accounts} tài khoản · ${data.guests} vào thi nhanh`, 'users', '#e8f2ec', '#296c52'],
    [nf(completed), 'Đã hoàn thành', current ? `${completionRate}% · ${current.name}` : 'Chưa có vòng thi', 'check', '#f1ebdc', '#8b6d2f'],
    [nf(data.questionCount), 'Câu hỏi trong ngân hàng', '', 'book', '#f7e7e6', '#9d3339'],
    [data.average === null ? '—' : data.average.toFixed(2), 'Điểm trung bình', current ? current.name : '', 'award', '#e7edf5', '#365c8a'],
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([value, label, note, icon, bg, fg]) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-lg" style={{ background: bg, color: fg }}>
                <Icon name={icon} size={19} />
              </div>
            </div>
            <p className="mt-5 font-serif text-3xl font-bold">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{label}</p>
            {note && <p className="mt-0.5 truncate text-xs text-slate-400" title={note}>{note}</p>}
          </article>
        ))}
      </section>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_.8fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="font-serif text-lg font-bold">Lượt nộp bài theo ngày</h2>
          <p className="mt-1 text-xs text-slate-400">12 ngày gần nhất</p>
          <div className="mt-8 flex h-52 items-end gap-2 border-b border-l border-slate-200 px-3">
            {daily.map((d, i) => (
              <div key={d.date} className="group relative flex h-full flex-1 items-end" title={`${d.count} lượt`}>
                <div
                  className={`w-full rounded-t transition hover:opacity-80 ${i === daily.length - 1 ? 'bg-[#9d3339]' : 'bg-[#315f52]'}`}
                  style={{ height: `${(d.count / maxDaily) * 100}%`, minHeight: d.count ? 4 : 0 }}
                />
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs text-slate-400">
                  {two(new Date(d.date).getDate())}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-8 text-xs text-slate-400">
            Tổng {nf(daily.reduce((n, d) => n + d.count, 0))} lượt trong 12 ngày
            {daily.every((d) => d.count === 0) ? ' · chưa có bài nộp nào' : ''}
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="font-serif text-lg font-bold">Trạng thái thí sinh</h2>
          <p className="mt-1 text-xs text-slate-400">{current ? current.name : 'Chưa có vòng thi'}</p>
          <div className="mx-auto my-7 grid h-36 w-36 place-items-center rounded-full" style={{ background: donut }}>
            <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-center">
              <div>
                <p className="font-serif text-2xl font-bold">{nf(registered)}</p>
                <p className="text-xs text-slate-400">Thí sinh</p>
              </div>
            </div>
          </div>
          <div className="space-y-3 text-xs">
            {[
              ['Đã hoàn thành', completed, '#315f52'],
              ['Đang thi', inProgress, '#c5aa66'],
              ['Chưa thi', notStarted, '#e9e9e5'],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center">
                <i className="mr-2 h-2 w-2 rounded-full" style={{ background: color }} />
                <span className="text-slate-500">{label}</span>
                <b className="ml-auto">{nf(value)}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
