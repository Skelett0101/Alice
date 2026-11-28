import { useState, useEffect } from 'react';

export default function TypewriterText({
  text = '',
  active = false,
  onComplete,
  speed = 18,
}) {
  const [displayedText, setDisplayedText] = useState(active ? '' : text);
  const [isTyping, setIsTyping] = useState(active);

  useEffect(() => {
    if (!active) {
      setDisplayedText(text);
      setIsTyping(false);
      return;
    }

    setDisplayedText('');
    setIsTyping(true);
    let i = 0;

    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayedText(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
        setIsTyping(false);
        if (onComplete) onComplete();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, active, speed, onComplete]);

  return (
    <span>
      {displayedText}
      {isTyping && (
        <span className="inline-block w-1.5 h-3.5 bg-[#00F0FF] ml-1 animate-pulse align-middle" />
      )}
    </span>
  );
}
