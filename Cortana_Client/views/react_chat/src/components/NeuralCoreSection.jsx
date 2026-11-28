import NeuralSphere from './NeuralSphere';

export default function NeuralCoreSection({ estadoIA, tiempoPensando }) {
  return (
    <section
      className="flex flex-col items-center justify-center py-2 relative"
      aria-label="Núcleo de Alice"
    >
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
        {/* Anillos de órbita 3D */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-[#00F0FF]/20 animate-spin-slow"></div>
          <div className="absolute w-[270px] h-[270px] sm:w-[300px] sm:h-[300px] rounded-full border border-[#00B4D8]/15 animate-spin-reverse"></div>
          <div className="absolute w-68 h-68 sm:w-76 sm:h-76 rounded-full border border-[#00F0FF]/30 animate-ring-1"></div>
          <div className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full border border-[#00F0FF]/20 animate-ring-2"></div>
        </div>

        <div className="absolute w-44 h-44 rounded-full bg-[#00F0FF]/15 blur-2xl pointer-events-none"></div>

        {/* Esfera con modulación dinámica de puntos */}
        <div className="relative w-52 h-52 sm:w-56 sm:h-56 rounded-full flex items-center justify-center animate-sphere-breathe">
          <NeuralSphere estado={estadoIA} size={240} radius={92} />

          <svg
            className="absolute inset-0 w-full h-full pointer-events-none animate-sphere-spin opacity-40 mix-blend-screen"
            viewBox="0 0 200 200"
          >
            <circle
              cx="100"
              cy="100"
              r="95"
              fill="none"
              stroke="rgba(0,240,255,0.2)"
              strokeWidth="0.75"
            ></circle>
          </svg>
        </div>
      </div>

      {/* Píldora de Estado y Saludo */}
      <div className="mt-2 flex flex-col items-center gap-1.5 z-10">
        <div
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0B1832] border shadow-md transition-all duration-300 ${
            estadoIA === 'thinking'
              ? 'border-[#00F0FF]/60 text-[#00F0FF] shadow-[0_0_20px_rgba(0,240,255,0.4)]'
              : estadoIA === 'writing'
              ? 'border-[#00B4D8]/60 text-[#00B4D8] shadow-[0_0_18px_rgba(0,180,216,0.3)]'
              : 'border-[#00E699]/50 text-[#00E699] shadow-[0_0_16px_rgba(0,230,153,0.25)]'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              estadoIA === 'thinking'
                ? 'bg-[#00F0FF] shadow-[0_0_10px_#00F0FF] animate-ping'
                : estadoIA === 'writing'
                ? 'bg-[#00B4D8] shadow-[0_0_10px_#00B4D8] animate-pulse'
                : 'bg-[#00E699] shadow-[0_0_10px_#00E699] animate-pulse'
            }`}
          ></span>
          <span className="font-mono text-[11px] uppercase tracking-widest font-semibold">
            {estadoIA === 'thinking'
              ? `PROCESANDO NÚCLEO... (${tiempoPensando.toFixed(1)}s)`
              : estadoIA === 'writing'
              ? 'ESCRIBIENDO RESPUESTA...'
              : 'SISTEMA LISTO'}
          </span>
        </div>

        {/* Saludo específico para Cris */}
        <p className="font-headline text-[#D4EBF8]/90 text-[14px] font-medium tracking-wide">
          Hola Cris, lista para ayudar.
        </p>
      </div>
    </section>
  );
}
