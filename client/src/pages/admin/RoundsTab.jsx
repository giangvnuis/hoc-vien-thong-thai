import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import IconButton from '../../components/IconButton';
import { STATUS_LABEL, fmtDateTime, toLocalInput } from '../../format';

// Giá trị số trong form có thể để trống (chuỗi rỗng) để người dùng xóa và gõ lại; chuyển về số khi kiểm tra / lưu.
const num = (v) => (v === '' || v == null ? 0 : Number(v));
const blank = () => ({
  id: null, name: '', description: '', topics: [], questionCount: '', durationMinutes: '',
  easy: '', medium: '', hard: '', startAt: '', endAt: '', locked: false,
});
const LEVELS = [
  ['easy', 'Dễ', 'bg-emerald-50 text-emerald-700'],
  ['medium', 'Trung bình', 'bg-amber-50 text-amber-700'],
  ['hard', 'Khó', 'bg-red-50 text-red-700'],
];
const LEVEL_STYLE = { 'Dễ': 'bg-emerald-50 text-emerald-700', 'Khó': 'bg-red-50 text-red-700' };
const STATUS_STYLE = {
  open: 'bg-emerald-50 text-emerald-700',
  upcoming: 'bg-amber-50 text-amber-700',
  closed: 'bg-slate-100 text-slate-500',
  unscheduled: 'bg-red-50 text-red-600',
};
const field = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b32] disabled:bg-slate-50 disabled:text-slate-400';
const nf = (v, d = 1) => (v === null || v === undefined ? '—' : Number(v).toFixed(d));

// Dữ liệu từ máy chủ có thời gian dạng ISO; trong form dùng giờ địa phương dạng YYYY-MM-DDTHH:mm.
const toForm = (r) => ({ ...r, startAt: toLocalInput(r.startAt), endAt: toLocalInput(r.endAt) });
const toBody = (r) => ({
  name: r.name,
  description: r.description,
  topics: r.topics,
  questionCount: num(r.questionCount),
  durationMinutes: num(r.durationMinutes),
  easy: num(r.easy),
  medium: num(r.medium),
  hard: num(r.hard),
  startAt: r.startAt ? new Date(r.startAt).toISOString() : '',
  endAt: r.endAt ? new Date(r.endAt).toISOString() : '',
});

