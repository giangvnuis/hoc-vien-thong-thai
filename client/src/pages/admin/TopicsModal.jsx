import { useState } from 'react';
import IconButton from '../../components/IconButton';
import Modal from './Modal';

const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#173b32]';

/** Quản lý chủ đề: thêm, đổi tên (cập nhật cả câu hỏi và vòng thi đang dùng), xóa chủ đề chưa có câu hỏi. */
export default function TopicsModal({ topics, request, reload, notify, onClose }) {
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null); // { from, to }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn, done) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await reload();
      if (done) notify(done);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (await run(() => request('/admin/topics', { method: 'POST', body: { name } }), 'Đã thêm chủ đề')) setName('');
  };
  const rename = async (e) => {
    e.preventDefault();
    if (editing.to.trim() === editing.from) return setEditing(null);
    if (await run(() => request('/admin/topics', { method: 'PUT', body: editing }), 'Đã đổi tên chủ đề')) setEditing(null);
  };
  const remove = (t) => {
    if (!window.confirm(`Xóa chủ đề “${t.name}”?`)) return;
    run(() => request(`/admin/topics?name=${encodeURIComponent(t.name)}`, { method: 'DELETE' }), 'Đã xóa chủ đề');
  };

  return (
    <Modal title="Quản lý chủ đề" onClose={onClose}>
      <form onSubmit={add} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Tên chủ đề mới" aria-label="Tên chủ đề mới" className={input} />
        <button disabled={busy || !name.trim()} className="shrink-0 rounded-md bg-[#173b32] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f4d41] disabled:opacity-40">
          Thêm
        </button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{error}</p>}
      {topics.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">Chưa có chủ đề nào.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 rounded-md border border-slate-200">
          {topics.map((t) => (
            <li key={t.name} className="flex items-center gap-2 px-3 py-2 text-sm">
              {editing?.from === t.name ? (
                <form onSubmit={rename} className="flex flex-1 items-center gap-2">
                  <input autoFocus value={editing.to} onChange={(e) => setEditing({ ...editing, to: e.target.value })} maxLength={60} aria-label="Tên chủ đề" className={input} />
                  <button disabled={busy || !editing.to.trim()} className="shrink-0 rounded-md bg-[#173b32] px-3 py-2 text-sm font-medium text-white disabled:opacity-40">
                    Lưu
                  </button>
                  <button type="button" onClick={() => setEditing(null)} className="shrink-0 rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
                    Hủy
                  </button>
                </form>
              ) : (
                <>
                  <span className="flex-1 font-medium">{t.name}</span>
                  <span className="text-slate-500">{t.count}</span>
                  <IconButton icon="edit" label="Đổi tên" onClick={() => { setError(''); setEditing({ from: t.name, to: t.name }); }} />
                  <IconButton icon="trash" label={t.count ? 'Chỉ xóa được chủ đề chưa có câu hỏi' : 'Xóa'} danger onClick={() => remove(t)} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
