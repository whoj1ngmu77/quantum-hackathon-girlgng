import katex from "katex";
import "katex/dist/katex.min.css";

interface MathBlockProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathBlock({ latex, displayMode = true, className = "" }: MathBlockProps) {
  let html = "";
  try {
    html = katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    html = latex;
  }

  return (
    <div
      className={displayMode ? `math-box ${className}` : className}
      aria-label={`Mathematical formula: ${latex}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
