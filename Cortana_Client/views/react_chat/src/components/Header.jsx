import { Trash2 } from 'lucide-react';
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

  const statusLabel = errorCritico ? 'ERROR CRÍTICO'
    : debianEnLinea ? 'EN LÍNEA'
    : conectadoLocal ? 'PUENTE LOCAL ACTIVO' : 'DESCONECTADO';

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
          className="mono-status"
          data-online={debianEnLinea}
          data-error={errorCritico}
          title={`Controladores: Router (${telemetria.controladores?.router || 'n/a'}), Seguridad (${telemetria.controladores?.seguridad || 'n/a'}), WS Client (${telemetria.controladores?.ws_client || 'n/a'}) • Host Debian: ${telemetria.servidorDebian}`}
        >
          <i aria-hidden="true" className={conectadoLocal && !debianEnLinea && !errorCritico ? 'alice-dot-pulse' : ''} />
          <span>{statusLabel}</span>
        </div>

        <button
          onClick={onLimpiarHistorial}
          type="button"
          disabled={mensajesCount === 0}
          aria-label="Limpiar chat"
          className="mono-clear"
        >
          <Trash2 size={16} aria-hidden="true" />
          <span>Limpiar chat</span>
        </button>
      </div>
    </header>
  );
}
