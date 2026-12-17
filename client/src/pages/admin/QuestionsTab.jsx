import { useEffect, useRef, useState } from 'react';
import IconButton from '../../components/IconButton';
import ImportModal from './ImportModal';
import TopicsModal from './TopicsModal';

const select = 'rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b32]';
const secondary = 'rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-slate-50';
const LEVEL_STYLE = { Dễ: 'bg-emerald-50 text-emerald-700', 'Trung bình': 'bg-amber-50 text-amber-700', Khó: 'bg-red-50 text-red-700' };

export default function QuestionsTab({ questions, topics, loading, search, request, download, notify, reload, onCreate, onEdit, onDelete }) {
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('');
  const [dialog, setDialog] = useState(null); // 'topics' | 'import'
  const [picked, setPicked] = useState(() => new Set()); // mã các câu đang được tick để xóa
  const [deleting, setDeleting] = useState(false);
  const q = search.trim().toLowerCase();
  const rows = questions
    .filter((x) => (!topic || x.topic === topic) && (!level || x.level === level))
    .filter((x) => !q || [x.id, x.text, x.topic, x.level].join(' ').toLowerCase().includes(q));

  // Đổi bộ lọc / tìm kiếm thì bỏ chọn, để không xóa nhầm câu đang bị ẩn.
  useEffect(() => { setPicked(new Set()); anchor.current = null; }, [topic, level, q]);

  const pickedCount = rows.filter((x) => picked.has(x.id)).length;
  const allPicked = rows.length > 0 && pickedCount === rows.length;
  const headRef = useRef(null);
  useEffect(() => {
    if (headRef.current) headRef.current.indeterminate = pickedCount > 0 && !allPicked;
  }, [pickedCount, allPicked]);

  // Bấm một ô, giữ Shift rồi bấm ô khác: chọn (hoặc bỏ chọn) cả dải ở giữa như trong trình quản lý file.
  const anchor = useRef(null);
  const toggle = (id, shift) => {
    // chốt mốc ngay lúc bấm: hàm cập nhật state chạy muộn hơn, khi mốc đã bị ghi đè bằng ô vừa bấm
    const from = shift && anchor.current ? rows.findIndex((x) => x.id === anchor.current) : -1;
    const to = rows.findIndex((x) => x.id === id);
    anchor.current = id;
    setPicked((s) => {
      const next = new Set(s);
      const turnOn = !s.has(id);
      const ids = from >= 0 && to >= 0 ? rows.slice(Math.min(from, to), Math.max(from, to) + 1).map((x) => x.id) : [id];
      for (const x of ids) turnOn ? next.add(x) : next.delete(x);
      return next;
    });
  };
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(rows.map((x) => x.id)));

  const deletePicked = async () => {
    const ids = rows.filter((x) => picked.has(x.id)).map((x) => x.id);
    const scope = topic ? ` thuộc chủ đề “${topic}”` : '';
    if (!ids.length || !window.confirm(`Xóa ${ids.length} câu hỏi${scope}? Thao tác này không thể hoàn tác.`)) return;
    setDeleting(true);
    try {
      const { deleted } = await request('/admin/questions/bulk-delete', { method: 'POST', body: { ids } });
      notify(`Đã xóa ${deleted} câu hỏi`);
      setPicked(new Set());
      await reload();
    } catch (e) {
      notify(e.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Danh sách câu hỏi</h2>
          <p className="text-sm text-slate-500">{loading ? 'Đang tải...' : `${rows.length} / ${questions.length} câu hỏi`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setDialog('topics')} className={secondary}>Chủ đề</button>
          <button onClick={() => setDialog('import')} className={secondary}>Nhập Excel</button>
          <button onClick={onCreate} className="rounded-md bg-[#173b32] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1f4d41]">
            Thêm câu hỏi
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <select aria-label="Chủ đề" value={topic} onChange={(e) => setTopic(e.target.value)} className={select}>
          <option value="">Tất cả chủ đề</option>
          {topics.map((t) => (
            <option key={t.name} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>
        <select aria-label="Mức độ" value={level} onChange={(e) => setLevel(e.target.value)} className={select}>
          <option value="">Tất cả mức độ</option>
          {['Dễ', 'Trung bình', 'Khó'].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </div>

      {pickedCount > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm">
          <span className="font-medium text-red-800">Đã chọn {pickedCount} câu</span>
          {!allPicked && (
            <button onClick={toggleAll} className="text-red-700 underline-offset-2 hover:underline">
              Chọn tất cả {rows.length} câu đang hiển thị
            </button>
          )}
          <button onClick={() => setPicked(new Set())} className="text-slate-600 underline-offset-2 hover:underline">
            Bỏ chọn
          </button>
          <button
            disabled={deleting}
            onClick={deletePicked}
            className="ml-auto rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? 'Đang xóa...' : `Xóa ${pickedCount} câu đã chọn`}
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm md:min-w-[720px]">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="w-10 py-3 pl-4">
                <input
                  ref={headRef}
                  type="checkbox"
                  aria-label="Chọn tất cả câu đang hiển thị"
                  title={topic ? `Chọn tất cả câu hỏi chủ đề “${topic}”` : 'Chọn tất cả câu đang hiển thị'}
                  checked={allPicked}
                  disabled={rows.length === 0}
                  onChange={toggleAll}
                  className="h-4 w-4 accent-[#173b32]"
                />
              </th>
              <th className="whitespace-nowrap px-4 py-3 max-md:hidden">Mã câu</th>
              <th className="px-4 py-3">Nội dung</th>
              <th className="px-4 py-3 max-md:hidden">Chủ đề</th>
              <th className="px-4 py-3">Mức độ</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((x) => (
              <tr key={x.id} className={picked.has(x.id) ? 'bg-red-50/60' : 'hover:bg-slate-50'}>
                <td className="w-10 py-3 pl-4">
                  <input
                    type="checkbox"
                    aria-label={`Chọn câu ${x.id}`}
                    title="Giữ Shift để chọn cả dải"
                    checked={picked.has(x.id)}
                    onChange={() => {}}
                    onClick={(e) => toggle(x.id, e.shiftKey)}
                    className="h-4 w-4 accent-[#173b32]"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500 max-md:hidden">{x.id}</td>
                <td className="max-w-md px-4 py-3 leading-5">
                  {x.text}
                  <span className="mt-1 block text-xs text-slate-400 md:hidden">{x.id} · {x.topic}</span>
                </td>
                <td className="px-4 py-3 text-slate-600 max-md:hidden">{x.topic}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[x.level]}`}>{x.level}</span>
                </td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">
                    <IconButton icon="edit" label="Chỉnh sửa" onClick={() => onEdit(x.id)} />
                    <IconButton icon="trash" label="Xóa" danger onClick={() => onDelete(x.id)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && (
          <p className="border-t border-slate-100 p-10 text-center text-sm text-slate-500">
            {questions.length === 0 ? 'Ngân hàng câu hỏi đang trống. Thêm từng câu hoặc nhập từ Excel.' : 'Không có câu hỏi phù hợp bộ lọc.'}
          </p>
        )}
      </div>

      {dialog === 'topics' && <TopicsModal topics={topics} request={request} reload={reload} notify={notify} onClose={() => setDialog(null)} />}
      {dialog === 'import' && <ImportModal request={request} download={download} reload={reload} notify={notify} onClose={() => setDialog(null)} />}
    </div>
  );
}
