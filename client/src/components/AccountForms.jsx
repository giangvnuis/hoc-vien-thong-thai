import { useState } from 'react';
import { api } from '../api';
import Field from './Field';
import { GenderPick, primaryButton } from './QuickEntry';

const FormError = ({ children }) =>
  children ? (
    <p role="alert" className="text-sm font-medium text-red-600">
      {children}
    </p>
  ) : null;

/** Đăng nhập bằng tài khoản đã đăng ký: mã học viên + mật khẩu. */
export function LoginForm({ onContinue }) {
  const [f, setF] = useState({ studentId: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onContinue(await api('/student/login', { method: 'POST', body: f }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 px-6 pb-6 pt-5">
      <Field label="Mã học viên" placeholder="21DH57C001" value={f.studentId} onChange={(v) => setF({ ...f, studentId: v.toUpperCase() })} autoComplete="username" />
      <Field label="Mật khẩu" type="password" placeholder="••••••••" value={f.password} onChange={(v) => setF({ ...f, password: v })} autoComplete="current-password" />
      <FormError>{error}</FormError>
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </button>
    </form>
  );
}

/** Đăng ký tài khoản: thông tin + mật khẩu (nhập lại). Đăng ký xong vào thẳng phòng chờ, không cần OTP. */
export function RegisterForm({ onContinue }) {
  const [f, setF] = useState({ fullName: '', birthDate: '', gender: '', studentId: '', className: '', phone: '', email: '', password: '', passwordConfirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setF((x) => ({ ...x, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.passwordConfirm) return setError('Mật khẩu nhập lại không khớp.');
    setBusy(true);
    setError('');
    try {
      onContinue(await api('/register', { method: 'POST', body: f }));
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
        <Field label="Mã học viên" placeholder="21DH57C001" value={f.studentId} onChange={(v) => set('studentId', v.toUpperCase())} autoComplete="username" />
        <Field label="Lớp" placeholder="DH57C" value={f.className} onChange={(v) => set('className', v.toUpperCase())} />
        <Field label="Số điện thoại" placeholder="0912 345 678" value={f.phone} onChange={(v) => set('phone', v)} />
        <Field label="Email (không bắt buộc)" type="email" required={false} placeholder="ten@hocvien.edu.vn" value={f.email} onChange={(v) => set('email', v)} />
        <Field label="Mật khẩu" type="password" minLength={8} placeholder="Ít nhất 8 ký tự" value={f.password} onChange={(v) => set('password', v)} autoComplete="new-password" />
        <Field label="Nhập lại mật khẩu" type="password" minLength={8} placeholder="Nhập lại mật khẩu" value={f.passwordConfirm} onChange={(v) => set('passwordConfirm', v)} autoComplete="new-password" />
      </div>
      <FormError>{error}</FormError>
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Đang đăng ký...' : 'Đăng ký'}
      </button>
    </form>
  );
}
