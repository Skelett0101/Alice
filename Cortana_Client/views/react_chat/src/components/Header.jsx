export default function Header({
  telemetria,
  conectadoLocal,
  mensajesCount,
  onLimpiarHistorial,
}) {
  const debianEnLinea = telemetria.debianConectado;

  return (
    <header className="h-16 px-6 lg:px-8 border-b border-[#1E3B66]/70 bg-[#060F22]/95 backdrop-blur-md flex items-center justify-between sticky top-0 z-40">
      {/* Marca Principal */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#0B1832] flex items-center justify-center border border-[#00F0FF]/40 shadow-[0_0_15px_rgba(0,240,255,0.25)]">
          <span className="material-symbols-outlined text-[#00F0FF] text-[22px]">
            memory
          </span>
        </div>
        <span className="font-headline text-[18px] font-bold tracking-widest text-[#00F0FF] uppercase">
          ALICE
        </span>
      </div>

      {/* Acciones y Estado de Controladores */}
      <div className="flex items-center gap-3">
        {/* Limpiar chat */}
        {mensajesCount > 0 && (
          <button
            onClick={onLimpiarHistorial}
            type="button"
            title="Limpiar chat"
            className="w-9 h-9 rounded-lg bg-[#0B1832] border border-[#1E3B66] hover:border-[#FF3366]/60 text-[#D4EBF8]/80 hover:text-[#FF3366] hover:shadow-[0_0_12px_rgba(255,51,102,0.3)] flex items-center justify-center transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">
              delete_sweep
            </span>
          </button>
        )}

        {/* Badge Dinámico conectado al backend en Python */}
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-mono font-medium shadow-md transition-all ${
            debianEnLinea
              ? 'bg-[#00E699]/15 border border-[#00E699]/50 text-[#00E699] shadow-[0_0_12px_rgba(0,230,153,0.2)]'
              : conectadoLocal
              ? 'bg-[#FFB703]/15 border border-[#FFB703]/50 text-[#FFB703] shadow-[0_0_12px_rgba(255,183,3,0.2)]'
              : 'bg-[#FF3366]/15 border border-[#FF3366]/50 text-[#FF3366] shadow-[0_0_12px_rgba(255,51,102,0.2)]'
          }`}
          title={`Controladores: Router (${telemetria.controladores?.router || 'n/a'}), Seguridad (${telemetria.controladores?.seguridad || 'n/a'}), WS Client (${telemetria.controladores?.ws_client || 'n/a'}) • Host Debian: ${telemetria.servidorDebian}`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              debianEnLinea
                ? 'bg-[#00E699] shadow-[0_0_6px_#00E699]'
                : conectadoLocal
                ? 'bg-[#FFB703] animate-pulse'
                : 'bg-[#FF3366]'
            }`}
          />
          <span className="uppercase tracking-wider font-semibold whitespace-nowrap">
            {debianEnLinea
              ? 'DEBIAN EN LÍNEA'
              : conectadoLocal
              ? 'PUENTE LOCAL ACTIVO'
              : 'SIN ENLACE CON PYTHON'}
          </span>
        </div>
      </div>
    </header>
  );
}
