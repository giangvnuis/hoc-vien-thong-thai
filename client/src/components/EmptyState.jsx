export default function EmptyState({ title, hint, action, onAction }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h2 className="font-serif text-xl font-bold">{title}</h2>
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      </div>
      {action && (
        <button
          onClick={onAction}
          className="flex items-center justify-center gap-2 bg-[#173b32] px-5 py-3 text-sm font-bold text-white"
        >
          <span className="text-lg leading-none">+</span>
          {action}
        </button>
      )}
    </div>
  );
}
