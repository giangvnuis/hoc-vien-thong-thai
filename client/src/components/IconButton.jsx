import Icon from './Icon';

/** Nút thao tác chỉ có biểu tượng (kèm nhãn khi rê chuột và cho trình đọc màn hình). */
export default function IconButton({ icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid h-9 w-9 place-items-center rounded-md transition ${danger ? 'text-slate-400 hover:bg-red-50 hover:text-red-600' : 'text-slate-500 hover:bg-slate-100 hover:text-[#173b32]'}`}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}
