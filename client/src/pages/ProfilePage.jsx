import { useEffect, useState } from 'react';
import { api } from '../api';
import Field from '../components/Field';
import Popup from '../components/Popup';
import { GenderPick, primaryButton } from '../components/QuickEntry';

const Message = ({ error, ok }) =>
  error ? (
    <p role="alert" className="text-sm font-medium text-red-600">
      {error}
    </p>
  ) : ok ? (
    <p role="status" className="text-sm font-medium text-emerald-700">
      {ok}
    </p>
  ) : null;

/** Sửa thông tin cá nhân (không đổi được mã học viên). */
function InfoForm({ student, onExpired, onUpdated }) {
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const set = (key, value) => {
    setOk('');
    setF((x) => ({ ...x, [key]: value }));
  };

  useEffect(() => {
    api('/student/me', { token: student.token })
      .then(({ profile }) => setF(profile))
      .catch((e) => (e.status === 401 ? onExpired() : setError(e.message)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setOk('');
    try {
      const res = await api('/student/me', { method: 'PUT', token: student.token, body: f });
      setF(res.profile);
      onUpdated(res.student);
      setOk('Đã lưu thay đổi.');
    } catch (err) {
      if (err.status === 401) return onExpired();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!f) return <p className="px-6 py-8 text-sm text-slate-400">{error || 'Đang tải...'}</p>;
  return (
    <form onSubmit={submit} className="space-y-4 px-6 pb-6 pt-4">
      <Field label="Họ và tên" value={f.fullName} onChange={(v) => set('fullName', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ngày sinh" type="date" value={f.birthDate} onChange={(v) => set('birthDate', v)} />
        <GenderPick value={f.gender} onChange={(v) => set('gender', v)} />
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Mã học viên</span>
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-500">{f.studentId}</p>
        </div>
        <Field label="Lớp" value={f.className} onChange={(v) => set('className', v.toUpperCase())} />
        <Field label="Số điện thoại" value={f.phone} onChange={(v) => set('phone', v)} />
        <Field label="Email (không bắt buộc)" type="email" required={false} value={f.email} onChange={(v) => set('email', v)} />
      </div>
      <Message error={error} ok={ok} />
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
      </button>
    </form>
  );
}

/** Đổi mật khẩu khi đang đăng nhập (cần mật khẩu hiện tại). */
function PasswordForm({ student, onExpired }) {
  const empty = { current: '', password: '', passwordConfirm: '' };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setOk('');
    if (f.password !== f.passwordConfirm) return setError('Mật khẩu nhập lại không khớp.');
    setBusy(true);
    setError('');
    try {
      await api('/student/password', { method: 'POST', token: student.token, body: f });
      setF(empty);
      setOk('Đã đổi mật khẩu.');
    } catch (err) {
      if (err.status === 401) return onExpired();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 px-6 pb-6 pt-4">
      <Field label="Mật khẩu hiện tại" type="password" value={f.current} onChange={(v) => setF({ ...f, current: v })} autoComplete="current-password" />
      <Field label="Mật khẩu mới" type="password" minLength={8} placeholder="Ít nhất 8 ký tự" value={f.password} onChange={(v) => setF({ ...f, password: v })} autoComplete="new-password" />
      <Field label="Nhập lại mật khẩu mới" type="password" minLength={8} value={f.passwordConfirm} onChange={(v) => setF({ ...f, passwordConfirm: v })} autoComplete="new-password" />
      <Message error={error} ok={ok} />
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Đang lưu...' : 'Đổi mật khẩu'}
      </button>
    </form>
  );
}

/** Tài khoản của tôi: thông tin cá nhân và đổi mật khẩu (tài khoản vào thi nhanh chưa có mật khẩu nên chỉ có thông tin). */
export default function ProfilePage({ go, student, onExpired, onUpdated }) {
  const [tab, setTab] = useState('info');
  const [account, setAccount] = useState(!!student.info.hasPassword); // chốt lại theo hồ sơ tải từ máy chủ bên dưới

  useEffect(() => {
    api('/student/me', { token: student.token })
      .then(({ profile }) => setAccount(profile.hasPassword))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tabs = [['info', 'Thông tin cá nhân'], ...(account ? [['password', 'Đổi mật khẩu']] : [])];
  return (
    <Popup title="Tài khoản của tôi" onClose={() => go('home')} width="max-w-lg" backdrop={false}>
      {tabs.length > 1 && (
        <div className="mx-6 mt-3 flex rounded-lg bg-slate-100 p-1">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex-1 rounded-md px-2 py-2 text-sm font-medium transition ${tab === id ? 'bg-white text-[#173b32] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {tab === 'info' || !account ? <InfoForm student={student} onExpired={onExpired} onUpdated={onUpdated} /> : <PasswordForm student={student} onExpired={onExpired} />}
    </Popup>
  );
}
