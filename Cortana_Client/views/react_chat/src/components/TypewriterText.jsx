import { useState, useEffect, useRef } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

const INSTANT_LENGTH = 12000;
const MAX_DURATION = 8000;

export default function TypewriterText({
  text = '',
  active = false,
  onComplete,
  speed = 28,
}) {
  const [visible, setVisible] = useState(0);
  const onCompleteRef = useRef(onComplete);
  const animate = active && text.length > 0 && text.length < INSTANT_LENGTH;
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active) return;
    const instant = !animate || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const duration = instant ? 0 : Math.min(MAX_DURATION, text.length * speed / (text.length > 600 ? 2 : 1));
    const period = text.length > 1500 ? 80 : 32;
    const start = performance.now();
    let timer;
    function tick() {
      const elapsed = performance.now() - start;
      if (elapsed >= duration) {
        setVisible(text.length);
        onCompleteRef.current?.();
        return;
      }
      let end = Math.floor(text.length * elapsed / duration);
      if (end && /[\uD800-\uDBFF]/.test(text[end - 1])) end++;
      setVisible(end);
      timer = setTimeout(tick, period);
    }
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [active, animate, text, speed]);

  const typing = animate && visible < text.length;
  return <MarkdownRenderer content={typing ? text.slice(0, visible) : text} isStreaming={typing} />;
}
