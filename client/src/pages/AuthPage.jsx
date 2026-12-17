import { useState } from 'react';
import { api } from '../api';
import AuthField from '../components/AuthField';
import { IMAGES } from '../data/images';
import Logo from '../components/Logo';

export default function AuthPage({ go, onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const session = await api('/auth/login', { method: 'POST', body: { username, password } });
      onLogin(session);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-5 py-10">
      {/* Ảnh nền được làm mờ và phủ màu tối để khung đăng nhập nổi bật ở giữa */}
      <img src={IMAGES.care} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover blur-sm" />
      <div className="absolute inset-0 bg-[#0e2e27]/80" />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-7 shadow-xl">
        <button onClick={() => go(`home`)} className="mx-auto block">
          <Logo />
        </button>
        <h1 className="mt-6 text-center text-xl font-semibold">Đăng nhập Ban tổ chức</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <AuthField label="Tài khoản" placeholder="admin@hvqy.edu.vn" value={username} onChange={setUsername} autoComplete="username" />
          <AuthField label="Mật khẩu" placeholder="••••••••" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
          {error && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}
          <button disabled={busy} className="w-full rounded-lg bg-[#173b32] py-3 text-sm font-semibold text-white transition hover:bg-[#1f4d41] disabled:opacity-50">
            {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          Bạn là thí sinh?{' '}
          <button onClick={() => go(`login`)} className="font-semibold text-[#173b32] hover:underline">
            Đăng nhập
          </button>{' '}
          hoặc{' '}
          <button onClick={() => go(`register`)} className="font-semibold text-[#173b32] hover:underline">
            Đăng ký tài khoản
          </button>
        </p>
        <button onClick={() => go(`home`)} className="mx-auto mt-3 block text-sm text-slate-400 hover:text-slate-700">
          ← Trở về trang chủ
        </button>
      </div>
    </div>
  );
}
