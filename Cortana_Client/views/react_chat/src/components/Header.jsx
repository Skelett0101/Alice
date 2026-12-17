import AliceMenu from './AliceMenu';

export default function Header({
  settings, onSettings, onReplay,
  telemetria,
  conectadoLocal,
  mensajesCount,
  onLimpiarHistorial,
}) {
  const debianEnLinea = telemetria.debianConectado;
  const errorCritico = Boolean(telemetria.errorCritico);

  let statusLabel = 'DESCONECTADO';
  let pillStyle = {
    background: 'rgba(159, 176, 181, 0.08)',
    border: '1px solid rgba(159, 176, 181, 0.22)',
    color: '#9FB0B5',
  };
  let dotClass = 'w-2 h-2 rounded-full bg-[#9FB0B5]';
  let dotStyle = undefined;

  if (errorCritico) {
    statusLabel = 'ERROR CRÍTICO';
    pillStyle = {
      background: 'rgba(147, 0, 10, 0.72)',
      border: '1px solid #FFB4AB',
      color: '#FFDAD6',
    };
    dotClass = 'w-2 h-2 rounded-full bg-[#FFB4AB]';
  } else if (debianEnLinea) {
    statusLabel = 'EN LÍNEA';
    pillStyle = {
      background: 'rgba(102, 226, 255, 0.10)',
      border: '1px solid rgba(102, 226, 255, 0.35)',
      color: '#66E2FF',
    };
    dotClass = 'w-2 h-2 rounded-full bg-[#66E2FF]';
    dotStyle = { boxShadow: '0 0 8px rgba(102, 226, 255, 0.55)' };
  } else if (conectadoLocal) {
    statusLabel = 'PUENTE LOCAL ACTIVO';
    pillStyle = {
      background: 'rgba(255, 183, 3, 0.10)',
      border: '1px solid rgba(255, 183, 3, 0.35)',
      color: '#FFB703',
    };
    dotClass = 'w-2 h-2 rounded-full bg-[#FFB703] alice-dot-pulse';
  }

  return (
    <header className="alice-header sticky top-0 z-20 flex items-center justify-between px-6 pt-4 pb-2 pointer-events-none">
      <div className="alice-brand pointer-events-auto">
        <AliceMenu settings={settings} onSettings={onSettings} onReplay={onReplay} />
        <h1 className="pointer-events-auto font-display text-[28px] leading-[34px] tracking-[0.06em] font-normal text-primary uppercase">
          ALICE
        </h1>
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        <div
          role="status"
          aria-live="polite"
          style={pillStyle}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full transition-colors duration-200 ease-out"
          title={`Controladores: Router (${telemetria.controladores?.router || 'n/a'}), Seguridad (${telemetria.controladores?.seguridad || 'n/a'}), WS Client (${telemetria.controladores?.ws_client || 'n/a'}) • Host Debian: ${telemetria.servidorDebian}`}
        >
          <span className={dotClass} style={dotStyle} aria-hidden="true" />
          <span className="font-headline text-[12px] leading-[16px] tracking-[0.02em] font-medium uppercase whitespace-nowrap">
            {statusLabel}
          </span>
        </div>

        <button
          onClick={onLimpiarHistorial}
          type="button"
          disabled={mensajesCount === 0}
          aria-label="Limpiar chat"
          className="inline-flex items-center justify-center gap-2 px-4 py-1 rounded-full bg-surface-container/80 backdrop-blur-md text-on-surface border border-outline-variant font-headline text-[13px] leading-[18px] tracking-[0.05em] font-semibold hover:bg-surface-container-high hover:border-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-120 ease-out cursor-pointer disabled:opacity-45 disabled:cursor-default"
        >
          <span
            className="material-symbols-outlined text-[16px] text-on-surface-variant"
            aria-hidden="true"
          >
            delete_outline
          </span>
          <span>Limpiar chat</span>
        </button>
      </div>
    </header>
  );
}
