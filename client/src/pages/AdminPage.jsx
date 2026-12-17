import { useCallback, useEffect, useRef, useState } from 'react';
import { api, downloadFile } from '../api';
import Icon from '../components/Icon';
import { initials } from '../format';
import Logo from '../components/Logo';
import ContentTab from './admin/ContentTab';
import OverviewTab from './admin/OverviewTab';
import ParticipantsTab from './admin/ParticipantsTab';
import QuestionModal from './admin/QuestionModal';
import QuestionsTab from './admin/QuestionsTab';
import RankingTab from './admin/RankingTab';
import RoundsTab from './admin/RoundsTab';

export default function AdminPage({ admin, onLogout, onExpired }) {
  let [t, n] = useState(`overview`),
    [r, i] = useState(false),
    [a, o] = useState(``),
    [editing, setEditing] = useState(undefined), // undefined: đóng · null: thêm mới · object: sửa
    [l, u] = useState(``),
    [questions, setQuestions] = useState([]),
    [topics, setTopics] = useState([]), // [{ name, count }]
    [questionsLoading, setQuestionsLoading] = useState(true),
    d = questions.length,
    // Gọi API quản trị kèm token; phiên hết hạn (401) thì đưa về trang đăng nhập.
    request = useCallback(
      (path, opts) =>
        api(path, { ...opts, token: admin.token }).catch((err) => {
          if (err.status === 401) onExpired();
          throw err;
        }),
      [admin.token, onExpired],
    ),
    download = useCallback((path, query) => downloadFile(path, { token: admin.token, query }), [admin.token]),
    p = [
      {
        id: `overview`,
        label: `Tổng quan`,
        icon: `home`,
      },
      {
        id: `contests`,
        label: `Quản lý kỳ thi`,
        icon: `calendar`,
      },
      {
        id: `questions`,
        label: `Ngân hàng câu hỏi`,
        icon: `book`,
      },
      {
        id: `candidates`,
        label: `Quản lý thí sinh`,
        icon: `users`,
      },
      {
        id: `results`,
        label: `Kết quả & xếp hạng`,
        icon: `award`,
      },
      {
        id: `content`,
        label: `Tin tức & nội dung`,
        icon: `news`,
      },
    ],
    m = {
      overview: [`Tổng quan hệ thống`, `Theo dõi tình hình cuộc thi theo thời gian thực`],
      contests: [`Quản lý kỳ thi`, `Thiết lập vòng thi: thời gian, số câu, độ khó và chủ đề — đề được rút ngẫu nhiên cho từng thí sinh`],
      questions: [`Ngân hàng câu hỏi`, `${d} câu hỏi trong ngân hàng`],
      candidates: [`Quản lý thí sinh`, `Theo dõi hồ sơ và trạng thái dự thi của học viên`],
      results: [`Kết quả & xếp hạng`, `Thống kê điểm số và phê duyệt kết quả các vòng`],
      content: [`Tin tức & nội dung`, `Quản lý bài viết và thông báo trên trang cuộc thi`],
    },
    toastTimer = useRef(0),
    h = (e) => {
      // Thông báo mới thay thông báo cũ: hủy bộ đếm cũ để thông báo mới không bị tắt sớm.
      window.clearTimeout(toastTimer.current);
      u(e);
      toastTimer.current = window.setTimeout(() => u(``), 2600);
    };

  // Nạp ngân hàng câu hỏi và danh sách chủ đề (gọi lại sau khi nhập Excel / đổi tên chủ đề).
  const loadBank = useCallback(
    () =>
      Promise.all([request(`/admin/questions`), request(`/admin/topics`)])
        .then(([q, t]) => {
          setQuestions(q.questions);
          setTopics(t.topics);
        })
        .catch((e) => h(e.message))
        .finally(() => setQuestionsLoading(false)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [request],
  );
  useEffect(() => {
    loadBank();
  }, [loadBank]);

  const saveQuestion = async (payload) => {
    if (editing) {
      const { question } = await request(`/admin/questions/${editing.id}`, { method: `PUT`, body: payload });
      setQuestions((list) => list.map((q) => (q.id === question.id ? question : q)));
      h(`Đã cập nhật câu hỏi ${question.id}`);
    } else {
      const { question } = await request(`/admin/questions`, { method: `POST`, body: payload });
      setQuestions((list) => [...list, question]);
      h(`Đã thêm câu hỏi mới vào ngân hàng`);
    }
    setEditing(undefined);
    loadBank();
  };

  const deleteQuestion = async (id) => {
    if (!window.confirm(`Xóa câu hỏi ${id}? Thao tác này không thể hoàn tác.`)) return;
    try {
      await request(`/admin/questions/${id}`, { method: `DELETE` });
      setQuestions((list) => list.filter((q) => q.id !== id));
      h(`Đã xóa câu hỏi ${id}`);
      loadBank();
    } catch (e) {
      h(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f5f2] text-[#24332f]">
      {r && (
        <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => i(false)} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col bg-[#102f28] text-white transition-transform lg:translate-x-0 ${r ? `translate-x-0` : `-translate-x-full`}`}
      >
        <div className="flex h-[78px] items-center justify-between border-b border-white/10 px-6">
          <Logo light />
          <button onClick={() => i(false)} className="lg:hidden">
            <Icon name="close" />
          </button>
        </div>
        <div className="px-5 py-6">
          <p className="mb-3 px-3 text-xs font-bold text-white/35">
            Trung tâm điều hành
          </p>
          <nav className="space-y-1">
            {p.map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  // Chuyển tab thì xóa từ khóa tìm kiếm: tìm ở trang nào chỉ áp dụng cho trang đó
                  (n(e.id), o(``), i(false));
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-xs font-semibold transition ${t === e.id ? `bg-[#c5aa66] text-[#15352e]` : `text-white/65 hover:bg-white/7 hover:text-white`}`}
              >
                <Icon name={e.icon} size={17} />
                {e.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="mt-auto border-t border-white/10 p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#c5aa66] text-xs font-bold text-[#17352e]">
              {initials(admin.user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold">{admin.user.name}</p>
              <p className="truncate text-xs text-white/40">{admin.user.role}</p>
            </div>
            <button onClick={onLogout} title="Đăng xuất">
              <Icon name="logout" size={16} className="text-white/45" />
            </button>
          </div>
        </div>
      </aside>
      <main className="lg:ml-[270px]">
        <header className="flex h-[78px] items-center border-b border-slate-200 bg-white px-5 lg:px-8">
          <button onClick={() => i(true)} className="mr-4 lg:hidden">
            <Icon name="menu" />
          </button>
          <div>
            <h1 className="font-serif text-xl font-bold">{m[t][0]}</h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className={`relative hidden ${[`questions`, `candidates`, `results`].includes(t) ? `md:block` : ``}`}>
              <Icon
                name="search"
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={a}
                onChange={(e) => o(e.target.value)}
                className="w-56 rounded-lg border border-slate-200 bg-[#f7f8f6] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#a68c50]"
                placeholder="Tìm kiếm..."
              />
            </div>
          </div>
        </header>
        <div className="p-5 lg:p-8">
          {t === `overview` && <OverviewTab request={request} notify={h} />}
          {t === `contests` && <RoundsTab request={request} notify={h} questions={questions} />}
          {t === `questions` && (
            <QuestionsTab
              questions={questions}
              topics={topics}
              loading={questionsLoading}
              request={request}
              download={download}
              notify={h}
              reload={loadBank}
              search={a}
              onCreate={() => setEditing(null)}
              onEdit={(id) => setEditing(questions.find((q) => q.id === id))}
              onDelete={deleteQuestion}
            />
          )}
          {t === `candidates` && <ParticipantsTab search={a} notify={h} request={request} download={download} />}
          {t === `results` && <RankingTab request={request} notify={h} download={download} search={a} />}
          {t === `content` && <ContentTab request={request} notify={h} />}
        </div>
      </main>
      {editing !== undefined && (
        <QuestionModal
          question={editing}
          close={() => setEditing(undefined)}
          save={saveQuestion}
          topics={topics.map((x) => x.name)}
        />
      )}
      {l && (
        <div className="fixed bottom-6 right-6 z-[60] flex items-center gap-3 rounded-lg bg-[#173b32] px-5 py-3 text-xs font-semibold text-white shadow-xl">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500">
            <Icon name="check" size={13} />
          </span>
          {l}
        </div>
      )}
    </div>
  );
}
