'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function MessageBoxChat(props: { output: string }) {
  const { output } = props;
  
  if (!output) return null;
  
  // Normalize markdown content to ensure proper parsing
  // Fix common issues with streaming markdown
  const normalizedOutput = output
    // Ensure numbered lists have proper line breaks before them
    .replace(/([^\n])(\d+\.\s)/g, '$1\n$2')
    // Ensure bold markers are preserved
    .replace(/\*\*([^*]+)\*\*/g, '**$1**')
    // Normalize multiple line breaks
    .replace(/\n{3,}/g, '\n\n')
    // Ensure proper spacing around headings
    .replace(/([^\n])(#{1,6}\s)/g, '$1\n\n$2')
    .trim();
  
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Headings - estilo ChatGPT/Gemini
        h1: ({ node, ...props }) => (
          <h1 className="text-2xl font-bold mb-4 mt-6 text-zinc-900 dark:text-white border-b border-zinc-200 dark:border-zinc-800 pb-2 first:mt-0" {...props} />
        ),
        h2: ({ node, ...props }) => (
          <h2 className="text-xl font-semibold mb-3 mt-5 text-zinc-800 dark:text-zinc-100 first:mt-0" {...props} />
        ),
        h3: ({ node, ...props }) => (
          <h3 className="text-lg font-semibold mb-2 mt-4 text-zinc-700 dark:text-zinc-200 first:mt-0" {...props} />
        ),
        h4: ({ node, ...props }) => (
          <h4 className="text-base font-semibold mb-2 mt-3 text-zinc-700 dark:text-zinc-200 first:mt-0" {...props} />
        ),
        // Paragraphs - melhor espaçamento
        p: ({ node, ...props }) => (
          <p className="mb-3 leading-7 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props} />
        ),
        // Lists - melhor estilo
        ul: ({ node, ...props }) => (
          <ul className="list-disc list-outside mb-4 ml-6 space-y-1.5 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props} />
        ),
        ol: ({ node, ...props }) => (
          <ol className="list-decimal list-outside mb-4 ml-6 space-y-1.5 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props} />
        ),
        li: ({ node, ...props }) => (
          <li className="leading-7 mb-1" {...props} />
        ),
        // Code blocks - estilo melhorado
        code: ({ node, inline, className, children, ...props }: any) => {
          return inline ? (
            <code className="bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400" {...props}>
              {children}
            </code>
          ) : (
            <code className="block bg-zinc-100 dark:bg-zinc-900 p-4 rounded-lg overflow-x-auto text-sm font-mono mb-4 text-zinc-800 dark:text-zinc-200 whitespace-pre last:mb-0" {...props}>
              {children}
            </code>
          );
        },
        pre: ({ node, ...props }) => (
          <pre className="mb-4 last:mb-0" {...props} />
        ),
        // Blockquotes - estilo elegante
        blockquote: ({ node, ...props }) => (
          <blockquote className="border-l-4 border-blue-500 dark:border-blue-400 pl-4 italic my-4 text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50 py-2 rounded-r last:mb-0" {...props} />
        ),
        // Strong/Bold - mais destacado
        strong: ({ node, ...props }) => (
          <strong className="font-bold text-zinc-900 dark:text-white" {...props} />
        ),
        // Emphasis/Italic
        em: ({ node, ...props }) => (
          <em className="italic text-zinc-800 dark:text-zinc-200" {...props} />
        ),
        // Links - estilo ChatGPT
        a: ({ node, ...props }: any) => (
          <a 
            className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline transition-colors font-medium" 
            target="_blank" 
            rel="noopener noreferrer" 
            {...props} 
          />
        ),
        // Horizontal rule
        hr: ({ node, ...props }) => (
          <hr className="my-6 border-zinc-300 dark:border-zinc-700" {...props} />
        ),
        // Tables (GFM) - estilo melhorado
        table: ({ node, ...props }) => (
          <div className="overflow-x-auto my-4 last:mb-0">
            <table className="min-w-full border-collapse border border-zinc-300 dark:border-zinc-700 rounded-lg" {...props} />
          </div>
        ),
        thead: ({ node, ...props }) => (
          <thead className="bg-zinc-100 dark:bg-zinc-800" {...props} />
        ),
        th: ({ node, ...props }) => (
          <th className="border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-left font-semibold text-zinc-900 dark:text-white" {...props} />
        ),
        td: ({ node, ...props }) => (
          <td className="border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-zinc-700 dark:text-zinc-300" {...props} />
        ),
      }}
    >
      {normalizedOutput}
    </ReactMarkdown>
  );
}
