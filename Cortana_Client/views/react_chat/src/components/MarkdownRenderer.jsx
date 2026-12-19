import { Fragment, memo } from 'react';
import CodeBlock from './CodeBlock';

/**
 * Renderiza formato Markdown inline: código en línea, negritas, cursivas, tachado y enlaces.
 */
function renderInline(text) {
  if (!text) return null;
  // No generar miles de nodos o buscar delimitadores en secuencias gigantes.
  if (text.length > 16384) return text;

  const inlineRegex =
    /(`[^`]+`|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g;

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = inlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inl-${match.index}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="px-1 py-0.5 mx-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-[12px] text-primary"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('***') && token.endsWith('***')) {
      parts.push(
        <strong key={key} className="font-semibold italic text-on-surface">
          {token.slice(3, -3)}
        </strong>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      parts.push(
        <strong key={key} className="font-semibold text-on-surface">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      parts.push(
        <em key={key} className="italic text-on-surface/90">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      parts.push(
        <del key={key} className="line-through text-on-surface-variant">
          {token.slice(2, -2)}
        </del>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = linkMatch[2].trim();
        const isSafeUrl =
          href.startsWith('http://') ||
          href.startsWith('https://') ||
          href.startsWith('/');
        parts.push(
          isSafeUrl ? (
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline decoration-primary/50 hover:decoration-primary transition-colors"
            >
              {linkMatch[1]}
            </a>
          ) : (
            <span key={key}>{linkMatch[1]}</span>
          )
        );
      } else {
        parts.push(token);
      }
    }

    lastIndex = inlineRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.map((p, idx) => <Fragment key={idx}>{p}</Fragment>);
}

function isTableSeparator(line) {
  const cells = parseTableRow(line);
  return cells.length >= 2 && cells.every(cell => /^:?-{2,}:?$/.test(cell));
}

function parseTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

/**
 * Parsea un texto Markdown en bloques estructurados.
 * Soporta bloques de código abiertos (durante streaming/typewriter) sin romperse.
 */
function parseMarkdownBlocks(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  const fence = /^\s*(`{3,})([^`]*)$/;
  const heading = /^(#{1,4})\s+(.+)$/;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 1. Bloque de código cercado ```lang
    const fenceMatch = line.match(fence);
    if (fenceMatch) {
      const language = fenceMatch[2].trim().split(/\s+/, 1)[0] || 'text';
      const codeLines = [];
      const width = fenceMatch[1].length;
      i++;
      while (i < lines.length) {
        const candidate = lines[i++]; 
        if (candidate.trim().length >= width && /^\s*`+\s*$/.test(candidate)) break;
        codeLines.push(candidate);
      }
      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
      });
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const headingMatch = line.match(heading);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    if (/^\s*[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !fence.test(lines[i]) &&
      !heading.test(lines[i]) &&
      !/^\s*([-*_])\1{2,}\s*$/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    // Toda vuelta debe consumir al menos una línea, incluso con Markdown parcial.
    if (paraLines.length === 0) paraLines.push(lines[i++]);
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
    }
  }

  return blocks;
}

const HEADING_STYLES = {
  1: 'font-headline text-[16px] leading-[24px] font-semibold text-primary mt-2 mb-1 tracking-[0.02em]',
  2: 'font-headline text-[15px] leading-[22px] font-semibold text-on-surface mt-2 mb-1 tracking-[0.02em]',
  3: 'font-headline text-[14px] leading-[20px] font-semibold text-on-surface mt-1.5 mb-0.5',
  4: 'font-headline text-[13px] leading-[18px] font-semibold text-secondary mt-1.5 mb-0.5',
};

function MarkdownRenderer({ content = '', isStreaming = false }) {
  // Evitar árboles DOM extremos sin recortar el texto del mensaje.
  if (content.length > 250000 || content.split('\n', 5001).length > 5000) {
    return <div className="whitespace-pre-wrap break-words text-[14px] leading-[22px]">{content}</div>;
  }
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="flex flex-col gap-3 font-body text-[14px] leading-[22px] text-on-surface min-w-0">
      {blocks.map((block, idx) => {
        const isLast = idx === blocks.length - 1;

        switch (block.type) {
          case 'heading': {
            const Tag = `h${block.level}`;
            return (
              <Tag key={idx} className={HEADING_STYLES[block.level]}>
                {renderInline(block.text)}
              </Tag>
            );
          }

          case 'paragraph':
            return (
              <p key={idx} className="whitespace-pre-wrap leading-[22px]">
                {renderInline(block.text)}
                {isStreaming && isLast && (
                  <span className="inline-block w-1.5 h-3.5 bg-primary ml-1 animate-pulse align-middle" />
                )}
              </p>
            );

          case 'ul':
            return (
              <ul
                key={idx}
                className="flex flex-col gap-1.5 pl-4 list-disc marker:text-primary font-body text-[14px] leading-[22px]"
              >
                {block.items.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol
                key={idx}
                className="flex flex-col gap-1.5 pl-4 list-decimal marker:text-primary font-body text-[14px] leading-[22px]"
              >
                {block.items.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ol>
            );

          case 'table':
            return (
              <div
                key={idx}
                className="my-1 overflow-x-auto rounded border border-outline-variant bg-surface-container-lowest"
              >
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant">
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3 py-2 font-headline font-semibold text-primary whitespace-nowrap"
                        >
                          {renderInline(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/60">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface-container-low/50">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-1.5 text-on-surface">
                            {renderInline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="border-l-2 border-primary pl-3 py-1 bg-surface-container-lowest/70 rounded-r text-on-surface-variant italic"
              >
                {renderInline(block.text)}
              </blockquote>
            );

          case 'hr':
            return <hr key={idx} className="my-2 border-t border-outline-variant/70" />;

          case 'code':
            return (
              <CodeBlock
                key={idx}
                language={block.language}
                code={block.code}
              />
            );

          default:
            return null;
        }
      })}
    </div>
  );
}

export default memo(MarkdownRenderer);
