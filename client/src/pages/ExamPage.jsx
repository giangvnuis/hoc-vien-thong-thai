import { Fragment, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import Icon from '../components/Icon';
import Logo from '../components/Logo';
import Modal from '../components/Modal';

const nowLabel = () =>
  new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

const HINTS = {
  multiple: 'Chọn tất cả phương án đúng',
  trueFalse: 'Xác định nhận định đúng hay sai',
  single: 'Chọn một phương án đúng nhất',
};
const TYPE_LABEL = { multiple: 'Nhiều đáp án', trueFalse: 'Đúng / Sai', single: 'Một đáp án' };
const TYPE_STYLE = {
  multiple: 'bg-blue-50 text-blue-700',
  trueFalse: 'bg-purple-50 text-purple-700',
  single: 'bg-slate-100 text-slate-500',
};

export default function ExamPage({ go, finish, student, onExpired }) {
  const { token, info } = student;
  const [exam, setExam] = useState(null);
  // Bản nháp gắn với từng đợt thi để không lẫn sang đợt khác.
  const draftKey = `exam-draft-${info.studentId}-${exam?.roundId ?? ''}`;

  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: number | number[] }
  const [flagged, setFlagged] = useState([]); // chỉ số câu đã đánh dấu
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(nowLabel);
  const submittedRef = useRef(false);

  // Tải đề thi và khôi phục bản nháp (nếu có)
  useEffect(() => {
    let cancelled = false;
    api('/exam', { token })
      .then((data) => {
        if (cancelled) return;
        setExam(data);
        setRemaining(data.remainingSeconds);
        try {
          const draft = JSON.parse(localStorage.getItem(`exam-draft-${info.studentId}-${data.roundId}`));
          if (draft) {
            setAnswers(draft.answers || {});
            setFlagged(draft.flagged || []);
          }
        } catch {
          /* bỏ qua bản nháp hỏng */
        }
      })
      .catch((e) => !cancelled && (e.status === 401 ? onExpired() : setLoadError(e.message)));
    return () => {
      cancelled = true;
    };
  }, [token, info.studentId]);

  // Đồng hồ đếm ngược
  useEffect(() => {
    if (!exam || remaining <= 0) return;
    const t = window.setTimeout(() => setRemaining((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [exam, remaining]);

  // Tự lưu nháp mỗi khi đáp án / đánh dấu đổi
  useEffect(() => {
    if (!exam) return;
    setSaving(true);
    localStorage.setItem(draftKey, JSON.stringify({ answers, flagged }));
    const t = window.setTimeout(() => {
      setSaving(false);
      setSavedAt(nowLabel());
    }, 650);
    return () => window.clearTimeout(t);
  }, [answers, flagged, exam, draftKey]);

  const submit = async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await api('/exam/submit', { method: 'POST', token, body: { answers } });
      localStorage.removeItem(draftKey);
      finish(result);
    } catch (e) {
      submittedRef.current = false;
      setSubmitting(false);
      setSubmitError(e.message);
    }
  };

  // Hết giờ → tự nộp
  useEffect(() => {
    if (!exam || remaining !== 0) return;
    setTimeUp(true);
    submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam, remaining]);

  if (loadError) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f3ee] p-5">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Icon name="info" size={28} className="mx-auto text-[#9d3339]" />
          <p className="mt-4 text-sm leading-6">{loadError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => go('lookup')} className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-bold">
              Tra cứu kết quả
            </button>
            <button onClick={() => go('home')} className="rounded-lg bg-[#173b32] px-5 py-3 text-sm font-bold text-white">
              Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!exam) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Đang tải đề thi...</div>;
  }

  const questions = exam.questions;
  const question = questions[index];
  const answerOf = (i) => answers[questions[i].id];
  const answeredCount = Object.values(answers).filter((a) => !Array.isArray(a) || a.length > 0).length;
  // Câu chưa trả lời / câu đã đánh dấu xem lại (chỉ số theo thứ tự trong đề) và nhảy tới câu kế tiếp trong danh sách
  const unanswered = questions.map((_, i) => i).filter((i) => answerOf(i) === undefined);
  const marked = [...flagged].filter((i) => i < questions.length).sort((a, b) => a - b);
  const jumpNext = (list) => {
    if (!list.length) return;
    setIndex(list.find((i) => i > index) ?? list[0]);
  };

  const choose = (choiceIndex) => {
    const id = question.id;
    if (question.type !== 'multiple') {
      setAnswers((prev) => ({ ...prev, [id]: choiceIndex }));
      return;
    }
    setAnswers((prev) => {
      const current = Array.isArray(prev[id]) ? prev[id] : [];
      const next = current.includes(choiceIndex)
        ? current.filter((x) => x !== choiceIndex)
        : [...current, choiceIndex];
      const copy = { ...prev };
      if (next.length) copy[id] = next;
      else delete copy[id];
      return copy;
    });
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#f4f3ee]">
      <header className="sticky top-0 z-20 flex min-h-[74px] items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-8">
        <div className="hidden items-center gap-4 md:flex">
          <Logo />
          <div className="hidden border-l border-slate-200 pl-4 md:block">
            <p className="text-xs font-bold">{info.fullName}</p>
            <p className="mt-0.5 font-mono text-xs text-slate-400">Mã học viên: {info.studentId}</p>
          </div>
        </div>
        <div className="flex w-full items-center justify-between gap-3 md:w-auto md:justify-end">
          <div className="hidden items-center gap-2 text-xs text-emerald-700 sm:flex">
            {saving ? (
              <Fragment>
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                {' Đang lưu...'}
              </Fragment>
            ) : (
              <Fragment>
                <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-100">
                  <Icon name="check" size={10} />
                </span>
                {'Đã lưu lúc '}
                {savedAt}
              </Fragment>
            )}
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-[#f4efe2] px-4 py-2 text-[#7b622d]">
            <Icon name="clock" size={17} />
            <div>
              <p className="text-xs font-bold">Thời gian còn lại</p>
              <p className="font-mono text-base font-bold">
                {mm}:{ss}
              </p>
            </div>
          </div>
          <button
            onClick={() => setConfirmOpen(true)}
            className="rounded-lg bg-[#9d3339] px-5 py-3 text-sm font-bold text-white"
          >
            Nộp bài
          </button>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1320px] gap-5 p-4 md:p-7 lg:grid-cols-[1fr_300px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-8">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-5">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#9d3339]">
                {'Câu '}
                {index + 1}
                {' / '}
                {questions.length}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${TYPE_STYLE[question.type] || TYPE_STYLE.single}`}
                >
                  {TYPE_LABEL[question.type] || TYPE_LABEL.single}
                </span>
                <p className="text-xs text-slate-400">{HINTS[question.type] || HINTS.single}</p>
              </div>
            </div>
            <button
              title="Đánh dấu câu còn phân vân để xem lại sau; bấm “Câu đánh dấu” ở danh sách bên cạnh để quay lại các câu này"
              onClick={() =>
                setFlagged((f) => (f.includes(index) ? f.filter((x) => x !== index) : [...f, index]))
              }
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${flagged.includes(index) ? 'bg-amber-50 text-amber-700' : 'bg-slate-50 text-slate-500'}`}
            >
              <Icon name="flag" size={15} />
              {flagged.includes(index) ? ' Bỏ đánh dấu' : ' Đánh dấu xem lại'}
            </button>
          </div>
          <h1 className="my-8 max-w-4xl font-serif text-xl font-bold leading-8 md:text-2xl">
            {question.text}
          </h1>
          <div className="space-y-3">
            {question.answers.map((text, i) => {
              const current = answerOf(index);
              const selected = Array.isArray(current) ? current.includes(i) : current === i;
              return (
                <button
                  key={text}
                  onClick={() => choose(i)}
                  className={`answer flex w-full items-center gap-4 rounded-xl border p-4 text-left text-sm ${selected ? 'border-[#9d3339] bg-[#fff4f3]' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center border text-xs font-bold ${question.type === 'multiple' ? 'rounded-sm' : 'rounded-full'} ${selected ? 'border-[#9d3339] bg-[#9d3339] text-white' : 'border-slate-300'}`}
                  >
                    {selected && question.type === 'multiple' ? (
                      <Icon name="check" size={15} />
                    ) : (
                      String.fromCharCode(65 + i)
                    )}
                  </span>
                  {text}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between sm:hidden">
            <span className="text-xs text-slate-400">
              {saving ? 'Đang tự động lưu...' : `Đã lưu lúc ${savedAt}`}
            </span>
            <span className="font-mono text-xs text-slate-400">{info.studentId}</span>
          </div>
          <div className="mt-10 flex justify-between border-t border-slate-100 pt-5">
            <button
              disabled={!index}
              onClick={() => setIndex((i) => i - 1)}
              className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold disabled:opacity-30"
            >
              Câu trước
            </button>
            <button
              disabled={index === questions.length - 1}
              onClick={() => setIndex((i) => i + 1)}
              className="flex items-center gap-2 rounded-lg bg-[#173b32] px-5 py-3 text-sm font-bold text-white disabled:opacity-30"
            >
              {'Câu tiếp '}
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </section>
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="font-serif text-lg font-bold">Danh sách câu hỏi</h2>
          <p className="mt-1 text-xs text-slate-400">Theo dõi tiến độ bài làm</p>
          <div className="my-5 grid grid-cols-4 gap-2">
            {questions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setIndex(i)}
                className={`relative aspect-square rounded-lg text-xs font-bold ${index === i ? 'bg-[#173b32] text-white ring-2 ring-[#173b32] ring-offset-2' : answers[q.id] === undefined ? 'bg-slate-100 text-slate-500' : 'bg-[#eadfbf] text-[#735b26]'}`}
              >
                {i + 1}
                {flagged.includes(i) && (
                  <i className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500" />
                )}
              </button>
            ))}
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
            <button
              type="button"
              disabled={!unanswered.length}
              onClick={() => jumpNext(unanswered)}
              className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-left hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <i className="h-3 w-3 shrink-0 rounded-sm bg-slate-200" />
              <span className="flex-1">{unanswered.length ? 'Câu chưa trả lời' : 'Đã trả lời hết'}</span>
              <b>{unanswered.length}</b>
            </button>
            <button
              type="button"
              disabled={!marked.length}
              onClick={() => jumpNext(marked)}
              className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-left hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <i className="h-3 w-3 shrink-0 rounded-full bg-amber-500" />
              <span className="flex-1">Câu đánh dấu xem lại</span>
              <b>{marked.length}</b>
            </button>
            <p className="flex items-center gap-2.5 px-3 py-1 text-xs text-slate-400">
              <i className="h-3 w-3 shrink-0 rounded-sm bg-[#eadfbf]" />
              <span className="flex-1">Đã trả lời</span>
              <b className="text-slate-600">{answeredCount}</b>
            </p>
            <p className="px-3 text-xs leading-5 text-slate-400">Bấm vào hai mục trên để chuyển tới câu kế tiếp trong nhóm đó.</p>
          </div>
        </aside>
      </div>
      {confirmOpen && !timeUp && (
        <Modal close={() => !submitting && setConfirmOpen(false)}>
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-red-50 text-[#9d3339]">
            <Icon name="info" size={26} />
          </div>
          <h2 className="text-center font-serif text-2xl font-bold">Xác nhận nộp bài?</h2>
          <p className="mt-3 text-center text-sm leading-6 text-slate-500">
            Bạn đã hoàn thành{' '}
            <b>
              {answeredCount}/{questions.length}
            </b>{' '}
            câu. Không thể thay đổi đáp án sau khi nộp.
          </p>
          {(unanswered.length > 0 || marked.length > 0) && (
            <div className="mt-4 space-y-1.5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {unanswered.length > 0 && (
                <p className="flex items-center justify-between gap-3">
                  <span>Còn <b>{unanswered.length}</b> câu chưa trả lời</span>
                  <button type="button" onClick={() => { setConfirmOpen(false); setIndex(unanswered[0]); }} className="font-semibold underline">Xem ngay</button>
                </p>
              )}
              {marked.length > 0 && (
                <p className="flex items-center justify-between gap-3">
                  <span><b>{marked.length}</b> câu đang đánh dấu xem lại</span>
                  <button type="button" onClick={() => { setConfirmOpen(false); setIndex(marked[0]); }} className="font-semibold underline">Xem ngay</button>
                </p>
              )}
            </div>
          )}
          {submitError && <p className="mt-3 text-center text-xs font-semibold text-red-600">{submitError}</p>}
          <div className="mt-6 flex gap-3">
            <button
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
              className="flex-1 rounded-lg border border-slate-200 py-3 text-sm font-bold disabled:opacity-40"
            >
              Tiếp tục làm bài
            </button>
            <button
              disabled={submitting}
              onClick={submit}
              className="flex-1 rounded-lg bg-[#9d3339] py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {submitting ? 'Đang nộp...' : 'Xác nhận nộp'}
            </button>
          </div>
        </Modal>
      )}
      {timeUp && (
        <Modal close={() => undefined}>
          <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-700">
            <Icon name="clock" size={27} />
          </div>
          <h2 className="text-center font-serif text-2xl font-bold">Đã hết thời gian làm bài</h2>
          <p className="mt-3 text-center text-sm leading-6 text-slate-500">
            Hệ thống đã khóa đáp án và đang tự động nộp bài. Bạn sẽ được chuyển đến trang kết quả
            trong vài giây.
          </p>
          {submitError ? (
            <div className="mt-6 text-center">
              <p className="text-xs font-semibold text-red-600">{submitError}</p>
              <button onClick={submit} className="rounded-lg mt-3 bg-[#9d3339] px-6 py-3 text-sm font-bold text-white">
                Thử nộp lại
              </button>
            </div>
          ) : (
            <div className="mt-6 flex items-center justify-center gap-2 bg-[#f7f5ef] py-3 text-xs font-semibold text-[#7b622d]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
              Đang hoàn tất bài thi...
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
