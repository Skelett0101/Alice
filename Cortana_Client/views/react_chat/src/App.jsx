import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import './App.css';
import { useAliceBridge } from './hooks/useAliceBridge';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { useVoiceRecognition } from './hooks/useVoiceRecognition';
import { useFileAttachments } from './hooks/useFileAttachments';
import { useAutoScroll } from './hooks/useAutoScroll';

import NeuralSphere from './components/NeuralSphere';
import { useSphereSettings } from './hooks/useSphereSettings';
import Header from './components/Header';
import InitialLoadingOverlay from './components/InitialLoadingOverlay';
import NeuralCoreSection from './components/NeuralCoreSection';
import ChatStream from './components/ChatStream';
import PromptDock from './components/PromptDock';
import SecurityAlertModal from './components/SecurityAlertModal';
import MessageNavigator from './components/MessageNavigator';
import { getMessageNavId } from './utils/messageIds';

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

  const {
    audioLevelRef,
    isSpeaking,
    registerCssTarget,
    startMicAnalyzer,
    stopMicAnalyzer,
  } = useAudioAnalyzer();

  const {
    voiceStatus,
    transcriptPreview,
    voiceNotice,
    setVoiceNotice,
    startVoice,
    stopVoice,
    cancelVoice,
  } = useVoiceRecognition({
    startMicAnalyzer,
    stopMicAnalyzer,
    isSpeaking,
  });

  const {
    files,
    attachmentNotice,
    addFiles,
    removeFile,
    clearFiles,
  } = useFileAttachments();

  const [input, setInput] = useState('');
  const [modoInteraccion, setModoInteraccion] = useState('writingMode'); // 'writingMode' | 'voiceMode'
  const [initialLoading, setInitialLoading] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finishIntro = useCallback(() => setInitialLoading(false), []);
  const [settings, setSettings] = useSphereSettings();
  const stageRef = useRef(null);
  const starting = initialLoading && !alertaActiva;
  useEffect(() => {
    if (alertaActiva) finishIntro();
  }, [alertaActiva, finishIntro]);
  const [scrolledActiveId, setScrolledActiveId] = useState(null);

  const chatContainerRef = useRef(null);
  const messageRefs = useRef(new Map());
  const prevCountRef = useRef(mensajes.length);

  // Estado de actividad efectivo separado del modo de interacción
  const estadoActividad = useMemo(() => {
    if (estadoIA === 'thinking' || estadoIA === 'writing') return estadoIA;
    if (isSpeaking) return 'speaking';
    if (voiceStatus === 'listening') return 'listening';
    return 'ready';
  }, [estadoIA, isSpeaking, voiceStatus]);

  const mensajesUsuario = useMemo(
    () =>
      mensajes
        .map((m, idx) => ({ ...m, navId: getMessageNavId(m, idx) }))
        .filter((m) => m.emisor === 'usuario'),
    [mensajes]
  );

  const ultimoUsuarioId =
    mensajesUsuario.length > 0
      ? mensajesUsuario[mensajesUsuario.length - 1].navId
      : null;

  const activeMessageId = useMemo(() => {
    if (!ultimoUsuarioId) return null;
    const existe = mensajesUsuario.some((m) => m.navId === scrolledActiveId);
    return existe ? scrolledActiveId : ultimoUsuarioId;
  }, [mensajesUsuario, scrolledActiveId, ultimoUsuarioId]);

  const registerMessageRef = useCallback((id, el) => {
    if (el) {
      messageRefs.current.set(id, el);
    } else {
      messageRefs.current.delete(id);
    }
  }, []);

  // Scroll Spy sincronizado con el contenedor desplazable de mensajes
  const updateScrollSpy = useCallback(
    (isNearBottom) => {
      const container = chatContainerRef.current;
      if (!container || mensajesUsuario.length === 0) return;

      if (isNearBottom) {
        setScrolledActiveId(mensajesUsuario[mensajesUsuario.length - 1].navId);
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const umbralY = containerRect.top + container.clientHeight * 0.55;

      let activoId = mensajesUsuario[0].navId;
      for (const msg of mensajesUsuario) {
        const el = messageRefs.current.get(msg.navId);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= umbralY) {
          activoId = msg.navId;
        }
      }
      setScrolledActiveId(activoId);
    },
    [mensajesUsuario]
  );

  const {
    contentRef,
    showScrollButton,
    handleScroll,
    scrollToBottom,
    pauseAutoFollow,
  } = useAutoScroll({
    containerRef: chatContainerRef,
    onScrollSpy: updateScrollSpy,
  });

  // Al enviar un mensaje del usuario, reactivar seguimiento y bajar al final
  useEffect(() => {
    const hayNuevoMensaje = mensajes.length > prevCountRef.current;
    const ultimoMensaje = mensajes[mensajes.length - 1];
    if (hayNuevoMensaje && ultimoMensaje?.emisor === 'usuario') {
      scrollToBottom(false);
    }
    prevCountRef.current = mensajes.length;
  }, [mensajes, scrollToBottom]);

  const handleSelectMessage = useCallback(
    (id) => {
      const container = chatContainerRef.current;
      const el = messageRefs.current.get(id);
      if (!container || !el) return;

      pauseAutoFollow();

      const targetTop =
        container.scrollTop +
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top -
        70;

      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
      setScrolledActiveId(id);
    },
    [pauseAutoFollow]
  );

  const handleEnterVoiceMode = useCallback(async () => {
    setModoInteraccion('voiceMode');
    const started = await startVoice({
      currentDraft: input,
      onTranscriptReady: (combinedText) => {
        setInput(combinedText);
      },
      onExitVoice: () => {
        setModoInteraccion('writingMode');
      },
    });
    if (!started) {
      setModoInteraccion('writingMode');
    }
  }, [input, startVoice]);

  const handleExitVoiceMode = useCallback(() => {
    cancelVoice();
    setModoInteraccion('writingMode');
  }, [cancelVoice]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (
      !input.trim() ||
      estadoActividad === 'thinking' ||
      estadoActividad === 'writing'
    ) {
      return;
    }
    enviarMensaje(input);
    setInput('');
    setVoiceNotice('');
  };

  const handleClearChat = () => {
    cancelVoice();
    setModoInteraccion('writingMode');
    clearFiles();
    limpiarHistorial();
    setScrolledActiveId(null);
  };

  useEffect(() => {
    if (!starting && !alertaActiva && document.activeElement === document.body) {
      document.querySelector('.alice-command-form textarea, .alice-command-form input[type="text"]')?.focus({ preventScroll: true });
    }
  }, [starting, alertaActiva]);

  const combinedNotice = voiceNotice || attachmentNotice;

  return (
    <div className="alice-shell bg-background text-on-background font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
      <NeuralSphere
        estado={estadoActividad}
        audioLevelRef={audioLevelRef}
        stageRef={stageRef}
        settings={settings}
        starting={starting}
        finishIntro={finishIntro}
      />
      {starting && <InitialLoadingOverlay onLoadingComplete={finishIntro} />}
      <div className="alice-interface" inert={starting}>
        <Header
          settings={settings}
          onSettings={setSettings}
          onReplay={() => { handleExitVoiceMode(); setInitialLoading(true); }}
          telemetria={telemetria}
          conectadoLocal={conectadoLocal}
          mensajesCount={mensajes.length}
          onLimpiarHistorial={handleClearChat}
        />

        <main ref={stageRef} className="alice-stage">
          <NeuralCoreSection userName={telemetria.userName} />

          <ChatStream
            mensajes={mensajes}
            estadoIA={estadoIA}
            tiempoPensando={tiempoPensando}
            chatContainerRef={chatContainerRef}
            contentRef={contentRef}
            onFinalizarEscritura={finalizarEscritura}
            userName={telemetria.userName}
            registerMessageRef={registerMessageRef}
            onScroll={handleScroll}
            showScrollButton={showScrollButton}
            onScrollToBottom={() => scrollToBottom(true)}
          />

          <MessageNavigator
            mensajesUsuario={mensajesUsuario}
            activeMessageId={activeMessageId}
            onSelectMessage={handleSelectMessage}
          />
        </main>

        <PromptDock
          input={input}
          setInput={setInput}
          onEnviar={handleSubmit}
          estadoActividad={estadoActividad}
          modoInteraccion={modoInteraccion}
          onEnterVoiceMode={handleEnterVoiceMode}
          onExitVoiceMode={handleExitVoiceMode}
          voiceStatus={voiceStatus}
          transcriptPreview={transcriptPreview}
          onStopVoice={stopVoice}
          files={files}
          onAddFiles={addFiles}
          onRemoveFile={removeFile}
          noticeText={combinedNotice}
          registerCssTarget={registerCssTarget}
        />

      </div>
      <SecurityAlertModal
        alerta={alertaActiva}
        onResponder={responderAlerta}
      />
    </div>
  );
}
