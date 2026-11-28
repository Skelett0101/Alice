import { useState, useRef, useEffect } from 'react';
import { useAliceBridge } from './hooks/useAliceBridge';

import Header from './components/Header';
import InitialLoadingOverlay from './components/InitialLoadingOverlay';
import NeuralCoreSection from './components/NeuralCoreSection';
import ChatStream from './components/ChatStream';
import PromptDock from './components/PromptDock';
import SecurityAlertModal from './components/SecurityAlertModal';

export default function App() {
  const {
    conectadoLocal,
    telemetria,
    mensajes,
    estadoIA,
    tiempoPensando,
    alertaActiva,
    enviarMensaje,
    responderAlerta,
    limpiarHistorial,
    finalizarEscritura,
  } = useAliceBridge();

  const [input, setInput] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const chatContainerRef = useRef(null);

  // Auto-scroll del chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [mensajes, estadoIA]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!input.trim() || estadoIA === 'thinking' || estadoIA === 'writing') return;
    enviarMensaje(input);
    setInput('');
  };

  const handleQuickCommand = (cmd) => {
    if (estadoIA === 'thinking' || estadoIA === 'writing') return;
    enviarMensaje(cmd);
  };

  return (
    <div className="relative min-h-screen bg-[#040914] text-[#D4EBF8] font-body selection:bg-[#00F0FF] selection:text-[#031525] overflow-x-hidden">
      {/* Fondo y rejilla cibernética */}
      <div className="fixed inset-0 bg-cyber-grid pointer-events-none z-0"></div>
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[850px] h-[350px] bg-gradient-to-b from-[#00F0FF]/10 via-[#00B4D8]/5 to-transparent blur-[120px] pointer-events-none z-0"></div>

      {/* 1. Pantalla completa de carga con ensamblado de partículas */}
      {initialLoading && (
        <InitialLoadingOverlay onLoadingComplete={() => setInitialLoading(false)} />
      )}

      {/* 2. Espacio de trabajo principal modular */}
      <div
        className={`relative z-10 flex flex-col min-h-screen transition-all duration-800 ease-out ${
          initialLoading ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <Header
          telemetria={telemetria}
          conectadoLocal={conectadoLocal}
          mensajesCount={mensajes.length}
          onLimpiarHistorial={limpiarHistorial}
        />

        <main className="flex-1 flex flex-col justify-between max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 gap-4">
          <NeuralCoreSection
            estadoIA={estadoIA}
            tiempoPensando={tiempoPensando}
          />

          <ChatStream
            mensajes={mensajes}
            estadoIA={estadoIA}
            tiempoPensando={tiempoPensando}
            chatContainerRef={chatContainerRef}
            onFinalizarEscritura={finalizarEscritura}
          />

          <PromptDock
            input={input}
            setInput={setInput}
            onEnviar={handleSubmit}
            estadoIA={estadoIA}
            onQuickCommand={handleQuickCommand}
          />
        </main>
      </div>

      {/* 3. Modal de seguridad para confirmaciones US17 */}
      <SecurityAlertModal
        alerta={alertaActiva}
        onResponder={responderAlerta}
      />
    </div>
  );
}
