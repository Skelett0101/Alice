import { useEffect, useState } from 'react';
import { defaults } from '../utils/particleEngine';

const spacingKey = 'alice.particleSpacing';
const colorsKey = 'alice.particleColors';
export const initialSettings = { gap: 56, colors: defaults };

function readSettings() {
  try {
    const gap = Number(localStorage.getItem(spacingKey) ?? 56);
    const colors = JSON.parse(localStorage.getItem(colorsKey));
    return {
      gap: Number.isInteger(gap) && gap >= 0 && gap <= 100 ? gap : 56,
      colors: defaults.map((fallback, i) => {
        const color = colors?.[i];
        return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : fallback;
      }),
    };
  } catch {
    return initialSettings;
  }
}

export function useSphereSettings() {
  const [settings, setSettings] = useState(readSettings);
  useEffect(() => {
    try {
      localStorage.setItem(spacingKey, String(settings.gap));
      localStorage.setItem(colorsKey, JSON.stringify(settings.colors));
    } catch {
      // Con almacenamiento bloqueado, los ajustes duran hasta cerrar la ventana.
    }
  }, [settings]);
  return [settings, setSettings];
}
