import { useRef, useState, useCallback, useEffect } from 'react';

/**
 * Analiza niveles de audio en tiempo real usando Web Audio API (AnalyserNode)
 * sin provocar re-renders de React en cada frame.
 * Actualiza `audioLevelRef.current` (0..1) y la variable CSS `--alice-audio-level`.
 */
export function useAudioAnalyzer() {
  const audioLevelRef = useRef(0);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const micStreamRef = useRef(null);
  const micSourceRef = useRef(null);
  const outputSourceRef = useRef(null);
  const connectedElementsRef = useRef(new WeakMap());
  const rafRef = useRef(null);
  const cssTargetsRef = useRef(new Set());

  const setCssLevel = useCallback((val) => {
    const formatted = val.toFixed(3);
    cssTargetsRef.current.forEach((el) => {
      if (el) el.style.setProperty('--alice-audio-level', formatted);
    });
  }, []);

  const registerCssTarget = useCallback((el) => {
    if (el) {
      cssTargetsRef.current.add(el);
      el.style.setProperty(
        '--alice-audio-level',
        audioLevelRef.current.toFixed(3)
      );
    }
    return () => {
      if (el) cssTargetsRef.current.delete(el);
    };
  }, []);

  const ensureAudioContext = useCallback(async () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    if (!analyserRef.current) {
      const analyser = audioCtxRef.current.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      analyserRef.current = analyser;
    }
    return audioCtxRef.current;
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const tick = () => {
      analyser.getByteTimeDomainData(dataArray);
      let sumSquares = 0;
      for (let i = 0; i < bufferLength; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / bufferLength);
      const amplified = Math.min(1, rms * 3.8);
      // Suavizado exponencial
      const smoothed = audioLevelRef.current * 0.65 + amplified * 0.35;
      audioLevelRef.current = smoothed;
      setCssLevel(smoothed);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [setCssLevel]);

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioLevelRef.current = 0;
    setCssLevel(0);
  }, [setCssLevel]);

  const startMicAnalyzer = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, error: 'audio-unsupported' };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const ctx = await ensureAudioContext();
      if (!ctx || !analyserRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return { ok: false, error: 'audio-context-failed' };
      }

      micStreamRef.current = stream;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      micSourceRef.current = source;

      setIsMicActive(true);
      startLoop();
      return { ok: true };
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return { ok: false, error: 'not-allowed' };
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return { ok: false, error: 'audio-capture' };
      }
      return { ok: false, error: 'unknown' };
    }
  }, [ensureAudioContext, startLoop]);

  const stopMicAnalyzer = useCallback(() => {
    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {
        // Ignorar si ya estaba desconectado
      }
      micSourceRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    setIsMicActive(false);
    if (!outputSourceRef.current) {
      stopLoop();
    }
  }, [stopLoop]);

  /**
   * Conecta un elemento <audio> para modular la interfaz mientras ALICE habla.
   * No simula reproducción; solo analiza audio real cuando exista.
   */
  const attachOutputAudio = useCallback(
    async (audioEl) => {
      if (!audioEl) return;
      const ctx = await ensureAudioContext();
      if (!ctx || !analyserRef.current) return;

      let source = connectedElementsRef.current.get(audioEl);
      if (!source) {
        source = ctx.createMediaElementSource(audioEl);
        connectedElementsRef.current.set(audioEl, source);
      }

      source.connect(analyserRef.current);
      analyserRef.current.connect(ctx.destination);
      outputSourceRef.current = source;
      setIsSpeaking(true);
      startLoop();
    },
    [ensureAudioContext, startLoop]
  );

  const detachOutputAudio = useCallback(() => {
    if (outputSourceRef.current && analyserRef.current) {
      try {
        outputSourceRef.current.disconnect(analyserRef.current);
      } catch {
        // Ignorar
      }
      outputSourceRef.current = null;
    }
    setIsSpeaking(false);
    if (!micStreamRef.current) {
      stopLoop();
    }
  }, [stopLoop]);

  useEffect(() => {
    return () => {
      stopMicAnalyzer();
      detachOutputAudio();
      stopLoop();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopMicAnalyzer, detachOutputAudio, stopLoop]);

  return {
    audioLevelRef,
    isMicActive,
    isSpeaking,
    registerCssTarget,
    startMicAnalyzer,
    stopMicAnalyzer,
    attachOutputAudio,
    detachOutputAudio,
  };
}
