import { useState, useRef, useCallback, useEffect } from 'react';

const ERROR_MESSAGES = {
  'not-allowed': 'Permite el acceso al micrófono para dictar.',
  network: 'Servicio de dictado sin conexión.',
  'no-speech': 'No detecté voz. Intenta de nuevo.',
  'audio-capture': 'No se encontró un micrófono.',
  aborted: '',
};

/**
 * Reconocimiento de voz en español de México (es-MX) integrado con Web Audio API.
 * Solo marca el estado como 'listening' cuando el micrófono está realmente activo.
 */
export function useVoiceRecognition({
  startMicAnalyzer,
  stopMicAnalyzer,
  isSpeaking = false,
}) {
  const [voiceStatus, setVoiceStatus] = useState('idle'); // 'idle' | 'preparing' | 'listening' | 'transcribing'
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [voiceNotice, setVoiceNotice] = useState('');

  const recognitionRef = useRef(null);
  const draftRef = useRef('');
  const finalWordsRef = useRef('');
  const endingRef = useRef(false);
  const onCompleteCallbackRef = useRef(null);
  const onExitCallbackRef = useRef(null);

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const cleanupResources = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // Ignorar
      }
    }
    stopMicAnalyzer();
    setVoiceStatus('idle');
  }, [stopMicAnalyzer]);

  const cancelVoice = useCallback(() => {
    endingRef.current = true;
    cleanupResources();
    setTranscriptPreview('');
    setVoiceNotice('');
    if (onExitCallbackRef.current) onExitCallbackRef.current();
  }, [cleanupResources]);

  const stopVoice = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) {
      cancelVoice();
      return;
    }
    setVoiceStatus('transcribing');
    try {
      rec.stop();
    } catch {
      cancelVoice();
    }
  }, [cancelVoice]);

  const startVoice = useCallback(
    async ({ currentDraft = '', onTranscriptReady, onExitVoice }) => {
      if (isSpeaking) {
        setVoiceNotice('Espera a que Alice termine de hablar para dictar.');
        return false;
      }

      const SpeechRec =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (!SpeechRec) {
        setVoiceNotice(
          'Dictado no disponible aquí. Prueba en Chrome o Edge.'
        );
        return false;
      }

      onCompleteCallbackRef.current = onTranscriptReady;
      onExitCallbackRef.current = onExitVoice;
      draftRef.current = currentDraft;
      finalWordsRef.current = '';
      endingRef.current = false;

      setVoiceStatus('preparing');
      setTranscriptPreview('');
      setVoiceNotice('Preparando micrófono…');

      // 1. Iniciar analizador de audio real primero para verificar permisos de hardware
      const micResult = await startMicAnalyzer();
      if (!micResult.ok) {
        setVoiceStatus('idle');
        setVoiceNotice(
          ERROR_MESSAGES[micResult.error] ||
            'No se pudo acceder al micrófono.'
        );
        return false;
      }

      try {
        const rec = new SpeechRec();
        recognitionRef.current = rec;
        rec.lang = 'es-MX';
        rec.interimResults = true;
        rec.continuous = false;

        rec.onstart = () => {
          if (recognitionRef.current !== rec) return;
          setVoiceStatus('listening');
          setVoiceNotice('Escribe o pulsa Esc para cancelar y conservar tu borrador.');
        };

        rec.onresult = (event) => {
          if (recognitionRef.current !== rec) return;
          const results = Array.from(event.results);
          const finals = results
            .filter((r) => r.isFinal)
            .map((r) => r[0].transcript)
            .join(' ')
            .trim();
          const fullPreview = results
            .map((r) => r[0].transcript)
            .join(' ')
            .trim();

          finalWordsRef.current = finals || fullPreview;
          setTranscriptPreview(fullPreview);
        };

        rec.onerror = (event) => {
          if (recognitionRef.current !== rec) return;
          endingRef.current = true;
          cleanupResources();
          const msg =
            ERROR_MESSAGES[event.error] ??
            'Dictado no disponible. Puedes escribir.';
          setVoiceNotice(msg);
          if (onExitCallbackRef.current) onExitCallbackRef.current();
        };

        rec.onend = () => {
          if (endingRef.current || recognitionRef.current !== rec) return;
          cleanupResources();

          const spoken = finalWordsRef.current.trim();
          const combined = [draftRef.current.trim(), spoken]
            .filter(Boolean)
            .join(' ');

          if (onCompleteCallbackRef.current && spoken) {
            onCompleteCallbackRef.current(combined);
          } else if (!spoken) {
            setVoiceNotice('Sin transcripción. Puedes volver a dictar.');
          }
          setTranscriptPreview('');
          if (onExitCallbackRef.current) onExitCallbackRef.current();
        };

        rec.start();
        return true;
      } catch {
        cleanupResources();
        setVoiceNotice('No se pudo iniciar el dictado.');
        if (onExitCallbackRef.current) onExitCallbackRef.current();
        return false;
      }
    },
    [isSpeaking, startMicAnalyzer, cleanupResources]
  );

  // Evitar que la reproducción de voz de ALICE reactive el dictado
  useEffect(() => {
    if (isSpeaking && recognitionRef.current) {
      cancelVoice();
    }
  }, [isSpeaking, cancelVoice]);

  // Liberar micrófono si la pestaña se oculta o el componente se desmonta
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && recognitionRef.current) {
        cancelVoice();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      cleanupResources();
    };
  }, [cancelVoice, cleanupResources]);

  return {
    isSupported,
    voiceStatus,
    transcriptPreview,
    voiceNotice,
    setVoiceNotice,
    startVoice,
    stopVoice,
    cancelVoice,
  };
}
