import { useRef, useEffect } from 'react';
import {
  Plus,
  Mic,
  Send,
  Keyboard,
  FileText,
  Image as ImageIcon,
  FileCode,
  File as FileIcon,
  X,
} from 'lucide-react';
import { formatFileSize } from '../hooks/useFileAttachments';

function renderCategoryIcon(category) {
  const cls = 'w-3.5 h-3.5 text-primary shrink-0';
  switch (category) {
    case 'image':
      return <ImageIcon className={cls} aria-hidden="true" />;
    case 'code':
      return <FileCode className={cls} aria-hidden="true" />;
    case 'document':
      return <FileText className={cls} aria-hidden="true" />;
    default:
      return <FileIcon className={cls} aria-hidden="true" />;
  }
}

export default function PromptDock({
  input,
  setInput,
  onEnviar,
  estadoActividad = 'ready',
  modoInteraccion = 'writingMode',
  onEnterVoiceMode,
  onExitVoiceMode,
  voiceStatus = 'idle',
  transcriptPreview = '',
  onStopVoice,
  files = [],
  onAddFiles,
  onRemoveFile,
  noticeText = '',
  registerCssTarget,
}) {
  const fileInputRef = useRef(null);
  const textInputRef = useRef(null);
  const formRef = useRef(null);
  const voiceBarRef = useRef(null);

  const isVoiceMode = modoInteraccion === 'voiceMode';
  const isBloqueado =
    estadoActividad === 'thinking' || estadoActividad === 'writing';

  // Registrar el contenedor visible como objetivo de la variable CSS --alice-audio-level
  useEffect(() => {
    if (!registerCssTarget) return;
    const target = isVoiceMode ? voiceBarRef.current : formRef.current;
    return registerCssTarget(target);
  }, [registerCssTarget, isVoiceMode]);

  // Enfocar input al regresar a modo escritura
  useEffect(() => {
    if (!isVoiceMode && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [isVoiceMode]);

  // Permitir cancelar dictado con Escape
  useEffect(() => {
    if (!isVoiceMode) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onExitVoiceMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVoiceMode, onExitVoiceMode]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(e.target.files);
    }
    e.target.value = '';
  };

  const voiceLabel =
    voiceStatus === 'listening'
      ? 'Escuchando…'
      : voiceStatus === 'transcribing'
      ? 'Transcribiendo…'
      : 'Preparando…';

  const displayNote =
    isVoiceMode && transcriptPreview ? transcriptPreview : noticeText;

  return (
    <footer className="alice-footer relative sticky bottom-0 z-20 px-6 pb-6 pt-2 pointer-events-none flex flex-col items-center">
      {/* Nota flotante discreta (transcripción en vivo, avisos de adjuntos o errores de mic) */}
      {displayNote && (
        <output aria-live="polite" className="alice-dock-note pointer-events-none">
          {displayNote}
        </output>
      )}

      {/* MODO ESCRITURA */}
      {!isVoiceMode ? (
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center pointer-events-auto transition-all duration-200">
          {/* Etiquetas eliminables de archivos adjuntos encima del campo */}
          {files.length > 0 && (
            <div className="alice-chips-row w-full px-2">
              {files.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container/85 border border-outline-variant text-[12px] text-on-surface shrink-0"
                >
                  {renderCategoryIcon(item.category)}
                  <span className="max-w-[160px] truncate font-body">
                    {item.name}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    ({formatFileSize(item.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveFile(item.id)}
                    aria-label={`Quitar ${item.name}`}
                    title={`Quitar ${item.name}`}
                    className="ml-0.5 text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            ref={formRef}
            data-state={estadoActividad}
            onSubmit={onEnviar}
            className="alice-command-form w-full flex items-center gap-2 rounded-full p-1 pl-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={handleFileChange}
            />

            {/* Botón Plus a la izquierda para adjuntar archivos */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBloqueado}
              aria-label="Adjuntar archivo"
              title="Adjuntar archivo"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-secondary hover:bg-secondary-container/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-120 shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-default"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Campo de escritura centrado */}
            <label className="flex-1 flex items-center py-1 pl-1">
              <span className="sr-only font-headline text-[13px]">
                Orden para Alice
              </span>
              <input
                ref={textInputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isBloqueado}
                autoComplete="off"
                placeholder={
                  estadoActividad === 'writing'
                    ? 'Alice está escribiendo...'
                    : estadoActividad === 'thinking'
                    ? 'Alice está pensando...'
                    : 'Escribe una orden o mensaje para Alice...'
                }
                className="w-full bg-transparent border-0 p-0 font-body text-[15px] leading-[24px] text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none disabled:opacity-60"
              />
            </label>

            {/* Botón Mic junto al botón Enviar */}
            <button
              type="button"
              onClick={onEnterVoiceMode}
              disabled={isBloqueado || estadoActividad === 'speaking'}
              aria-label="Cambiar a modo habla"
              title="Modo habla"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-secondary hover:bg-secondary-container/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-120 shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-default"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Botón ENVIAR */}
            <button
              type="submit"
              disabled={!input.trim() || isBloqueado}
              aria-label="Enviar"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary-container text-on-primary-container font-headline text-[13px] leading-[18px] tracking-[0.05em] font-semibold hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-120 ease-out shrink-0 cursor-pointer disabled:opacity-45 disabled:hover:bg-primary-container disabled:cursor-default"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">ENVIAR</span>
            </button>
          </form>
        </div>
      ) : (
        /* MODO HABLA: Control compacto flotante */
        <div
          ref={voiceBarRef}
          data-state={estadoActividad}
          className="alice-voice-bar pointer-events-auto inline-flex items-center gap-3 rounded-full backdrop-blur-md p-1.5 pl-5 pr-2 transition-all duration-200"
        >
          <div className="flex items-center gap-2.5">
            <div className="alice-wave-bars" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
            <span
              role="status"
              className="font-headline text-[13px] font-medium text-primary whitespace-nowrap"
            >
              {voiceLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onStopVoice}
            disabled={voiceStatus !== 'listening'}
            className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface font-headline text-[12px] font-medium hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-default"
          >
            Detener
          </button>

          <button
            type="button"
            onClick={onExitVoiceMode}
            aria-label="Cancelar y volver a escribir"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface font-headline text-[12px] font-medium hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer"
          >
            <Keyboard className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            <span className="hidden sm:inline">Escribir</span>
          </button>
        </div>
      )}
    </footer>
  );
}
