import katex from "katex";

// Hiển thị chuỗi có công thức trong $...$ (inline) hoặc $$...$$ (dòng riêng).
export function MathText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g).filter(Boolean);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        const display = part.startsWith("$$");
        const isMath = display || (part.startsWith("$") && part.endsWith("$") && part.length > 1);
        if (!isMath) return <span key={i}>{part}</span>;
        const tex = part.slice(display ? 2 : 1, display ? -2 : -1);
        const html = katex.renderToString(tex, { displayMode: display, throwOnError: false });
        return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </span>
  );
}
