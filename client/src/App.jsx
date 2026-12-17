import { useState } from 'react';
import { sessionStore } from './api';
import AdminPage from './pages/AdminPage';
import AuthPage from './pages/AuthPage';
import EntryPage from './pages/EntryPage';
import ExamPage from './pages/ExamPage';
import HomePage from './pages/HomePage';
import LeaderboardPage from './pages/LeaderboardPage';
import LookupPage from './pages/LookupPage';
import ProfilePage from './pages/ProfilePage';
import QuickPage from './pages/QuickPage';
import ResultPage from './pages/ResultPage';
import WaitingPage from './pages/WaitingPage';

// Bước cần có phiên thí sinh; chưa có thì mở hộp đăng ký.
const STUDENT_STEPS = ['waiting', 'exam', 'result', 'profile'];

export default function App() {
  // page: 'home' (trang chính) | 'auth' | 'admin' (khu vực Ban tổ chức)
  // dialog: bước của thí sinh hiện nổi trên trang chính: entry (đăng nhập/đăng ký) | quick (thi ngay) | waiting | exam | result | leaderboard | lookup
  const [page, setPage] = useState('home');
  const [dialog, setDialog] = useState(null);
  // student: { token, info: { studentId, fullName, className, ... } }
  const [student, setStudent] = useState(() => sessionStore.get('student'));
  // admin: { token, user: { username, name, role } }
  const [admin, setAdmin] = useState(() => sessionStore.get('admin'));
  const [result, setResult] = useState(null);
  // Hộp tài khoản: 'login' hoặc 'register'
  const [entryMode, setEntryMode] = useState('login');

  const go = (next) => {
    if (next === 'home') {
      setDialog(null);
      setPage('home');
    } else if (next === 'auth' || next === 'admin') {
      setDialog(null);
      setPage(next === 'admin' && !admin ? 'auth' : next);
    } else {
      // 'login' / 'register' = hộp tài khoản ở đúng chế độ; 'quick' = hộp điền thông tin để thi ngay
      if (next === 'login' || next === 'register') {
        setEntryMode(next);
        next = 'entry';
      } else if (next === 'entry') setEntryMode('login');
      let target = next === 'dashboard' ? 'waiting' : next;
      if (STUDENT_STEPS.includes(target) && !student) target = 'entry';
      if (target === 'result' && !result) target = 'waiting';
      setPage('home');
      setDialog(target);
    }
    window.scrollTo(0, 0);
  };

  const loginStudent = (session) => {
    const value = { token: session.token, info: session.student };
    sessionStore.set('student', value);
    setStudent(value);
    setDialog('waiting');
  };

  // Phiên thí sinh hết hạn (máy chủ khởi động lại / token cũ) → xóa phiên và mở tab Đăng nhập
  const expireStudent = () => {
    sessionStore.set('student', null);
    setStudent(null);
    setEntryMode('login');
    setDialog('entry');
  };

  // Đăng xuất thí sinh: xóa phiên và đóng mọi hộp thoại đang mở.
  const logoutStudent = () => {
    sessionStore.set('student', null);
    setStudent(null);
    setResult(null);
    setDialog(null);
    setPage('home');
  };

  // Sửa hồ sơ xong: cập nhật tên / lớp hiển thị trong phiên đang dùng.
  const updateStudent = (info) =>
    setStudent((cur) => {
      const value = { ...cur, info: { ...cur.info, ...info } };
      sessionStore.set('student', value);
      return value;
    });

  const loginAdmin = (session) => {
    sessionStore.set('admin', session);
    setAdmin(session);
    setPage('admin');
    window.scrollTo(0, 0);
  };

  const logoutAdmin = () => {
    sessionStore.set('admin', null);
    setAdmin(null);
    setPage('home');
  };

  // Phiên hết hạn / bị từ chối → quay về màn hình đăng nhập tương ứng
  const expireAdmin = () => {
    sessionStore.set('admin', null);
    setAdmin(null);
    setPage('auth');
  };

  if (page === 'auth') return <AuthPage go={go} onLogin={loginAdmin} />;
  if (page === 'admin') return <AdminPage go={go} admin={admin} onLogout={logoutAdmin} onExpired={expireAdmin} />;

  return (
    <>
      <HomePage go={go} student={student} onLogout={logoutStudent} />
      {dialog === 'entry' && <EntryPage key={entryMode} go={go} onContinue={loginStudent} initialMode={entryMode} />}
      {dialog === 'quick' && <QuickPage go={go} onContinue={loginStudent} />}
      {dialog === 'waiting' && student && <WaitingPage go={go} student={student} onExpired={expireStudent} />}
      {dialog === 'profile' && student && <ProfilePage go={go} student={student} onExpired={expireStudent} onUpdated={updateStudent} />}
      {dialog === 'lookup' && <LookupPage go={go} student={student} />}
      {dialog === 'leaderboard' && <LeaderboardPage go={go} student={student} />}
      {dialog === 'result' && result && <ResultPage result={result} student={student} go={go} />}
      {dialog === 'exam' && student && (
        // Làm bài toàn màn hình, phủ lên trang chính; không có đường thoát giữa chừng.
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#f4f3ee]">
          <ExamPage
            go={go}
            student={student}
            onExpired={expireStudent}
            finish={(r) => {
              setResult(r);
              setDialog('result');
            }}
          />
        </div>
      )}
    </>
  );
}
