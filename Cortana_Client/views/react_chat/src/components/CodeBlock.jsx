import { useState } from 'react';

export default function CodeBlock({
  filename = 'session_runtime.py',
  language = 'python',
  code = '',
}) {
  const [copiado, setCopiado] = useState(false);

  const handleCopy = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(code.trim()).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  };

  const lines = code.trim().split('\n');

  return (
    <div className="rounded-xl border border-[#1E3B66]/80 bg-[#060F22] overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.4)] my-3">
      {/* Header del bloque de código */}
      <div className="px-4 py-2 bg-[#0B1832] flex items-center justify-between border-b border-[#1E3B66]/70 text-[11px] font-mono">
        <div className="flex items-center gap-2 text-[#D4EBF8]/80">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#FF3366]"></span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#FFB703]"></span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#00E699]"></span>
          <span className="ml-1 text-[#00F0FF] font-bold">{filename}</span>
          <span className="text-[#00F0FF] font-bold">/</span>
          <span className="text-[#D4EBF8]/80 font-medium">{language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#122347] border border-[#1E3B66] text-[#D4EBF8] hover:text-[#00F0FF] hover:border-[#00F0FF]/50 transition-all text-[11px] cursor-pointer"
        >
          <span className="material-symbols-outlined text-[14px]">
            {copiado ? 'check' : 'content_copy'}
          </span>
          <span className={copiado ? 'text-[#00E699] font-bold' : ''}>
            {copiado ? '¡Copiado!' : 'Copiar'}
          </span>
        </button>
      </div>

      {/* Cuerpo del código con numeración de líneas */}
      <div className="p-3.5 overflow-x-auto text-[12px] font-mono leading-relaxed selection:bg-[#00F0FF] selection:text-[#031525]">
        <pre className="text-[#D4EBF8]">
          <code>
            {lines.map((line, idx) => (
              <div key={idx} className="table-row">
                <span className="table-cell pr-4 text-[#D4EBF8]/40 select-none text-right">
                  {idx + 1}{' '}
                </span>
                <span className="table-cell text-[#D4EBF8]">{line}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
