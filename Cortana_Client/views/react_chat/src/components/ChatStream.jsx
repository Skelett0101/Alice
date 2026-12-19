import { ArrowDown } from 'lucide-react';
import CodeBlock from './CodeBlock';
import TypewriterText from './TypewriterText';
import { getMessageNavId } from '../utils/messageIds';

export default function ChatStream({
  mensajes,
  estadoIA,
  tiempoPensando,
  chatContainerRef,
  contentRef,
  onFinalizarEscritura,
  userName = 'Cris',
  registerMessageRef,
  onScroll,
  showScrollButton = false,
  onScrollToBottom,
}) {
  return (
    <section
      aria-label="Historial de conversación"
      className="alice-chat-column"
    >
      <div
        ref={chatContainerRef}
        onScroll={onScroll}
        className="alice-chat-stream"
      >
        {/* Contenedor interno observado por ResizeObserver */}
        <div ref={contentRef} className="flex flex-col gap-4 min-h-full">
          {mensajes.length === 0 ? (
            <div className="mt-auto py-4 text-left">
              <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
                Esperando tu primera instrucción, {userName}...
              </p>
            </div>
          ) : (
            mensajes.map((msg, idx) => {
              const msgId = getMessageNavId(msg, idx);

              if (msg.emisor === 'usuario') {
                return (
                  <div
                    key={msgId}
                    ref={
                      registerMessageRef
                        ? (el) => registerMessageRef(msgId, el)
                        : undefined
                    }
                    className="flex justify-end"
                  >
                    <div className="max-w-[85%] rounded-lg rounded-br-sm bg-secondary-container/80 backdrop-blur-md border border-primary/50 text-on-secondary-container px-4 py-2 shadow-[inset_0_1px_0_rgba(102,226,255,0.2)]">
                      <p className="font-body text-[14px] leading-[22px]">
                        {msg.texto}
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <article
                  key={msgId}
                  className="bg-surface-container-low/80 backdrop-blur-md border border-outline-variant/80 rounded-lg p-4 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(102,226,255,0.12)]"
                >
                  <header className="flex items-center justify-between gap-3 pb-2 border-b border-outline-variant/50">
                    <div className="flex items-center gap-2">
                      <h2 className="font-headline text-[13px] leading-[18px] font-semibold text-primary tracking-wider">
                        Alice
                      </h2>
                    </div>

                    {msg.tiempoRespuesta && (
                      <span className="inline-flex items-center gap-1 font-mono text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                        <span
                          className="material-symbols-outlined text-[12px]"
                          aria-hidden="true"
                        >
                          schedule
                        </span>
                        <span>{msg.tiempoRespuesta}</span>
                      </span>
                    )}
                  </header>

                  <div className="min-w-0">
                    <TypewriterText
                      text={msg.texto}
                      active={estadoIA === 'writing' && idx === mensajes.length - 1 && !!msg.animarTypewriter}
                      onComplete={() => onFinalizarEscritura(msg.id)}
                      speed={14}
                    />

                    {msg.codigo && (
                      <CodeBlock
                        filename={msg.codigo.filename}
                        language={msg.codigo.language}
                        code={msg.codigo.code}
                      />
                    )}
                  </div>
                </article>
              );
            })
          )}

          {estadoIA === 'thinking' && (
            <article className="bg-surface-container-low/80 backdrop-blur-md border border-outline-variant/80 rounded-lg p-4 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(102,226,255,0.12)]">
              <header className="flex items-center justify-between gap-3 pb-2 border-b border-outline-variant/50">
                <div className="flex items-center gap-2">
                  <h2 className="font-headline text-[13px] leading-[18px] font-semibold text-primary tracking-wider">
                    Alice
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[12px] leading-[16px] text-on-surface-variant tabular-nums">
                  <span
                    className="material-symbols-outlined text-[12px]"
                    aria-hidden="true"
                  >
                    schedule
                  </span>
                  <span>{tiempoPensando.toFixed(1)}s</span>
                </span>
              </header>
              <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
                Procesando…
              </p>
            </article>
          )}
        </div>
      </div>

      {/* Botón flotante para regresar al último mensaje */}
      {showScrollButton && (
        <button
          type="button"
          onClick={onScrollToBottom}
          aria-label="Ir al último mensaje"
          title="Ir al último mensaje"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-9 h-9 rounded-full bg-[#0E1416]/85 backdrop-blur-md border border-primary/40 text-primary flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.5)] hover:border-primary hover:bg-[#131A1D]/95 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowDown className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
