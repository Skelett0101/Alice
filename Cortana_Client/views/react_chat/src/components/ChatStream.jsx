import CodeBlock from './CodeBlock';
import TypewriterText from './TypewriterText';

export default function ChatStream({
  mensajes,
  estadoIA,
  tiempoPensando,
  chatContainerRef,
  onFinalizarEscritura,
}) {
  return (
    <section
      ref={chatContainerRef}
      className="flex-1 flex flex-col gap-4 max-w-4xl w-full mx-auto overflow-y-auto max-h-[460px] pr-1"
    >
      {mensajes.length === 0 ? (
        <div className="h-44 flex flex-col items-center justify-center text-center text-[#D4EBF8]/40 space-y-2">
          <span className="material-symbols-outlined text-[28px] text-[#00F0FF]/40">
            terminal
          </span>
          <p className="font-mono text-xs">
            Esperando tu primera instrucción, Cris...
          </p>
        </div>
      ) : (
        mensajes.map((msg) => (
          <div key={msg.id || msg.timestamp} className="w-full">
            {msg.emisor === 'usuario' ? (
              /* Mensaje del Usuario (Derecha) */
              <div className="flex items-center justify-end gap-3 my-2">
                <span className="font-mono text-[12px] text-[#D4EBF8]/60">
                  {msg.hora}
                </span>
                <div className="px-5 py-2.5 rounded-2xl rounded-tr-sm bg-gradient-to-r from-[#00B4D8] to-[#00F0FF] text-[#031525] font-headline text-[13px] font-bold shadow-[0_0_20px_rgba(0,240,255,0.35)] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-[#031525]">
                    terminal
                  </span>
                  <span>{msg.texto}</span>
                </div>
              </div>
            ) : (
              /* Mensaje de Alice (Izquierda) */
              <div className="flex items-start gap-3.5 max-w-3xl my-2">
                <div className="w-8 h-8 rounded-lg bg-[#0B1832] border border-[#00F0FF]/40 flex items-center justify-center text-[#00F0FF] shrink-0 mt-1 shadow-[0_0_10px_rgba(0,240,255,0.2)]">
                  <span className="material-symbols-outlined text-[18px]">
                    smart_toy
                  </span>
                </div>

                <div className="flex-1 p-5 rounded-2xl rounded-tl-sm bg-[#122347] border border-[#1E3B66] hover:border-[#00F0FF]/40 shadow-[0_4px_24px_rgba(0,0,0,0.6)] transition-all">
                  {/* Cabecera Limpia */}
                  <div className="flex items-center justify-between gap-3 mb-2.5 pb-2 border-b border-[#1E3B66]/70">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#00F0FF] text-[12px] font-bold tracking-wider">
                        &gt;_ ALICE
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00E699] shadow-[0_0_6px_#00E699]"></span>
                    </div>
                    {msg.tiempoRespuesta && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#D4EBF8]/70">
                        <span className="material-symbols-outlined text-[14px]">
                          timer
                        </span>
                        <span>{msg.tiempoRespuesta}</span>
                      </div>
                    )}
                  </div>

                  {/* Texto animado máquina de escribir */}
                  <p className="font-body text-[14px] text-[#D4EBF8] leading-relaxed mb-1">
                    <TypewriterText
                      text={msg.texto}
                      active={msg.animarTypewriter}
                      onComplete={() => onFinalizarEscritura(msg.id)}
                      speed={16}
                    />
                  </p>

                  {/* Bloque de código interactivo */}
                  {msg.codigo && (
                    <CodeBlock
                      filename={msg.codigo.filename}
                      language={msg.codigo.language}
                      code={msg.codigo.code}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        ))
      )}

      {/* Banner de procesamiento mientras piensa */}
      {estadoIA === 'thinking' && (
        <div className="flex items-start gap-3.5 max-w-3xl my-2">
          <div className="w-8 h-8 rounded-lg bg-[#0B1832] border border-[#00F0FF]/40 flex items-center justify-center text-[#00F0FF] shrink-0 mt-1 shadow-[0_0_10px_rgba(0,240,255,0.2)] animate-pulse">
            <span className="material-symbols-outlined text-[18px]">
              hourglass_top
            </span>
          </div>
          <div className="p-4 rounded-2xl rounded-tl-sm bg-[#122347] border border-[#00F0FF]/40 flex items-center gap-3 text-[#00F0FF] font-mono text-xs shadow-[0_0_20px_rgba(0,240,255,0.2)]">
            <span className="material-symbols-outlined animate-spin text-[16px]">
              progress_activity
            </span>
            <span>
              Alice está procesando la orden ({tiempoPensando.toFixed(1)}s)...
            </span>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] animate-bounce [animation-delay:0.4s]"></span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
