export default function PromptDock({
  input,
  setInput,
  onEnviar,
  estadoIA,
  onQuickCommand,
}) {
  const isBloqueado = estadoIA === 'thinking' || estadoIA === 'writing';

  return (
    <footer className="pt-2 sticky bottom-4 z-40">
      <div className="flex items-center gap-3 p-2 pl-5 rounded-2xl bg-[#0B1832] border border-[#1E3B66] focus-within:border-[#00F0FF] focus-within:shadow-[0_0_24px_rgba(0,240,255,0.3)] shadow-[0_10px_35px_rgba(0,0,0,0.6)] transition-all max-w-4xl mx-auto">
        <div className="flex items-center gap-1 text-[#00F0FF] font-mono font-bold select-none text-[15px]">
          <span>&gt;_</span>
        </div>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onEnviar(e);
          }}
          disabled={isBloqueado}
          placeholder={
            estadoIA === 'writing'
              ? 'Alice está escribiendo...'
              : 'Escribe una orden o mensaje para Alice...'
          }
          className="flex-1 bg-transparent border-none text-[#D4EBF8] placeholder:text-[#D4EBF8]/50 font-body text-[14px] py-2.5 px-1 outline-none"
        />

        {/* Chips de sugerencias rápidas */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickCommand('Diagnóstico de subsistemas')}
            disabled={isBloqueado}
            className="px-2.5 py-1 rounded bg-[#122347] border border-[#1E3B66]/80 text-[#D4EBF8]/80 hover:text-[#00F0FF] hover:border-[#00F0FF]/40 text-[11px] font-mono transition-colors cursor-pointer disabled:opacity-40"
          >
            /status
          </button>
          <button
            type="button"
            onClick={() => onQuickCommand('Analizar memoria')}
            disabled={isBloqueado}
            className="px-2.5 py-1 rounded bg-[#122347] border border-[#1E3B66]/80 text-[#D4EBF8]/80 hover:text-[#00F0FF] hover:border-[#00F0FF]/40 text-[11px] font-mono transition-colors cursor-pointer disabled:opacity-40"
          >
            /diagnose
          </button>
        </div>

        {/* Botón de Enviar */}
        <button
          type="button"
          onClick={onEnviar}
          disabled={!input.trim() || isBloqueado}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00B4D8] to-[#00F0FF] text-[#031525] font-headline text-[13px] font-bold shadow-[0_0_16px_rgba(0,240,255,0.35)] hover:shadow-[0_0_25px_rgba(0,240,255,0.65)] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-40 disabled:hover:scale-100 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
          <span>ENVIAR</span>
        </button>
      </div>
    </footer>
  );
}
