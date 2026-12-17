import { useState } from 'react';
import { api } from '../api';
import Field from './Field';

export const primaryButton = 'w-full rounded-lg bg-[#173b32] py-3 text-sm font-semibold text-white transition hover:bg-[#1f4d41] disabled:opacity-50';

/** Giới tính: hai lựa chọn dạng nút bo tròn. */
export function GenderPick({ value, onChange }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">Giới tính</span>
      <div className="flex gap-2">
        {['Nam', 'Nữ'].map((g) => (
          <label
            key={g}
            className={`flex flex-1 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${value === g ? 'border-[#173b32] bg-[#f1f5f2]' : 'border-slate-200'}`}
          >
            <input required type="radio" name="gender" checked={value === g} onChange={() => onChange(g)} className="accent-[#173b32]" />
            {g}
          </label>
        ))}
      </div>
    </div>
  );
}

/** Vào thi nhanh: điền thông tin cơ bản, không cần tài khoản. */
export default function QuickEntry({ onContinue }) {
  const [f, setF] = useState({ fullName: '', birthDate: '', gender: '', studentId: '', className: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setF((x) => ({ ...x, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onContinue(await api('/enter', { method: 'POST', body: f }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 px-6 pb-6 pt-5">
      <Field label="Họ và tên" placeholder="Nguyễn Minh Anh" value={f.fullName} onChange={(v) => set('fullName', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ngày sinh" type="date" value={f.birthDate} onChange={(v) => set('birthDate', v)} />
        <GenderPick value={f.gender} onChange={(v) => set('gender', v)} />
        <Field label="Mã học viên" placeholder="21DH57C001" value={f.studentId} onChange={(v) => set('studentId', v.toUpperCase())} />
        <Field label="Lớp" placeholder="DH57C" value={f.className} onChange={(v) => set('className', v.toUpperCase())} />
      </div>
      <Field label="Số điện thoại" placeholder="0912 345 678" value={f.phone} onChange={(v) => set('phone', v)} />
      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Đang vào...' : 'Vào thi'}
      </button>
    </form>
  );
}
