export default function SecurityAlertModal({ alerta, onResponder }) {
  if (!alerta) return null;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-[#0B1832] border-2 border-[#FFB703] rounded-2xl max-w-md w-full p-6 shadow-[0_0_50px_rgba(255,183,3,0.3)]">
        <div className="flex items-center gap-3 text-[#FFB703] mb-3">
          <span className="material-symbols-outlined text-[28px] animate-pulse">
            warning
          </span>
          <h2 className="font-mono font-bold text-base tracking-wide uppercase">
            Autorización Requerida (US17)
          </h2>
        </div>
        <p className="text-sm text-[#D4EBF8] mb-6 leading-relaxed font-body">
          {alerta.texto}
        </p>
        <div className="flex justify-end gap-3 font-mono">
          <button
            onClick={() => onResponder(alerta.id, false)}
            className="px-4 py-2 rounded-xl bg-[#122347] hover:bg-[#1E3B66] text-[#D4EBF8] text-sm transition cursor-pointer"
          >
            Denegar
          </button>
          <button
            onClick={() => onResponder(alerta.id, true)}
            className="px-4 py-2 rounded-xl bg-[#FFB703] hover:bg-[#FFB703]/80 text-[#031525] text-sm font-bold shadow-lg shadow-[#FFB703]/30 transition cursor-pointer"
          >
            Autorizar Acción
          </button>
        </div>
      </div>
    </div>
  );
}
