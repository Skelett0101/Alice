import { useRef, useState, useCallback, useEffect } from 'react';

const NEAR_BOTTOM_PX = 80;

function checkNearBottom(el) {
  if (!el) return true;
  return el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM_PX;
}

/**
 * Hook de Auto-Scroll inteligente estilo ChatGPT.
 * - Usa ResizeObserver sobre el contenedor interno de mensajes + requestAnimationFrame
 *   para seguir el crecimiento en tiempo real sin animaciones acumuladas.
 * - Suspende el seguimiento inmediatamente si el usuario sube manualmente.
 * - Reactiva el seguimiento cuando el usuario regresa al final (margen de 80px).
 */
export function useAutoScroll({ containerRef, onScrollSpy }) {
  const contentRef = useRef(null);
  const isAutoFollowRef = useRef(true);
  const isProgrammaticRef = useRef(false);
  const lastScrollTopRef = useRef(0);
  const rafRef = useRef(null);
  const onScrollSpyRef = useRef(onScrollSpy);

  const [showScrollButton, setShowScrollButton] = useState(false);

  useEffect(() => {
    onScrollSpyRef.current = onScrollSpy;
  }, [onScrollSpy]);

  const syncToBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const target = containerRef.current;
      if (!target || !isAutoFollowRef.current) return;

      isProgrammaticRef.current = true;
      target.scrollTop = target.scrollHeight - target.clientHeight;
      lastScrollTopRef.current = target.scrollTop;
      setShowScrollButton(false);

      if (onScrollSpyRef.current) {
        onScrollSpyRef.current(true);
      }
    });
  }, [containerRef]);

  const scrollToBottom = useCallback(
    (smooth = true) => {
      const el = containerRef.current;
      if (!el) return;

      isAutoFollowRef.current = true;
      setShowScrollButton(false);

      if (smooth) {
        el.scrollTo({
          top: el.scrollHeight,
          behavior: 'smooth',
        });
      } else {
        isProgrammaticRef.current = true;
        el.scrollTop = el.scrollHeight - el.clientHeight;
        lastScrollTopRef.current = el.scrollTop;
      }

      if (onScrollSpyRef.current) {
        onScrollSpyRef.current(true);
      }
    },
    [containerRef]
  );

  // Detectar inmediatamente intención del usuario de subir con rueda o gesto táctil
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e) => {
      if (e.deltaY < 0) {
        isAutoFollowRef.current = false;
      }
    };

    let touchStartY = null;
    const handleTouchStart = (e) => {
      if (e.touches && e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
      }
    };
    const handleTouchMove = (e) => {
      if (touchStartY !== null && e.touches && e.touches.length > 0) {
        // Dedo hacia abajo = desplazarse hacia arriba en el historial
        if (e.touches[0].clientY - touchStartY > 6) {
          isAutoFollowRef.current = false;
        }
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: true });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, [containerRef]);

  // Observar cambios de altura del contenido interno (texto, Markdown, tablas, código)
  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    const observer = new ResizeObserver(() => {
      if (isAutoFollowRef.current) {
        syncToBottom();
      } else {
        const containerEl = containerRef.current;
        if (containerEl) {
          setShowScrollButton(!checkNearBottom(containerEl));
        }
      }
    });

    observer.observe(contentEl);

    return () => {
      observer.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [containerRef, syncToBottom]);

  // Manejar evento scroll del contenedor
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    if (isProgrammaticRef.current) {
      isProgrammaticRef.current = false;
      lastScrollTopRef.current = el.scrollTop;
      return;
    }

    const nearBottom = checkNearBottom(el);

    if (el.scrollTop < lastScrollTopRef.current && !nearBottom) {
      isAutoFollowRef.current = false;
    } else if (nearBottom) {
      isAutoFollowRef.current = true;
    }

    lastScrollTopRef.current = el.scrollTop;
    setShowScrollButton(!nearBottom);

    if (onScrollSpyRef.current) {
      onScrollSpyRef.current(nearBottom);
    }
  }, [containerRef]);

  // Pausar seguimiento cuando el usuario navega a un mensaje específico desde MessageNavigator
  const pauseAutoFollow = useCallback(() => {
    isAutoFollowRef.current = false;
  }, []);

  return {
    contentRef,
    showScrollButton,
    handleScroll,
    scrollToBottom,
    pauseAutoFollow,
  };
}