/** Danh sách vòng thi dạng bảng; tạo mới / chỉnh sửa mở trong popup. */
export default function RoundsTab({ request, notify, questions }) {
  const [rounds, setRounds] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined: đóng · null: thêm mới · object: sửa
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    request('/admin/rounds')
      .then((d) => setRounds(d.rounds))
      .catch((e) => notify(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!rounds) return <p className="text-sm text-slate-400">Đang tải...</p>;

  const showPreview = async (round) => {
    try {
      const data = await request(`/admin/rounds/${round.id}/preview`, { method: 'POST' });
      setPreview({ round, questions: data.questions });
    } catch (e) {
      notify(e.message);
    }
  };

  const remove = async (round) => {
    if (!window.confirm(`Xóa vòng thi “${round.name}”?`)) return;
    try {
      await request(`/admin/rounds/${round.id}`, { method: 'DELETE' });
      setRounds((l) => l.filter((r) => r.id !== round.id));
      notify('Đã xóa vòng thi');
    } catch (e) {
      notify(e.message);
    }
  };

  const onSaved = (saved, isNew) => {
    setRounds((l) => (isNew ? [...l, saved] : l.map((r) => (r.id === saved.id ? saved : r))));
    setEditing(undefined);
    notify(isNew ? `Đã thêm ${saved.name}` : `Đã lưu ${saved.name}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Danh sách vòng thi</h2>
        <button onClick={() => setEditing(null)} className="flex items-center gap-2 rounded-md bg-[#173b32] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1f4d41]">
          <span className="text-lg leading-none">+</span>
          Thêm vòng thi
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Vòng thi</th>
              <th className="px-4 py-3">Cấu hình đề</th>
              <th className="whitespace-nowrap px-3 py-3 text-center">Đã nộp</th>
              <th className="whitespace-nowrap px-3 py-3 text-center">Điểm TB</th>
              <th className="whitespace-nowrap px-3 py-3 text-center">Cao nhất</th>
              <th className="whitespace-nowrap px-3 py-3 text-center">Tỷ lệ đạt</th>
              <th className="px-4 py-3 text-right max-md:sticky max-md:right-0 max-md:bg-slate-50">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rounds.map((r) => (
              <tr key={r.id} className="align-top hover:bg-slate-50">
                <td className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{r.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  </div>
                  <p className="mt-1 text-slate-500">
                    {r.startAt ? (
                      <>
                        {fmtDateTime(r.startAt)}
                        <br />→ {fmtDateTime(r.endAt)}
                      </>
                    ) : (
                      <span className="text-red-600">Chưa đặt lịch</span>
                    )}
                  </p>
                </td>
                <td className="px-4 py-4">
                  <p>
                    {r.questionCount} câu · {r.durationMinutes} phút
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {LEVELS.map(([key, label, style]) => (
                      <span key={key} title={label} className={`rounded px-1.5 py-0.5 text-xs font-medium ${style}`}>
                        {label} {r[key]}
                      </span>
                    ))}
                    {r.shortages.length > 0 && (
                      <span title={`Kho chưa đủ câu — ${r.shortages.join(' · ')}`} className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-medium text-white">
                        Thiếu câu
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 max-w-[260px] truncate text-slate-500" title={r.topics.join(' · ')}>
                    {r.topics.length ? r.topics.join(' · ') : 'Tất cả chủ đề'}
                  </p>
                </td>
                <td className="px-3 py-4 text-center font-semibold">{r.stats.submitted}</td>
                <td className="px-3 py-4 text-center font-semibold">{nf(r.stats.average, 2)}</td>
                <td className="px-3 py-4 text-center font-semibold">{nf(r.stats.highest)}</td>
                <td className="px-3 py-4 text-center font-semibold">{r.stats.passRate === null ? '—' : `${r.stats.passRate}%`}</td>
                <td className="bg-white px-4 py-3 max-md:sticky max-md:right-0 max-md:shadow-[-8px_0_8px_-8px_rgba(0,0,0,.12)]">
                  <div className="flex justify-end gap-1">
                    <IconButton icon="edit" label="Chỉnh sửa" onClick={() => setEditing(r)} />
                    <IconButton icon="eye" label="Xem thử đề" onClick={() => showPreview(r)} />
                    <IconButton icon="trash" label="Xóa" danger onClick={() => remove(r)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rounds.length === 0 && <p className="border-t border-slate-100 p-10 text-center text-sm text-slate-500">Chưa có vòng thi nào.</p>}
      </div>

      {editing !== undefined && (
        <RoundModal round={editing} questions={questions} request={request} onClose={() => setEditing(undefined)} onSaved={onSaved} onPreview={showPreview} />
      )}
      {preview && <PreviewModal preview={preview} onClose={() => setPreview(null)} onAgain={() => showPreview(preview.round)} />}
    </div>
  );
}

/** Chủ đề lấy câu hỏi: chọn từ danh sách thả xuống, mỗi chủ đề đã chọn hiện thành thẻ có nút bỏ; không chọn gì = lấy từ tất cả chủ đề. */
function TopicSelect({ value, options, counts, disabled, onChange }) {
  const remaining = options.filter((t) => !value.includes(t));
  return (
    <div>
      <select
        disabled={disabled || remaining.length === 0}
        value=""
        onChange={(e) => e.target.value && onChange([...value, e.target.value])}
        className={field}
      >
        <option value="">
          {options.length === 0 ? 'Ngân hàng câu hỏi đang trống' : remaining.length === 0 ? 'Đã chọn hết các chủ đề' : '+ Thêm chủ đề...'}
        </option>
        {remaining.map((t) => (
          <option key={t} value={t}>
            {t} ({counts[t]})
          </option>
        ))}
      </select>
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {value.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-[#e9eee9] py-1 pl-3 pr-1.5 text-xs font-medium text-[#173b32]">
              {t} · {counts[t] ?? 0}
              <button
                type="button"
                disabled={disabled}
                aria-label={`Bỏ chủ đề ${t}`}
                onClick={() => onChange(value.filter((x) => x !== t))}
                className="grid h-4 w-4 place-items-center rounded-full hover:bg-[#173b32]/15 disabled:opacity-40"
              >
                <Icon name="close" size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/**
 * Chọn ngày giờ dễ hơn ô datetime-local: ngày chọn bằng lịch, giờ và phút chọn từ danh sách thả xuống.
 * value / onChange dùng chuỗi 'YYYY-MM-DDTHH:mm' (rỗng = chưa chọn).
 */
function DateTimePick({ value, onChange, disabled }) {
  const [date = '', time = ''] = (value || '').split('T');
  const [h = '', m = ''] = time.split(':');
  const emit = (d, hh, mm) => onChange(d ? `${d}T${hh || '08'}:${mm || '00'}` : '');
  // Phút lệch bội số của 5 (dữ liệu cũ) vẫn hiển thị đúng
  const minuteOptions = m && !MINUTES.includes(m) ? [...MINUTES, m].sort() : MINUTES;
  const box = field.replace('w-full ', '');
  return (
    <div className="flex items-center gap-1.5">
      <input type="date" disabled={disabled} value={date} onChange={(e) => emit(e.target.value, h, m)} className={`${box} min-w-0 flex-1`} />
      <select disabled={disabled || !date} value={h || '08'} onChange={(e) => emit(date, e.target.value, m)} aria-label="Giờ" className={`${box} w-16 shrink-0 px-2`}>
        {HOURS.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <span className="text-slate-400">:</span>
      <select disabled={disabled || !date} value={m || '00'} onChange={(e) => emit(date, h, e.target.value)} aria-label="Phút" className={`${box} w-16 shrink-0 px-2`}>
        {minuteOptions.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  );
}

/** Popup thêm mới (round = null) hoặc chỉnh sửa một vòng thi. */
function RoundModal({ round: initial, questions, request, onClose, onSaved, onPreview }) {
  const isNew = !initial;
  const [round, setRound] = useState(initial ? toForm(initial) : blank());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tried, setTried] = useState(false); // đã bấm lưu ít nhất một lần
  const set = (key, value) => setRound((r) => ({ ...r, [key]: value }));
  const lock = round.locked;

  const topicCounts = {};
  for (const q of questions) topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
  const topics = Object.keys(topicCounts).sort();

  // Kho câu hỏi theo từng mức, trong phạm vi chủ đề đã chọn (không chọn = tất cả).
  const pool = round.topics.length ? questions.filter((q) => round.topics.includes(q.topic)) : questions;
  const stock = Object.fromEntries(LEVELS.map(([key, label]) => [key, pool.filter((q) => q.level === label).length]));
  const count = num(round.questionCount);
  const sum = num(round.easy) + num(round.medium) + num(round.hard);
  const matrixBad = count > 0 && sum !== count && (sum > count || tried);

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    setError('');
    if (!round.name.trim()) return setError('Vui lòng nhập tên vòng thi.');
    if (!(count > 0)) return setError('Vui lòng nhập số câu hỏi.');
    if (!(num(round.durationMinutes) > 0)) return setError('Vui lòng nhập thời gian làm bài.');
    if (sum > count) return setError(`Tổng số câu theo độ khó (${sum}) vượt quá số câu hỏi (${count}).`);
    if (sum < count) return setError(`Tổng số câu theo độ khó (${sum}) chưa đủ số câu hỏi (${count}).`);
    setBusy(true);
    try {
      const { round: saved } = isNew
        ? await request('/admin/rounds', { method: 'POST', body: toBody(round) })
        : await request(`/admin/rounds/${round.id}`, { method: 'PUT', body: toBody(round) });
      onSaved(saved, isNew);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const label = 'mb-1.5 block text-sm font-medium text-slate-700';
  const numberInput = (key, extra = '') => (
    <input
      type="number"
      min={0}
      disabled={lock}
      value={round[key]}
      placeholder="0"
      onChange={(e) => set(key, e.target.value)}
      className={`${field} ${extra}`}
    />
  );

  return (
    <div onMouseDown={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <form onSubmit={submit} onMouseDown={(e) => e.stopPropagation()} className="flex max-h-[94vh] w-full max-w-2xl flex-col rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold">{isNew ? 'Thêm vòng thi' : 'Chỉnh sửa vòng thi'}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="text-slate-400 hover:text-slate-700">
            <Icon name="close" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {lock && <p className="rounded-md bg-amber-50 px-3 py-2.5 text-sm text-amber-800">Đã có thí sinh vào thi: chỉ đổi được tên, mô tả và thời gian mở/đóng.</p>}
          <div>
            <label className={label}>Tên vòng</label>
            <input value={round.name} onChange={(e) => set('name', e.target.value)} className={field} placeholder="VD: Vòng loại – Tuần 1" />
          </div>
          <div>
            <label className={label}>Mô tả</label>
            <input value={round.description} onChange={(e) => set('description', e.target.value)} className={field} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Mở lúc</label>
              <DateTimePick value={round.startAt} onChange={(v) => set('startAt', v)} />
            </div>
            <div>
              <label className={label}>Đóng lúc</label>
              <DateTimePick value={round.endAt} onChange={(v) => set('endAt', v)} />
            </div>
            <div>
              <label className={label}>Số câu hỏi</label>
              {numberInput('questionCount')}
            </div>
            <div>
              <label className={label}>Thời gian làm bài (phút)</label>
              {numberInput('durationMinutes')}
            </div>
          </div>
          <div>
            <label className={label}>Chủ đề lấy câu hỏi</label>
            <TopicSelect value={round.topics} options={topics} counts={topicCounts} disabled={lock} onChange={(v) => set('topics', v)} />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Số câu theo độ khó</label>
              <span className={`text-sm ${matrixBad ? 'font-medium text-red-600' : 'text-slate-500'}`}>
                {sum} / {count}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {LEVELS.map(([key, name]) => (
                <div key={key}>
                  <p className="mb-1 text-xs text-slate-500">{name}</p>
                  {numberInput(key, matrixBad ? 'border-red-400 text-red-700' : '')}
                  <p className={`mt-1 text-xs ${num(round[key]) > stock[key] ? 'font-medium text-red-600' : 'text-slate-400'}`}>Kho: {stock[key]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
          {error && <p className="mr-auto text-sm font-medium text-red-600">{error}</p>}
          {!isNew && (
            <button type="button" onClick={() => onPreview(initial)} className="rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
              Xem thử đề
            </button>
          )}
          <button type="button" onClick={onClose} className="rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
            Hủy
          </button>
          <button disabled={busy} className="rounded-md bg-[#173b32] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1f4d41] disabled:opacity-50">
            {busy ? 'Đang lưu...' : isNew ? 'Tạo vòng thi' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </div>
  );
}

function PreviewModal({ preview, onClose, onAgain }) {
  const { round, questions } = preview;
  return (
    <div onMouseDown={onClose} className="fixed inset-0 z-[55] grid place-items-center bg-slate-900/50 p-4">
      <div onMouseDown={(e) => e.stopPropagation()} className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-lg bg-white shadow-2xl">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold">Đề mẫu · {round.name}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{questions.length} câu</p>
        </div>
        <ol className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {questions.map((q, i) => (
            <li key={q.id} className="flex gap-3 px-6 py-3 text-sm">
              <span className="w-6 shrink-0 text-slate-400">{i + 1}</span>
              <span className="flex-1">
                {q.text}
                <span className="mt-0.5 block text-xs text-slate-400">{q.topic}</span>
              </span>
              <span className={`h-fit shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[q.level] || 'bg-amber-50 text-amber-700'}`}>{q.level}</span>
            </li>
          ))}
        </ol>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
          <button onClick={onAgain} className="rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
            Rút đề khác
          </button>
          <button onClick={onClose} className="rounded-md bg-[#173b32] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1f4d41]">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
