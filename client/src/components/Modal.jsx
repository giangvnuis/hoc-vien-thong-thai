export default function Modal({ children, close }) {
  return (
    <div
      onMouseDown={close}
      className="fixed inset-0 z-50 grid place-items-center bg-[#0b2922]/60 p-5 backdrop-blur-sm"
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-7"
      >
        {children}
      </div>
    </div>
  );
}
