import React, { useMemo } from "react";
import katex from "katex";

interface InlineMathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { type: "text"; value: string }
  | { type: "math"; value: string; display: boolean }
  | { type: "code"; value: string };

const TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\n])+\$|`[^`]+`)/g;

function tokenizeInline(text: string): Segment[] {
  if (!text || (!text.includes("$") && !text.includes("`"))) {
    return [{ type: "text", value: text }];
  }
  const out: Segment[] = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("$$") && raw.endsWith("$$") && raw.length > 4) {
      out.push({ type: "math", value: raw.slice(2, -2).trim(), display: true });
    } else if (raw.startsWith("$") && raw.endsWith("$") && raw.length > 2) {
      out.push({ type: "math", value: raw.slice(1, -1).trim(), display: false });
    } else if (raw.startsWith("`") && raw.endsWith("`") && raw.length >= 2) {
      out.push({ type: "code", value: raw.slice(1, -1) });
    } else {
      out.push({ type: "text", value: raw });
    }
    lastIndex = match.index + raw.length;
  }
  if (lastIndex < text.length) {
    out.push({ type: "text", value: text.slice(lastIndex) });
  }
  return out;
}

export const InlineMathText: React.FC<InlineMathTextProps> = React.memo(({ text, className }) => {
  const segments = useMemo(() => tokenizeInline(text), [text]);

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === "text") {
          return <React.Fragment key={i}>{seg.value}</React.Fragment>;
        }
        if (seg.type === "code") {
          return (
            <code
              key={i}
              className="mx-0.5 rounded bg-zinc-500/15 px-1 py-0.5 font-mono text-[0.88em]"
            >
              {seg.value}
            </code>
          );
        }
        const html = katex.renderToString(seg.value, {
          throwOnError: false,
          displayMode: false,
          strict: false,
        });
        return (
          <span
            key={i}
            className="inline-block align-baseline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
});

InlineMathText.displayName = "InlineMathText";

