import { useEffect, useMemo, useState } from 'react';
import { fmtDateTime, initials } from '../../format';
import Modal from './Modal';

const KINDS = [
  ['', 'Tất cả hình thức'],
  ['account', 'Tài khoản'],
  ['guest', 'Vào thi nhanh'],
];
const KIND_STYLE = { account: 'bg-emerald-50 text-emerald-700', guest: 'bg-sky-50 text-sky-700' };
const select = 'rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b32]';
const GENDER = { male: 'Nam', female: 'Nữ' };
const fmtBirth = (d) => (d ? d.split('-').reverse().join('/') : '');
const dash = (v) => v || '—';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm
const randomPassword = () => Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => ALPHABET[n % ALPHABET.length]).join('');

/** Đổi mật khẩu cho thí sinh quên: Ban tổ chức nhập (hoặc để hệ thống gợi ý) mật khẩu mới rồi gửi cho thí sinh; thí sinh tự đổi lại sau khi vào. */
function PasswordModal({ p, request, onClose }) {
  const [password, setPassword] = useState(randomPassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await request(`/admin/participants/${encodeURIComponent(p.code)}/reset-password`, { method: 'POST', body: { password } });
      setSaved(res.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Đổi mật khẩu · ${p.name}`} onClose={onClose}>
      {saved ? (
        <div className="space-y-3 text-sm">
          <p className="rounded-md bg-emerald-50 px-3 py-2 font-medium text-emerald-800">Đã đổi mật khẩu cho {p.code}.</p>
          <p className="text-slate-600">Gửi mật khẩu này cho thí sinh (chỉ hiện lần này):</p>
          <p className="select-all rounded bg-slate-100 px-3 py-2 font-mono text-base font-semibold tracking-wide">{saved}</p>
          <p className="text-xs text-slate-500">Thí sinh đăng nhập rồi đổi lại ở mục “Thông tin cá nhân”.</p>
          <div className="flex justify-end">
            <button onClick={onClose} className="rounded-md bg-[#173b32] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f4d41]">
              Xong
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-4 text-sm">
          <p className="text-slate-600">
            Mật khẩu cũ của <b>{p.code}</b> sẽ không dùng được nữa.
          </p>
          <label className="block">
            <span className="mb-1.5 block font-medium text-slate-700">Mật khẩu mới (từ 8 ký tự)</span>
            <div className="flex gap-2">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                maxLength={100}
                required
                autoFocus
                className="w-full rounded-md border border-slate-300 px-3 py-2.5 font-mono outline-none focus:border-[#173b32]"
              />
              <button type="button" onClick={() => setPassword(randomPassword())} className="shrink-0 rounded-md border border-slate-300 px-3 hover:bg-slate-50">
                Tạo ngẫu nhiên
              </button>
            </div>
          </label>
          {error && <p className="font-medium text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-50">
              Hủy
            </button>
            <button disabled={busy || password.length < 8} className="rounded-md bg-[#173b32] px-4 py-2 font-medium text-white hover:bg-[#1f4d41] disabled:opacity-40">
              {busy ? 'Đang lưu...' : 'Đổi mật khẩu'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** Quản lý thí sinh: thông tin cá nhân đã nhập khi đăng ký / vào thi nhanh và đổi mật khẩu cho thí sinh quên. Kết quả thi xem ở mục Kết quả & xếp hạng. */
export default function ParticipantsTab({ search, notify, request, download }) {
  const [list, setList] = useState(null);
  const [kind, setKind] = useState('');
  const [pwTarget, setPwTarget] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    request('/admin/participants')
      .then((d) => setList(d.participants))
      .catch((e) => notify(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list || [])
      .filter((p) => !kind || p.kind === kind)
      .filter((p) => !q || [p.code, p.name, p.className, p.phone, p.email].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (b.registeredAt || '').localeCompare(a.registeredAt || ''));
  }, [list, kind, search]);

  if (!list) return <p className="text-sm text-slate-400">Đang tải...</p>;

  const exportExcel = async () => {
    setExporting(true);
    try {
      await download('/admin/export/participants', { kind });
    } catch (e) {
      notify(e.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Danh sách thí sinh</h2>
          <p className="text-sm text-slate-500">{rows.length} thí sinh</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={select} aria-label="Hình thức">
            {KINDS.map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
          <button
            onClick={exportExcel}
            disabled={exporting || rows.length === 0}
            className="rounded-md bg-[#173b32] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1f4d41] disabled:opacity-40"
          >
            {exporting ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm md:min-w-[1100px]">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Thí sinh</th>
              <th className="px-4 py-3">Lớp</th>
              <th className="whitespace-nowrap px-4 py-3 max-md:hidden">Ngày sinh</th>
              <th className="whitespace-nowrap px-4 py-3 max-md:hidden">Giới tính</th>
              <th className="whitespace-nowrap px-4 py-3 max-md:hidden">Số điện thoại</th>
              <th className="px-4 py-3 max-md:hidden">Email</th>
              <th className="whitespace-nowrap px-4 py-3 max-md:hidden">Hình thức</th>
              <th className="whitespace-nowrap px-4 py-3 max-md:hidden">Đăng ký lúc</th>
              <th className="px-4 py-3 max-md:sticky max-md:right-0 max-md:bg-slate-50" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.code} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e9eee9] text-xs font-semibold text-[#315f52]">{initials(p.name)}</span>
                    <div>
                      <p className="whitespace-nowrap font-medium">{p.name}</p>
                      <p className="font-mono text-xs text-slate-500">{p.code}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{dash(p.className)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600 max-md:hidden">{dash(fmtBirth(p.birthDate))}</td>
                <td className="px-4 py-3 text-slate-600 max-md:hidden">{dash(GENDER[p.gender] || p.gender)}</td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600 max-md:hidden">{dash(p.phone)}</td>
                <td className="max-w-[220px] truncate px-4 py-3 text-slate-600 max-md:hidden" title={p.email}>{dash(p.email)}</td>
                <td className="px-4 py-3 max-md:hidden">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${KIND_STYLE[p.kind]}`}>{p.kindLabel}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 max-md:hidden">{fmtDateTime(p.registeredAt)}</td>
                <td className="bg-white px-4 py-2 text-right max-md:sticky max-md:right-0 max-md:shadow-[-8px_0_8px_-8px_rgba(0,0,0,.12)]">
                  {p.kind === 'account' ? (
                    <button onClick={() => setPwTarget(p)} className="whitespace-nowrap rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50">
                      Đổi mật khẩu
                    </button>
                  ) : (
                    <span className="text-xs text-slate-300" title="Thí sinh vào thi nhanh không có mật khẩu">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="border-t border-slate-100 p-10 text-center text-sm text-slate-500">
            {list.length === 0 ? 'Chưa có thí sinh nào.' : 'Không có thí sinh phù hợp bộ lọc.'}
          </p>
        )}
      </div>

      {pwTarget && <PasswordModal p={pwTarget} request={request} onClose={() => setPwTarget(null)} />}
    </div>
  );
}
