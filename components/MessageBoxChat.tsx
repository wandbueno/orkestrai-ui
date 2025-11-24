import { Card } from '@/components/ui/card';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function MessageBox(props: { output: string }) {
  const { output } = props;
  if (!output) return null;
  
  return (
    <div className="text-sm leading-relaxed md:text-base">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        className="prose prose-sm dark:prose-invert max-w-none"
        components={{
          // Headings
          h1: ({ node, ...props }) => (
            <h1 className="text-2xl font-bold mb-4 mt-6 text-zinc-900 dark:text-white" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-xl font-semibold mb-3 mt-5 text-zinc-800 dark:text-zinc-100" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-lg font-semibold mb-2 mt-4 text-zinc-700 dark:text-zinc-200" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-base font-semibold mb-2 mt-3 text-zinc-700 dark:text-zinc-200" {...props} />
          ),
          // Paragraphs
          p: ({ node, ...props }) => (
            <p className="mb-4 leading-7 text-zinc-700 dark:text-zinc-300" {...props} />
          ),
          // Lists
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-inside mb-4 space-y-2 text-zinc-700 dark:text-zinc-300" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-inside mb-4 space-y-2 text-zinc-700 dark:text-zinc-300" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="ml-4" {...props} />
          ),
          // Code blocks
          code: ({ node, inline, ...props }: any) => 
            inline ? (
              <code className="bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400" {...props} />
            ) : (
              <code className="block bg-zinc-100 dark:bg-zinc-900 p-4 rounded-lg overflow-x-auto text-sm font-mono mb-4" {...props} />
            ),
          pre: ({ node, ...props }) => (
            <pre className="bg-zinc-100 dark:bg-zinc-900 p-4 rounded-lg overflow-x-auto mb-4" {...props} />
          ),
          // Blockquotes
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-4 border-zinc-300 dark:border-zinc-700 pl-4 italic my-4 text-zinc-600 dark:text-zinc-400" {...props} />
          ),
          // Strong/Bold
          strong: ({ node, ...props }) => (
            <strong className="font-bold text-zinc-900 dark:text-white" {...props} />
          ),
          // Emphasis/Italic
          em: ({ node, ...props }) => (
            <em className="italic text-zinc-800 dark:text-zinc-200" {...props} />
          ),
          // Links
          a: ({ node, ...props }) => (
            <a className="text-blue-600 dark:text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />
          ),
          // Horizontal rule
          hr: ({ node, ...props }) => (
            <hr className="my-6 border-zinc-300 dark:border-zinc-700" {...props} />
          ),
        }}
      >
        {output}
      </ReactMarkdown>
    </div>
  );
}
