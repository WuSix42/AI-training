import React, { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy, Maximize2 } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
  onImageClick?: (src: string, alt?: string) => void;
}

const CodeBlock: React.FC<React.HTMLAttributes<HTMLPreElement>> = ({ children, className, ...props }) => {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  let lang = "";
  if (React.isValidElement(children)) {
    const cls = (children.props as { className?: string }).className || "";
    const m = cls.match(/language-([a-zA-Z0-9_+-]+)/);
    if (m) lang = m[1];
  }

  const handleCopy = async () => {
    const text = preRef.current?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs text-zinc-400">
        <span className="font-mono uppercase tracking-wider">{lang || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "Скопировано" : "Копировать код"}</span>
        </button>
      </div>
      <pre
        ref={preRef}
        className={`overflow-x-auto p-3.5 text-xs sm:text-sm leading-relaxed ${className ?? ""}`}
        {...props}
      >
        {children}
      </pre>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = "",
  onImageClick,
}) => {
  return (
    <div className={`prose-ai text-sm sm:text-[15px] text-zinc-800 dark:text-zinc-200 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={{
          pre: (props) => <CodeBlock {...props} />,
          img: ({ src, alt, ...props }) => {
            const safeSrc = src ?? "";
            return (
              <span className="my-3 inline-block max-w-full">
                <button
                  type="button"
                  onClick={() => onImageClick?.(safeSrc, alt)}
                  className="group relative block overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white p-1.5 text-left transition hover:border-indigo-500/60"
                  title="Нажмите для увеличения"
                >
                  <img
                    src={safeSrc}
                    alt={alt ?? "Иллюстрация к задаче"}
                    loading="lazy"
                    className="max-h-80 w-auto max-w-full rounded object-contain"
                    {...props}
                  />
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-zinc-950/75 px-2 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
                    <Maximize2 className="h-3 w-3" /> Увеличить
                  </span>
                </button>
              </span>
            );
          },
          a: ({ href, children, ...props }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
