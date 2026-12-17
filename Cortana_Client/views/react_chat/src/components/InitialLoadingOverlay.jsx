import { useEffect } from 'react';

export default function InitialLoadingOverlay({ onLoadingComplete }) {
  useEffect(() => {
    function skip(e) {
      if (e.key === 'Escape') onLoadingComplete();
    }
    document.addEventListener('keydown', skip);
    return () => document.removeEventListener('keydown', skip);
  }, [onLoadingComplete]);

  return <button type="button" className="alice-skip" onClick={onLoadingComplete}>Omitir inicio</button>;
}
