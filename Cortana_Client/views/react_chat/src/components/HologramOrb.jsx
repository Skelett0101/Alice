import { useMemo } from 'react';

export default function HologramOrb({ estado = 'inactivo', tiempoPensando = 0, emocion = 'neutral' }) {
  // Generar 36 marcas radiales estilo HUD (como en la imagen de referencia)
  const ticks = useMemo(() => {
    return Array.from({ length: 36 }, (_, i) => {
      const deg = i * 10;
      const isMajor = i % 3 === 0;
      return { deg, isMajor };
    });
  }, []);

  const esPensando = estado === 'pensando';
  const esHablando = estado === 'hablando';

  // Configuración de colores y velocidades según el estado
  const velocidadAnilloExterior = esPensando
    ? 'animate-[spin_4s_linear_infinite]'
    : esHablando
    ? 'animate-[spin_8s_linear_infinite]'
    : 'animate-[spin_24s_linear_infinite]';

  const velocidadAnilloInterior = esPensando
    ? 'animate-[spin_3s_linear_infinite_reverse]'
    : esHablando
    ? 'animate-[spin_6s_linear_infinite_reverse]'
    : 'animate-[spin_18s_linear_infinite_reverse]';

  return (
    <div className="relative flex flex-col items-center justify-center py-6 select-none overflow-hidden">
      {/* Resplandor ambiental de fondo */}
      <div
        className={`absolute w-72 h-72 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          esPensando
            ? 'bg-cyan-500/30 scale-125'
            : esHablando
            ? 'bg-blue-400/35 scale-110'
            : 'bg-cyan-600/15 scale-90'
        }`}
      />

      {/* Contenedor principal del orbe holográfico */}
      <div className="relative w-64 h-64 md:w-72 md:h-72 flex items-center justify-center">
        {/* 1. Anillo exterior con marcas de telemetría HUD (Retícula circular punteada) */}
        <div
          className={`absolute inset-0 rounded-full border border-cyan-500/20 transition-transform duration-500 ${velocidadAnilloExterior}`}
        >
          {ticks.map(({ deg, isMajor }) => (
            <div
              key={deg}
              className="absolute left-1/2 top-0 -translate-x-1/2 origin-[center_128px] md:origin-[center_144px]"
              style={{ transform: `rotate(${deg}deg)` }}
            >
              <div
                className={`w-[2px] transition-colors duration-300 ${
                  isMajor
                    ? esPensando
                      ? 'h-3 bg-cyan-300 shadow-[0_0_8px_#38bdf8]'
                      : 'h-3 bg-cyan-400/80 shadow-[0_0_4px_#38bdf8]'
                    : 'h-1.5 bg-cyan-500/40'
                }`}
              />
            </div>
          ))}
        </div>

        {/* 2. Anillo secundario concéntrico con segmentos discontinuos */}
        <div
          className={`absolute inset-5 rounded-full border border-dashed border-cyan-400/30 transition-transform duration-500 ${velocidadAnilloInterior}`}
        />

        {/* 3. Anillo de energía con aura difusa */}
        <div
          className={`absolute inset-10 rounded-full border-2 border-cyan-300/40 transition-all duration-500 shadow-[0_0_20px_rgba(34,211,238,0.25)] ${
            esPensando
              ? 'scale-105 border-cyan-300 shadow-[0_0_35px_rgba(56,189,248,0.6)] animate-pulse'
              : esHablando
              ? 'scale-100 border-cyan-200 shadow-[0_0_30px_rgba(56,189,248,0.5)]'
              : 'scale-95 opacity-60'
          }`}
        />

        {/* 4. Núcleo de Plasma Orgánico / Onda Central (Inspirado en la imagen) */}
        <div className="relative w-36 h-28 md:w-44 md:h-32 flex items-center justify-center">
          {/* Ondas exteriores de plasma */}
          <div
            className={`absolute inset-0 rounded-[45%_55%_63%_37%/40%_45%_55%_60%] bg-gradient-to-tr from-blue-700/60 via-cyan-500/50 to-blue-300/40 blur-md transition-all duration-500 ${
              esPensando
                ? 'animate-[plasma-fluid_2s_ease-in-out_infinite] scale-110 opacity-90'
                : esHablando
                ? 'animate-[plasma-fluid_3s_ease-in-out_infinite] scale-105 opacity-80'
                : 'animate-[plasma-fluid_6s_ease-in-out_infinite] scale-90 opacity-60'
            }`}
          />

          {/* Halo fluido eléctrico horizontal */}
          <div
            className={`absolute w-32 h-16 md:w-36 md:h-20 rounded-[50%] border-2 border-cyan-200/90 shadow-[0_0_25px_#22d3ee,inset_0_0_20px_#38bdf8] transition-all duration-300 ${
              esPensando
                ? 'scale-110 border-white shadow-[0_0_40px_#67e8f9,inset_0_0_25px_#ffffff] animate-[spin_5s_linear_infinite]'
                : esHablando
                ? 'scale-105 animate-[pulse_1.2s_ease-in-out_infinite]'
                : 'scale-95 animate-[pulse_4s_ease-in-out_infinite]'
            }`}
          />

          {/* Ondas de choque pulsantes cuando está pensando */}
          {esPensando && (
            <div className="absolute inset-0 rounded-full border border-cyan-300 animate-[ping_1.5s_cubic-bezier(0,0,0.2,1)_infinite] opacity-60" />
          )}

          {/* Núcleo central blanco brillante (El "ojo" de energía) */}
          <div
            className={`relative w-12 h-8 md:w-16 md:h-10 rounded-[50%] bg-white shadow-[0_0_30px_#ffffff,0_0_60px_#38bdf8] transition-all duration-300 flex items-center justify-center ${
              esPensando
                ? 'scale-125 brightness-125'
                : esHablando
                ? 'scale-110 brightness-110'
                : 'scale-90 opacity-85'
            }`}
          >
            {/* Destello interno azul celeste */}
            <div className="w-5 h-3 md:w-7 md:h-4 rounded-full bg-cyan-200 blur-[2px]" />
          </div>
        </div>

        {/* 4. Retícula HUD de horizonte y líneas guía */}
        <div className="absolute inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent pointer-events-none" />
      </div>

      {/* Estado interactivo y telemetría de respuesta */}
      <div className="mt-2 flex flex-col items-center gap-1 z-10">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/80 border border-cyan-500/30 backdrop-blur-md">
          <span
            className={`w-2 h-2 rounded-full ${
              esPensando
                ? 'bg-amber-400 animate-ping'
                : esHablando
                ? 'bg-cyan-300 animate-pulse'
                : 'bg-emerald-400'
            }`}
          />
          <span className="text-xs font-mono font-semibold tracking-widest text-cyan-200 uppercase">
            {esPensando ? 'PROCESANDO ORDEN' : esHablando ? 'RESPONDIENDO' : 'SISTEMA LISTO'}
          </span>
          {esPensando && (
            <span className="text-xs font-mono text-amber-300 font-bold ml-1">
              {tiempoPensando.toFixed(1)}s
            </span>
          )}
        </div>

        {emocion && emocion !== 'neutral' && (
          <span className="text-[10px] font-mono tracking-wider text-cyan-400/80 uppercase">
            Modo Emocional: {emocion}
          </span>
        )}
      </div>
    </div>
  );
}
