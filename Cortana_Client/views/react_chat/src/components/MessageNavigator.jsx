import { useState } from 'react';

export default function MessageNavigator({
  mensajesUsuario = [],
  activeMessageId,
  onSelectMessage,
}) {
  const [abiertoTactil, setAbiertoTactil] = useState(false);

  if (mensajesUsuario.length === 0) return null;

  return (
    <nav
      className={`alice-message-nav ${abiertoTactil ? 'is-open' : ''}`}
      aria-label="Navegador de mensajes"
      onMouseLeave={() => setAbiertoTactil(false)}
    >
      {mensajesUsuario.map((msg) => {
        const id = msg.navId;
        const esActivo = activeMessageId === id;
        const texto = msg.texto || '';

        return (
          <button
            key={id}
            type="button"
            title={texto}
            aria-label={texto}
            className={`alice-message-nav-btn ${esActivo ? 'active' : ''}`}
            onClick={() => {
              onSelectMessage(id);
              setAbiertoTactil((prev) => !prev);
            }}
          >
            <span>{texto}</span>
            <i aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  );
}
