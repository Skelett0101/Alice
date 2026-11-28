import { useState, useEffect } from 'react';
import NeuralSphere from './NeuralSphere';

export default function InitialLoadingOverlay({ onLoadingComplete }) {
  const [loadingPhase, setLoadingPhase] = useState('CONVERGIENDO NÚCLEO...');
  const [sphereFormed, setSphereFormed] = useState(false);
  const [overlayFading, setOverlayFading] = useState(false);

  const handleSphereFormed = () => {
    setSphereFormed(true);
    setLoadingPhase('SISTEMA LISTO');

    // Desvanecer suavemente hacia el espacio de trabajo
    setTimeout(() => {
      setOverlayFading(true);
      setTimeout(() => {
        onLoadingComplete();
      }, 800);
    }, 700);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040914] transition-all duration-800 ease-in-out ${
        overlayFading
          ? 'opacity-0 scale-105 pointer-events-none'
          : 'opacity-100 scale-100'
      }`}
    >
      <div className="absolute w-[450px] h-[450px] rounded-full bg-[#00F0FF]/15 blur-[90px] pointer-events-none"></div>

      {/* Esfera 3D iniciando con puntos totalmente dispersos */}
      <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center mb-6">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full border border-[#00F0FF]/20 animate-spin-slow"></div>
          <div className="absolute w-[290px] h-[290px] rounded-full border border-[#00B4D8]/15 animate-spin-reverse"></div>
          <div className="absolute w-76 h-76 rounded-full border border-[#00F0FF]/30 animate-ring-1"></div>
        </div>

        <div className="relative w-60 h-60 rounded-full flex items-center justify-center">
          <NeuralSphere
            estado="forming"
            size={260}
            radius={98}
            onFormed={handleSphereFormed}
          />
        </div>
      </div>

      {/* Estado que culmina en SISTEMA LISTO */}
      <div className="text-center z-10 space-y-2 px-6">
        <h1 className="font-headline text-3xl font-bold tracking-widest text-[#00F0FF] uppercase">
          ALICE
        </h1>

        <div
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border transition-all duration-500 ${
            sphereFormed
              ? 'bg-[#00E699]/15 border-[#00E699]/60 text-[#00E699] shadow-[0_0_20px_rgba(0,230,153,0.35)]'
              : 'bg-[#0B1832] border-[#00F0FF]/30 text-[#00F0FF]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              sphereFormed
                ? 'bg-[#00E699] animate-pulse shadow-[0_0_8px_#00E699]'
                : 'bg-[#00F0FF] animate-ping'
            }`}
          ></span>
          <span className="font-mono text-xs uppercase tracking-widest font-semibold">
            {loadingPhase}
          </span>
        </div>
      </div>
    </div>
  );
}
