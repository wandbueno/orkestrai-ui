'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { HiClipboard, HiCheck, HiSparkles } from 'react-icons/hi2';
import { ChevronDown } from 'lucide-react';

// Função para detectar linguagem automaticamente baseada no conteúdo
function detectLanguage(code: string, specifiedLang?: string): string {
  if (specifiedLang) return specifiedLang;

  const codeLower = code.trim().toLowerCase();

  // Padrões para detectar linguagens comuns
  const patterns: { [key: string]: RegExp[] } = {
    javascript: [/^import\s+.*from|^const\s+\w+\s*=|^function\s+\w+|^export\s+(default\s+)?(function|const|class)/m],
    typescript: [/^import\s+.*from|:\s*\w+\s*=|^interface\s+\w+|^type\s+\w+\s*=/m],
    python: [/^import\s+\w+|^from\s+\w+\s+import|^def\s+\w+|^class\s+\w+.*:|^print\(/m],
    java: [/^public\s+(class|interface|static)|^import\s+java|^package\s+\w+|^@Override|^this\./m],
    php: [/^<\?php|^\$[a-zA-Z_]\w*\s*=|^function\s+\w+|^class\s+\w+|^namespace\s+/m],
    cpp: [/^#include\s*<|^using\s+namespace|^int\s+main\(|^std::/m],
    c: [/^#include\s*<|^int\s+main\(|^printf\(|^scanf\(/m],
    go: [/^package\s+\w+|^import\s+\(|^func\s+\w+|^var\s+\w+/m],
    rust: [/^fn\s+\w+|^let\s+(mut\s+)?\w+|^use\s+\w+|^pub\s+fn/m],
    sql: [/^SELECT\s+|^INSERT\s+INTO|^UPDATE\s+\w+|^CREATE\s+TABLE|^FROM\s+\w+/m],
    html: [/^<!DOCTYPE|<html|<head|<body|<div\s+class/m],
    css: [/^@media|^\.\w+|^#\w+|^@import|^@keyframes/m],
    json: [/^\s*[\{\[]\s*$|^\s*"[^"]+"\s*:/m],
    bash: [new RegExp('^#!/bin/|^echo\\s+|^export\\s+\\w+|^if\\s+\\[', 'm')],
    yaml: [/^---|^[a-zA-Z_]\w*:/m],
  };

  for (const [lang, regexes] of Object.entries(patterns)) {
    if (regexes.some(regex => regex.test(codeLower))) {
      return lang;
    }
  }

  return 'text';
}

// Componente para bloco de código com botão de copiar
// Aceita isStreaming para decidir se mostra syntax highlighting ou texto simples
function CodeBlock({ language, children, isStreaming = false }: { language: string; children: string; isStreaming?: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(children);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Detecta a linguagem automaticamente se não especificada
  const detectedLang = detectLanguage(children, language);

  // IMPORTANTE: Não formatar o código para garantir consistência
  // Usar o conteúdo original exatamente como vem da API
  const codeContent = children;

  // Detecta o tema atual (dark/light)
  const isDark = typeof window !== 'undefined' &&
    (document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const codeStyle = isDark ? vscDarkPlus : vs;

  return (
    <div className="relative group my-4 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
      {/* Header com linguagem e botão copiar */}
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-200 dark:border-zinc-700">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 uppercase tracking-wide">
          {detectedLang}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors"
          title="Copiar código"
        >
          {copied ? (
            <>
              <HiCheck className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
              <span className="text-green-600 dark:text-green-400">Copiado!</span>
            </>
          ) : (
            <>
              <HiClipboard className="w-3.5 h-3.5" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>

      {/* Código - durante streaming mostra texto simples, após streaming mostra com syntax highlighting */}
      <div className="overflow-x-auto">
        {isStreaming ? (
          // Durante streaming: texto simples com estilo de código
          <pre
            className="m-0 p-4 bg-transparent text-sm leading-relaxed font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words"
          >
            {codeContent}
          </pre>
        ) : (
          // Após streaming: syntax highlighting completo
          <SyntaxHighlighter
            key={`syntax-${codeContent.length}-${detectedLang}`}
            language={detectedLang}
            style={codeStyle}
            customStyle={{
              margin: 0,
              padding: '1rem',
              background: 'transparent',
              fontSize: '0.875rem',
              lineHeight: '1.6',
            }}
            showLineNumbers={false}
            wrapLines={true}
            wrapLongLines={true}
          >
            {codeContent}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
}

// Componente para exibir o processo de pensamento (reasoning)
function ThoughtProcess({ thoughts, isStreaming }: { thoughts: string[]; isStreaming: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [wasEverStreaming, setWasEverStreaming] = useState(false);

  // Track if we ever started streaming
  useEffect(() => {
    if (isStreaming) {
      setWasEverStreaming(true);
    }
  }, [isStreaming]);

  // When streaming ends, collapse the panel
  useEffect(() => {
    if (!isStreaming && wasEverStreaming) {
      setIsOpen(false);
    }
  }, [isStreaming, wasEverStreaming]);

  // Clean up thoughts for display (remove duplicates)
  const displayThoughts = useMemo(() => {
    if (!thoughts) return [];
    return thoughts.filter((t, i) => thoughts.indexOf(t) === i);
  }, [thoughts]);

  const hasThoughts = thoughts && thoughts.length > 0;

  // Se não estiver transmitindo e não houver pensamentos, não exibe nada
  if (!isStreaming && !hasThoughts) return null;

  // Generate synthetic phase based on streaming state and time
  const [syntheticPhase, setSyntheticPhase] = useState('Iniciando...');
  const phaseTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isStreaming) {
      if (phaseTimerRef.current) clearTimeout(phaseTimerRef.current);
      return;
    }

    // Cycle through phases during streaming when no explicit thoughts
    const phases = [
      'Analisando pergunta...',
      'Processando informações...',
      'Buscando contexto...',
      'Gerando resposta...',
      'Refinando resultado...',
    ];
    let phaseIndex = 0;

    const cyclePhase = () => {
      phaseIndex = (phaseIndex + 1) % phases.length;
      setSyntheticPhase(phases[phaseIndex]);
      phaseTimerRef.current = setTimeout(cyclePhase, 2500 + Math.random() * 1500);
    };

    setSyntheticPhase(phases[0]);
    phaseTimerRef.current = setTimeout(cyclePhase, 2000);

    return () => {
      if (phaseTimerRef.current) clearTimeout(phaseTimerRef.current);
    };
  }, [isStreaming]);

  // Get the latest thought for the label (prefer real thoughts over synthetic)
  const latestThought = hasThoughts ? thoughts[thoughts.length - 1] : syntheticPhase;


  return (
    <div className="mb-4">
      {/* Custom CSS for gradient animation */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes gradient-flow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .thought-gradient-active {
          background: linear-gradient(90deg, 
            rgba(99, 102, 241, 0.15) 0%, 
            rgba(168, 85, 247, 0.15) 25%, 
            rgba(236, 72, 153, 0.15) 50%, 
            rgba(168, 85, 247, 0.15) 75%, 
            rgba(99, 102, 241, 0.15) 100%
          );
          background-size: 200% 200%;
          animation: gradient-flow 2s ease infinite;
        }
        .dark .thought-gradient-active {
          background: linear-gradient(90deg, 
            rgba(99, 102, 241, 0.25) 0%, 
            rgba(168, 85, 247, 0.25) 25%, 
            rgba(236, 72, 153, 0.25) 50%, 
            rgba(168, 85, 247, 0.25) 75%, 
            rgba(99, 102, 241, 0.25) 100%
          );
          background-size: 200% 200%;
          animation: gradient-flow 2s ease infinite;
        }
        .thought-phase-text {
          display: inline-block;
          min-width: 150px;
          max-width: 250px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}} />

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all group ${isStreaming
          ? 'thought-gradient-active border-purple-300/50 dark:border-purple-700/50 text-purple-700 dark:text-purple-300'
          : 'bg-zinc-100/50 dark:bg-zinc-900/50 border-zinc-200/50 dark:border-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
          }`}
      >
        <HiSparkles className={`w-3.5 h-3.5 flex-shrink-0 ${isStreaming ? 'text-purple-500 animate-pulse' : 'text-zinc-400'}`} />
        <span className="thought-phase-text">
          {isStreaming ? latestThought : 'Processo de pensamento'}
        </span>
        <ChevronDown className={`w-3 h-3 flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && hasThoughts && (
        <div className="mt-2 p-4 rounded-2xl bg-zinc-50/30 dark:bg-zinc-900/20 border border-zinc-100/50 dark:border-zinc-800/30 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed animate-in fade-in slide-in-from-top-1 duration-300">
          <div className="space-y-2">
            {displayThoughts.map((thought, index) => (
              <div key={index} className="flex items-start gap-2 group">
                <div className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${index === displayThoughts.length - 1 && isStreaming
                  ? 'bg-purple-500 animate-pulse'
                  : 'bg-zinc-300 dark:bg-zinc-700'
                  }`} />
                <span className={`${index === displayThoughts.length - 1 && isStreaming ? 'text-zinc-900 dark:text-zinc-100 font-medium' : ''}`}>
                  {thought}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


// Internal component that renders ReactMarkdown
function MarkdownRenderer({ content, isStreaming = false, thoughts = [] }: { content: string; isStreaming?: boolean; thoughts?: string[] }) {
  // Semantic buffering: only update displayed content at "safe points" or after a delay
  const [displayContent, setDisplayContent] = useState(content);
  const lastUpdateRef = useRef(Date.now());
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isStreaming) {
      setDisplayContent(content);
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const now = Date.now();
    const timeSinceLastUpdate = now - lastUpdateRef.current;

    // Safe points: double newline, single newline, or punctuation followed by space
    // This prevents breaking Markdown syntax (like headers or bold) mid-chunk
    const hasSafePoint = /[\n\r]{2}$|[\n\r]$|[.!?]\s$/.test(content);

    if (hasSafePoint || timeSinceLastUpdate > 80) {
      setDisplayContent(content);
      lastUpdateRef.current = now;
      if (timerRef.current) clearTimeout(timerRef.current);
    } else {
      // Schedule an update if no safe point reached to ensure progress
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setDisplayContent(content);
        lastUpdateRef.current = Date.now();
      }, 80);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [content, isStreaming]);

  // Process content - Applies intelligent Markdown normalization
  const processContent = useCallback((text: string) => {
    let normalized = text;

    // Fix code blocks that might be incomplete during streaming
    const codeFencePattern = /```/g;
    const matches = normalized.match(codeFencePattern) || [];
    const fenceCount = matches.length;
    const hasUnclosedCodeBlock = fenceCount % 2 !== 0;

    if (isStreaming && hasUnclosedCodeBlock) {
      // Ensure there's a newline before closing the fence if not already there
      if (!normalized.endsWith('\n')) {
        normalized += '\n';
      }
      normalized = normalized + '```';
    }

    return normalized;
  }, [isStreaming]);

  // Get normalized content
  const normalizedContent = useMemo(() => processContent(displayContent), [displayContent, processContent]);

  return (
    <div className="markdown-container relative">
      <ThoughtProcess thoughts={thoughts} isStreaming={isStreaming} />
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        rehypePlugins={[]}
        components={{
          // Headings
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
          // Lists
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-outside mb-3 ml-6 space-y-1 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-outside mb-3 ml-6 space-y-1 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-7 mb-1" {...props} />
          ),
          // Code blocks
          code: ({ node, inline, className, children, ...props }: any) => {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            const codeString = String(children).replace(/\n$/, '');

            const isInsidePre = node?.parent?.tagName === 'pre';

            if (inline || (!isInsidePre && !match)) {
              return (
                <code className="bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400" {...props}>
                  {children}
                </code>
              );
            }

            return <CodeBlock language={language} children={codeString} isStreaming={isStreaming} />;
          },
          pre: ({ node, children, ...props }: any) => {
            return <div className="my-4">{children}</div>;
          },
          // Paragraphs
          p: ({ node, children, ...props }: any) => {
            const childrenArray = React.Children.toArray(children);
            const hasBlockElement = childrenArray.some((child: any) => {
              if (!child || typeof child !== 'object') return false;
              if (child.type === 'pre' || child.type === 'div') return true;
              if (child.props && child.props.className &&
                typeof child.props.className === 'string' &&
                (child.props.className.includes('CodeBlock') || child.props.className.includes('my-4'))) return true;
              return false;
            });

            if (hasBlockElement) {
              return <div className="mb-3 last:mb-0 leading-7 text-zinc-700 dark:text-zinc-300">{children}</div>;
            }

            return <p className="mb-3 last:mb-0 leading-7 text-zinc-700 dark:text-zinc-300" {...props}>{children}</p>;
          },
          // Blockquote
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-4 border-zinc-300 dark:border-zinc-700 pl-4 my-4 italic text-zinc-600 dark:text-zinc-400" {...props} />
          ),
          // Tables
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
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}

interface MessageBoxChatProps {
  output: string;
  isStreaming?: boolean;
  thoughts?: string[];
}

export default function MessageBoxChat({ output, isStreaming = false, thoughts = [] }: MessageBoxChatProps) {
  const hasThoughts = thoughts && thoughts.length > 0;

  // Show component if has output, is streaming, or has thoughts
  if (!output && !isStreaming && !hasThoughts) return null;

  return (
    <MarkdownRenderer
      content={output}
      isStreaming={isStreaming}
      thoughts={thoughts}
    />
  );
}
