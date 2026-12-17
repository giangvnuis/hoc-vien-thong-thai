import { useState } from 'react';
import Modal from './Modal';

/** Nhập hàng loạt câu hỏi từ file Excel theo mẫu. Có lỗi ở bất kỳ dòng nào thì không nhập câu nào. */
export default function ImportModal({ request, download, reload, notify, onClose }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lines, setLines] = useState([]);

  const template = () => download('/admin/questions/template').catch((e) => setError(e.message));

  const submit = async () => {
    setBusy(true);
    setError('');
    setLines([]);
    try {
      const r = await request('/admin/questions/import', { method: 'POST', file });
      await reload();
      notify(`Đã nhập ${r.added} câu hỏi${r.skipped ? `, bỏ qua ${r.skipped} câu trùng` : ''}`);
      onClose();
    } catch (e) {
      setError(e.message);
      setLines(e.data?.errors || []);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Nhập câu hỏi từ Excel"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Hủy
          </button>
          <button onClick={submit} disabled={!file || busy} className="rounded-md bg-[#173b32] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f4d41] disabled:opacity-40">
            {busy ? 'Đang nhập...' : 'Nhập câu hỏi'}
          </button>
        </>
      }
    >
      <ol className="space-y-5 text-sm">
        <li>
          <p className="font-medium">1. Tải file mẫu và điền câu hỏi</p>
          <button type="button" onClick={template} className="mt-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-[#173b32] hover:bg-slate-50">
            Tải file mẫu (.xlsx)
          </button>
        </li>
        <li>
          <p className="font-medium">2. Chọn file đã điền</p>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => {
              setFile(e.target.files[0] || null);
              setError('');
              setLines([]);
            }}
            className="mt-2 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium"
          />
        </li>
      </ol>
      {error && (
        <div role="alert" className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p className="font-medium">{error}</p>
          {lines.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}
