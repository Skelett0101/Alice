import { memo, useState, useMemo } from 'react';

const EXTENSION_POR_LENGUAJE = {
  bash: 'sh',
  sh: 'sh',
  zsh: 'sh',
  shell: 'sh',
  powershell: 'ps1',
  ps1: 'ps1',
  python: 'py',
  py: 'py',
  javascript: 'js',
  js: 'js',
  jsx: 'jsx',
  typescript: 'ts',
  ts: 'ts',
  tsx: 'tsx',
  json: 'json',
  html: 'html',
  css: 'css',
  sql: 'sql',
  yaml: 'yml',
  yml: 'yml',
  markdown: 'md',
  md: 'md',
};

const KEYWORDS_REGEX =
  /\b(async|await|def|class|return|import|from|as|if|elif|else|for|while|try|except|finally|with|in|not|and|or|True|False|None|const|let|var|function|export|default|switch|case|break|continue|new|this|typeof|interface|type|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|JOIN|ON|GROUP|BY|ORDER|LIMIT|sudo|apt|git|npm|pnpm|yarn|pip|pip3|python|python3|cd|ls|mkdir|rm|cp|mv|cat|echo|grep|curl|ssh|ufw|systemctl|docker)\b/;

/**
 * Tokeniza una línea de código para resaltado de sintaxis seguro sin dangerouslySetInnerHTML.
 */
function tokenizeLine(line) {
  const tokens = [];
  const tokenRegex =
    /(#.*$|\/\/.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(--?[a-zA-Z0-9_-]+)|(\$[a-zA-Z_][a-zA-Z0-9_]*|\b\d+(?:\.\d+)?\b)|([a-zA-Z_][a-zA-Z0-9_]*)/g;

  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        type: 'plain',
        text: line.slice(lastIndex, match.index),
      });
    }

    const [full, comment, str, flag, numOrVar, word] = match;

    if (comment) {
      tokens.push({ type: 'comment', text: full });
    } else if (str) {
      tokens.push({ type: 'string', text: full });
    } else if (flag) {
      tokens.push({ type: 'flag', text: full });
    } else if (numOrVar) {
      tokens.push({
        type: numOrVar.startsWith('$') ? 'variable' : 'number',
        text: full,
      });
    } else if (word) {
      if (KEYWORDS_REGEX.test(word)) {
        tokens.push({ type: 'keyword', text: full });
      } else {
        tokens.push({ type: 'plain', text: full });
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'plain', text: line.slice(lastIndex) });
  }

  return tokens;
}

const TOKEN_CLASSES = {
  comment: 'text-[#5D7075] italic',
  string: 'text-[#9DCEDC]',
  flag: 'text-[#FFC797]',
  variable: 'text-[#66E2FF]',
  number: 'text-[#FFC797]',
  keyword: 'text-[#66E2FF] font-medium',
  plain: 'text-[#DDE4E6]',
};

function CodeBlock({
  filename,
  language = 'text',
  code = '',
}) {
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'error'
  const [descargado, setDescargado] = useState(false);

  const cleanCode = code.replace(/\n$/, '');
  const langLabel = (language || 'text').toLowerCase();

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API no disponible');
      }
      await navigator.clipboard.writeText(cleanCode);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    setTimeout(() => setCopyState('idle'), 1600);
  };

  const handleDownload = () => {
    const ext = EXTENSION_POR_LENGUAJE[langLabel] || 'txt';
    const downloadName = filename || `alice_snippet.${ext}`;
    const url = URL.createObjectURL(
      new Blob([cleanCode], { type: 'text/plain;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDescargado(true);
    setTimeout(() => setDescargado(false), 1600);
  };

  const tokenizedLines = useMemo(() => {
    // Copiar y descargar siguen usando el código completo.
    if (cleanCode.length > 12000) return null;
    return cleanCode.split('\n').map(line => line.length > 1500
      ? [{ type: 'plain', text: line }]
      : tokenizeLine(line));
  }, [cleanCode]);

  const copyLabel =
    copyState === 'copied'
      ? 'Copiado'
      : copyState === 'error'
      ? 'No se pudo copiar'
      : 'Copiar';

  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden my-2">
      <header className="flex items-center justify-between px-3 py-2 bg-surface-container-low border-b border-outline-variant">
        <span className="font-mono text-[12px] leading-[16px] text-on-surface-variant truncate">
          {filename ? `${langLabel} • ${filename}` : langLabel}
        </span>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-on-surface-variant hover:text-primary font-label text-[12px] leading-[16px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {copyState === 'copied' ? 'check' : 'content_copy'}
            </span>
            <span className={copyState === 'copied' ? 'text-primary' : ''}>
              {copyLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 text-on-surface-variant hover:text-primary font-label text-[12px] leading-[16px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {descargado ? 'download_done' : 'download'}
            </span>
            <span className={descargado ? 'text-primary' : ''}>
              {descargado ? 'Listo' : 'Descargar'}
            </span>
          </button>
        </div>
      </header>

      <div className="p-3">
        <pre className="font-mono text-[13px] leading-[20px] overflow-x-auto m-0">
          <code>
            {tokenizedLines === null ? cleanCode : tokenizedLines.map((tokens, idx) => (
              <div key={idx} className="whitespace-pre">
                {tokens.length === 0 ? (
                  '\u00A0'
                ) : (
                  tokens.map((tok, tIdx) => (
                    <span key={tIdx} className={TOKEN_CLASSES[tok.type]}>
                      {tok.text}
                    </span>
                  ))
                )}
              </div>
            ))}
          </code>
        </pre>
      </div>
    </article>
  );
}

export default memo(CodeBlock);
