import { useState, useEffect, useRef } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

export default function TypewriterText({
  text = '',
  active = false,
  onComplete,
  speed = 28,
}) {
  const [displayedText, setDisplayedText] = useState(active ? '' : text);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active) return;

    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        const step = text.length > 600 ? 2 : 1;
        i = Math.min(text.length, i + step);
        setDisplayedText(text.slice(0, i));
      } else {
        clearInterval(interval);
        if (onCompleteRef.current) onCompleteRef.current();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, active, speed]);

  if (!active) {
    return <MarkdownRenderer content={text} isStreaming={false} />;
  }

  return <MarkdownRenderer content={displayedText} isStreaming={true} />;
}
