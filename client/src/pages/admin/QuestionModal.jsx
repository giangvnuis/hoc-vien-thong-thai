import { useState } from 'react';
import Icon from '../../components/Icon';

const LEVELS = ['Dễ', 'Trung bình', 'Khó'];
const TYPES = [
  ['single', 'Một đáp án đúng'],
  ['multiple', 'Nhiều đáp án đúng'],
  ['trueFalse', 'Đúng / Sai'],
];

/** Thêm mới (question = null) hoặc chỉnh sửa một câu hỏi. `save` nhận payload và trả Promise. */
export default function QuestionModal({ question, close, save, topics = [] }) {
  const editing = !!question;
  const [type, setType] = useState(question?.type || 'single');
  // Chủ đề chọn trong danh sách đã quản lý; chọn “Chủ đề mới” để nhập tên mới.
  const [topic, setTopic] = useState(question?.topic || topics[0] || '');
  const [newTopic, setNewTopic] = useState(topics.length === 0);
  const [level, setLevel] = useState(question?.level || 'Dễ');
  const [text, setText] = useState(question?.text || '');
  const [answers, setAnswers] = useState(question?.answers || ['', '', '', '']);
  const [correct, setCorrect] = useState(
    question ? (Array.isArray(question.correct) ? question.correct : [question.correct]) : [0],
  );
  const [explanation, setExplanation] = useState(question?.explanation || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isTrueFalse = type === 'trueFalse';
  const options = isTrueFalse ? ['Đúng', 'Sai'] : answers;

  const changeType = (next) => {
    setType(next);
    setCorrect([Math.min(correct[0] ?? 0, next === 'trueFalse' ? 1 : answers.length - 1)]);
    if (next !== 'trueFalse' && answers.length < 2) setAnswers(['', '', '', '']);
  };

  const toggle = (i) => {
    if (type === 'multiple') {
      setCorrect((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]));
    } else setCorrect([i]);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (type === 'multiple' && correct.length === 0) {
      setError('Hãy chọn ít nhất một đáp án đúng.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await save({
        type,
        topic,
        level,
        text,
        answers: options,
        correct: type === 'multiple' ? correct : correct[0],
        explanation,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div
      onMouseDown={close}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102f28]/65 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={submit}
        onMouseDown={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="font-serif text-xl font-bold">
              {editing ? `Chỉnh sửa câu hỏi ${question.id}` : 'Thêm câu hỏi mới'}
            </h2>
          </div>
          <button type="button" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium">
              Loại câu hỏi
              <select
                value={type}
                onChange={(e) => changeType(e.target.value)}
                className="mt-2 w-full border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none"
              >
                {TYPES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Chủ đề
              <select
                value={newTopic ? '__new__' : topic}
                onChange={(e) => {
                  const isNew = e.target.value === '__new__';
                  setNewTopic(isNew);
                  setTopic(isNew ? '' : e.target.value);
                }}
                className="mt-2 w-full border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none"
              >
                {[...new Set([...topics, ...(question?.topic ? [question.topic] : [])])].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="__new__">+ Chủ đề mới...</option>
              </select>
              {newTopic && (
                <input
                  required
                  autoFocus
                  maxLength={60}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Tên chủ đề mới"
                  className="mt-2 w-full border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none"
                />
              )}
            </label>
            <label className="text-sm font-medium">
              Mức độ
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="mt-2 w-full border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none"
              >
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium">
            Nội dung câu hỏi
            <textarea
              required
              rows={4}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-2 w-full resize-none border border-slate-200 p-3 text-sm font-normal outline-none focus:border-[#8b733c]"
              placeholder="Nhập nội dung câu hỏi..."
            />
          </label>
          <div>
            <p className="mb-3 text-sm font-medium">Các phương án trả lời</p>
            <div className="space-y-2">
              {options.map((value, i) => (
                <label key={i} className="flex items-center gap-3">
                  <input
                    type={type === 'multiple' ? 'checkbox' : 'radio'}
                    name="correct"
                    checked={correct.includes(i)}
                    onChange={() => toggle(i)}
                    className="accent-[#173b32]"
                  />
                  <span className="grid h-8 w-8 shrink-0 place-items-center bg-slate-100 text-xs font-bold">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <input
                    required
                    readOnly={isTrueFalse}
                    value={value}
                    onChange={(e) =>
                      setAnswers((list) => list.map((x, j) => (j === i ? e.target.value : x)))
                    }
                    className="w-full border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#8b733c]"
                    placeholder={`Phương án ${String.fromCharCode(65 + i)}`}
                  />
                </label>
              ))}
            </div>
          </div>
          <label className="block text-sm font-medium">
            Giải thích đáp án
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="mt-2 w-full resize-none border border-slate-200 p-3 text-sm font-normal outline-none"
              placeholder="Giải thích ngắn gọn (không bắt buộc)"
            />
          </label>
          {error && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={close}
            className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold"
          >
            Hủy bỏ
          </button>
          <button
            disabled={busy}
            className="rounded-lg bg-[#173b32] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {busy ? 'Đang lưu...' : 'Lưu câu hỏi'}
          </button>
        </div>
      </form>
    </div>
  );
}
