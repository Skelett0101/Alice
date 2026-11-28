import { useState, useEffect, useRef, useCallback } from 'react';

const STORAGE_KEY = 'alice_chat_history_clean_v3';

function obtenerHoraActual() {
  const now = new Date();
  return (
    String(now.getHours()).padStart(2, '0') +
    ':' +
    String(now.getMinutes()).padStart(2, '0') +
    ':' +
    String(now.getSeconds()).padStart(2, '0')
  );
}

export function useAliceBridge(url = 'ws://127.0.0.1:8000') {
  // Estado de conexión del socket local con ui_bridge.py
  const [conectadoLocal, setConectadoLocal] = useState(false);

  // Datos de conexión y telemetría recibidos directamente desde los controladores en Python
  const [telemetria, setTelemetria] = useState({
    servidorDebian: 'Cargando...',
    debianConectado: false,
    uiHost: '127.0.0.1',
    uiPort: 8000,
    version: 'v9.0',
    controladores: {
      router: 'iniciando',
      seguridad: 'iniciando',
      ws_client: 'iniciando',
      ui_bridge: 'conectando',
    },
  });

  // Historial limpio por defecto
  const [mensajes, setMensajes] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  });

  // Estados del núcleo: 'forming' | 'ready' | 'thinking' | 'writing'
  const [estadoIA, setEstadoIA] = useState('ready');
  const [tiempoPensando, setTiempoPensando] = useState(0);
  const [alertaActiva, setAlertaActiva] = useState(null);

  const wsRef = useRef(null);
  const cronometroRef = useRef(null);
  const inicioPensamientoRef = useRef(null);

  // Persistir mensajes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mensajes));
    } catch (e) {
      console.error('Error guardando historial:', e);
    }
  }, [mensajes]);

  // Cronómetro mientras piensa
  const iniciarPensamiento = useCallback(() => {
    if (cronometroRef.current) clearInterval(cronometroRef.current);
    inicioPensamientoRef.current = Date.now();
    setTiempoPensando(0);
    setEstadoIA('thinking');

    cronometroRef.current = setInterval(() => {
      const transcurrido = (Date.now() - inicioPensamientoRef.current) / 1000;
      setTiempoPensando(transcurrido);
    }, 100);
  }, []);

  const detenerPensamiento = useCallback(() => {
    if (cronometroRef.current) {
      clearInterval(cronometroRef.current);
      cronometroRef.current = null;
    }

    const duracion = inicioPensamientoRef.current
      ? ((Date.now() - inicioPensamientoRef.current) / 1000).toFixed(1)
      : '1.2';

    setEstadoIA('writing');
    return duracion;
  }, []);

  const finalizarEscritura = useCallback((msgId) => {
    setEstadoIA('ready');
    if (msgId) {
      setMensajes((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, animarTypewriter: false } : m))
      );
    }
  }, []);

  // WebSocket loop hacia ui_bridge.py
  useEffect(() => {
    let activo = true;
    let timerReconexion;

    const conectar = () => {
      if (!activo) return;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!activo) return;
        setConectadoLocal(true);
        // Solicitar estado a los controladores
        ws.send(JSON.stringify({ tipo: 'solicitar_estado' }));
      };

      ws.onmessage = (event) => {
        if (!activo) return;
        try {
          const data = JSON.parse(event.data);
          const tipo = data.tipo;

          // 1. Recibir datos de conexión directos de los controladores en Python
          if (tipo === 'estado_conexion') {
            const d = data.datos || {};
            setTelemetria({
              servidorDebian: d.servidor_debian || 'Desconocido',
              debianConectado: Boolean(d.debian_conectado),
              uiHost: d.ui_host || '127.0.0.1',
              uiPort: d.ui_port || 8000,
              version: d.version || 'v9.0',
              controladores: d.controladores || {},
            });
          } else if (tipo === 'alerta') {
            // Alerta de seguridad (US17)
            setAlertaActiva(data);
          } else if (tipo === 'respuesta' || data.texto) {
            // Respuesta de la IA
            const duracion = detenerPensamiento();

            let textoLimpio = data.texto || '';
            let codigoExtraido = data.codigo || null;

            const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/;
            const match = textoLimpio.match(codeBlockRegex);
            if (match) {
              const lang = match[1] || 'bash';
              const codeBody = match[2];
              textoLimpio = textoLimpio.replace(codeBlockRegex, '').trim();
              codigoExtraido = {
                filename: `alice_${lang}_script.${lang === 'python' ? 'py' : 'sh'}`,
                language: lang,
                code: codeBody,
              };
            }

            setMensajes((prev) => [
              ...prev,
              {
                id: 'msg-' + Date.now(),
                emisor: 'alice',
                texto: textoLimpio,
                hora: obtenerHoraActual(),
                tiempoRespuesta: `${duracion}s`,
                codigo: codigoExtraido,
                animarTypewriter: true,
                timestamp: Date.now(),
              },
            ]);
          }
        } catch (err) {
          console.error('[UI Bridge] Error procesando paquete:', err);
        }
      };

      ws.onclose = () => {
        if (!activo) return;
        setConectadoLocal(false);
        setTelemetria((prev) => ({
          ...prev,
          debianConectado: false,
          controladores: { ...prev.controladores, ui_bridge: 'desconectado' },
        }));
        timerReconexion = setTimeout(conectar, 2500);
      };
    };

    conectar();

    return () => {
      activo = false;
      clearTimeout(timerReconexion);
      if (cronometroRef.current) clearInterval(cronometroRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [url, detenerPensamiento]);

  const enviarMensaje = useCallback(
    (texto) => {
      if (!texto.trim()) return;

      iniciarPensamiento();

      const horaEnvio = obtenerHoraActual();
      setMensajes((prev) => [
        ...prev,
        {
          id: 'user-' + Date.now(),
          emisor: 'usuario',
          texto,
          hora: horaEnvio,
          timestamp: Date.now(),
        },
      ]);

      const estaConectado = wsRef.current?.readyState === WebSocket.OPEN;

      if (estaConectado) {
        // Enviar al controlador router.py a través de ui_bridge
        const payload = {
          tipo: 'mensaje_usuario',
          texto,
          timestamp: Math.floor(Date.now() / 1000),
        };
        wsRef.current.send(JSON.stringify(payload));
      } else {
        // Modo fallback simulado si el socket de python no está corriendo
        setTimeout(() => {
          const duracion = detenerPensamiento();
          setMensajes((prev) => [
            ...prev,
            {
              id: 'alice-' + Date.now(),
              emisor: 'alice',
              texto: `Recibido: "${texto}". [Controlador Offline]: Los controladores locales de Python no están corriendo en ${url}. Ejecuta 'python main.py' para enlace real.`,
              hora: obtenerHoraActual(),
              tiempoRespuesta: `${duracion}s`,
              animarTypewriter: true,
              timestamp: Date.now(),
            },
          ]);
        }, 1400);
      }
    },
    [url, iniciarPensamiento, detenerPensamiento]
  );

  const responderAlerta = useCallback((id, aceptar) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ tipo: 'confirmacion', id, aceptar }));
    }
    setAlertaActiva(null);
  }, []);

  const limpiarHistorial = useCallback(() => {
    setMensajes([]);
    localStorage.removeItem(STORAGE_KEY);
    setEstadoIA('ready');
  }, []);

  return {
    conectadoLocal,
    telemetria,
    mensajes,
    estadoIA,
    setEstadoIA,
    tiempoPensando,
    alertaActiva,
    enviarMensaje,
    responderAlerta,
    limpiarHistorial,
    finalizarEscritura,
  };
}
