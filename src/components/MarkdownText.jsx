import React from "react";

/**
 * Parses inline markdown tokens (code, links, bold, italic, bare URLs)
 * into React elements without using dangerouslySetInnerHTML.
 */
function renderInline(text, isUser = false) {
  if (!text) return null;

  const tokenRegex =
    /(`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|(?<!\*)\*[^*\n]+\*(?!\*)|https?:\/\/[^\s<]+[^<.,:;"')\]\s])/g;

  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];

    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className={`px-1.5 py-0.5 rounded font-mono text-xs ${
            isUser
              ? "bg-indigo-700/70 text-white"
              : "bg-gray-100 text-indigo-700 border border-gray-200/70"
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (linkMatch) {
        parts.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline break-all ${
              isUser
                ? "text-indigo-100 hover:text-white"
                : "text-indigo-600 hover:text-indigo-800"
            }`}
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    } else if (token.startsWith("***") && token.endsWith("***")) {
      parts.push(
        <strong key={key++} className="font-semibold italic">
          {token.slice(3, -3)}
        </strong>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      parts.push(
        <strong
          key={key++}
          className={`font-semibold ${isUser ? "text-white" : "text-gray-900"}`}
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      parts.push(
        <a
          key={key++}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline break-all ${
            isUser
              ? "text-indigo-100 hover:text-white"
              : "text-indigo-600 hover:text-indigo-800"
          }`}
        >
          {token}
        </a>
      );
    } else {
      parts.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

/**
 * Renders block-level markdown (code blocks, headings, lists, blockquotes, paragraphs).
 */
function renderBlocks(text, isUser = false) {
  const lines = text.split("\n");
  const elements = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const sizeClass =
        level === 1 ? "text-base font-bold" : level === 2 ? "text-sm font-bold" : "text-sm font-semibold";
      elements.push(
        <div
          key={key++}
          className={`${sizeClass} ${isUser ? "text-white" : "text-gray-900"} mt-1.5 mb-1`}
        >
          {renderInline(headingMatch[2], isUser)}
        </div>
      );
      i++;
      continue;
    }

    // Unordered list (- item, * item, • item)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      elements.push(
        <ul key={key++} className="list-disc pl-4 space-y-1 my-1.5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, isUser)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. item)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      elements.push(
        <ol key={key++} className="list-decimal pl-4 space-y-1 my-1.5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, isUser)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blockquote (> text)
    if (/^>\s+/.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s*/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ""));
        i++;
      }
      elements.push(
        <blockquote
          key={key++}
          className={`border-l-2 pl-2.5 my-1.5 italic ${
            isUser
              ? "border-indigo-300 text-indigo-100"
              : "border-indigo-300 text-gray-600"
          }`}
        >
          {quoteLines.map((qLine, idx) => (
            <div key={idx}>{renderInline(qLine, isUser)}</div>
          ))}
        </blockquote>
      );
      continue;
    }

    // Regular paragraph (group consecutive non-empty, non-block lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3}\s+|[-*•]\s+|\d+\.\s+|>\s+)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    elements.push(
      <p key={key++} className="leading-relaxed">
        {paraLines.map((pLine, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(pLine, isUser)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return elements;
}

export default function MarkdownText({ content, isUser = false }) {
  if (!content) return null;

  // Split by fenced code blocks (```lang\n...\n```)
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-1.5 break-words">
      {segments.map((segment, index) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const code =
            firstNewline !== -1 ? inner.slice(firstNewline + 1) : inner;

          return (
            <pre
              key={index}
              className={`p-2.5 rounded-lg font-mono text-xs overflow-x-auto my-1.5 ${
                isUser
                  ? "bg-indigo-700/80 text-white"
                  : "bg-gray-900 text-gray-100"
              }`}
            >
              <code>{code.trimEnd()}</code>
            </pre>
          );
        }

        return (
          <React.Fragment key={index}>
            {renderBlocks(segment, isUser)}
          </React.Fragment>
        );
      })}
    </div>
  );
}
