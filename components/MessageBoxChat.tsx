'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { HiClipboard, HiCheck } from 'react-icons/hi2';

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

// Função para melhorar formatação de código que pode ter vindo sem quebras adequadas
function formatCode(code: string, lang: string): string {
  // Se já tem quebras de linha adequadas, retorna como está
  if (code.includes('\n') && code.split('\n').length > 3) {
    return code;
  }

  // Tenta adicionar quebras de linha baseado em padrões comuns
  let formatted = code;

  // Padrões para adicionar quebras de linha antes
  const breakBefore = [
    /(})([a-zA-Z])/g,  // } seguido de letra
    /(;)([a-zA-Z])/g,  // ; seguido de letra
    /(\{)([a-zA-Z])/g, // { seguido de letra (menos comum)
    /(\))([a-zA-Z])/g, // ) seguido de letra
    /(class\s+\w+)(\{)/g,  // class Name {
    /(public|private|protected)\s+(class|interface|static)/g,  // public class
    /(function\s+\w+)(\()/g,  // function name(
    /(def\s+\w+)(\()/g,  // def name(
  ];

  breakBefore.forEach(pattern => {
    formatted = formatted.replace(pattern, (match, p1, p2) => {
      // Não adiciona quebra se já existe espaço ou quebra
      if (p1.endsWith(' ') || p1.endsWith('\n')) return match;
      return `${p1}\n${p2}`;
    });
  });

  // Padrões para adicionar quebras de linha depois
  const breakAfter = [
    /(\{)([^}])/g,  // { seguido de não-}
    /(\})([^{])/g,  // } seguido de não-{
  ];

  breakAfter.forEach(pattern => {
    formatted = formatted.replace(pattern, (match, p1, p2) => {
      if (p2.startsWith(' ') || p2.startsWith('\n')) return match;
      return `${p1}\n${p2}`;
    });
  });

  return formatted;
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

  // Formata o código para melhorar legibilidade
  const formattedCode = formatCode(children, detectedLang);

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
            {formattedCode}
          </pre>
        ) : (
          // Após streaming: syntax highlighting completo
          <SyntaxHighlighter
            key={`syntax-${formattedCode.length}-${detectedLang}`}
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
            {formattedCode}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
}

// Internal component that renders ReactMarkdown
function MarkdownRenderer({ content, renderKey, isStreaming = false }: { content: string; renderKey: number; isStreaming?: boolean }) {
  // Force timestamp-based key during streaming to prevent React caching
  const [streamingKey, setStreamingKey] = useState(0);

  // Increment key on every content change during streaming
  useEffect(() => {
    if (isStreaming) {
      setStreamingKey(prev => prev + 1);
    }
  }, [content, isStreaming]);

  // Process content - NOT memoized during streaming to ensure fresh processing
  const processContent = useCallback(() => {
    let normalized = content;

    // Fix code blocks that might be incomplete during streaming
    // Count opening and closing code fence markers properly
    const codeFencePattern = /```/g;
    const matches = normalized.match(codeFencePattern) || [];
    const fenceCount = matches.length;

    // If odd number of fences, we have an unclosed code block
    const hasUnclosedCodeBlock = fenceCount % 2 !== 0;

    // Se está em streaming e tem bloco incompleto, adicionar fechamento temporário
    if (isStreaming && hasUnclosedCodeBlock) {
      // Adicionar fechamento - não interfere na renderização real
      normalized = normalized + '\n```';
    }

    // Fix words stuck together (e.g., "vocêhoje" -> "você hoje", "ajudar vocêhoje" -> "ajudar você hoje")
    // Add space between lowercase letter followed by uppercase letter (word boundary)
    normalized = normalized.replace(/([a-záàâãéêíóôõúç])([A-ZÁÀÂÃÉÊÍÓÔÕÚÇ])/g, '$1 $2');

    // Add space after punctuation if missing (but preserve existing spaces)
    normalized = normalized.replace(/([.!?,:;])([^\s\n])/g, '$1 $2');

    // Fix common stuck words in Portuguese - detect and fix words that are stuck together
    // Only apply if not inside code blocks to avoid breaking code
    if (!hasUnclosedCodeBlock) {
      // Specific fixes for most common stuck word patterns in Portuguese
      // These patterns are based on actual occurrences in streaming responses
      const stuckWordFixes = [
        // "você" + common words
        /\b(você)(hoje)\b/gi,
        /\b(você)(tem)\b/gi,
        /\b(você)(gostaria)\b/gi,
        /\b(você)(preciso)\b/gi,
        /\b(você)(quero)\b/gi,
        /\b(você)(você)\b/gi,
        /\b(você)(vocês)\b/gi,
        /\b(você)(eu)\b/gi,
        /\b(você)(ele)\b/gi,
        /\b(você)(ela)\b/gi,
        // "vocês" + common words
        /\b(vocês)(hoje)\b/gi,
        /\b(vocês)(tem)\b/gi,
        // Verb + "você" + word (e.g., "ajudar vocêhoje")
        /\b(ajudar|tem|gostaria|preciso|quero)\s+(você)(hoje|tem|gostaria|preciso|quero)\b/gi,
        // "tem" + common words
        /\b(tem)(algum|alguma|alguns|algumas|você|vocês)\b/gi,
        // "gostaria" + prepositions
        /\b(gostaria)(de|para|que)\b/gi,
        // "preciso" + prepositions
        /\b(preciso)(de|para|que)\b/gi,
        // Common prepositions + pronouns
        /\b(para|com|de|em|por|sobre|entre|até|desde)(você|vocês|eu|ele|ela|eles|elas)\b/gi,
      ];

      // Apply all fixes - add space between captured groups
      stuckWordFixes.forEach(pattern => {
        normalized = normalized.replace(pattern, '$1 $2');
      });

      // Fix patterns with 3 groups (verb + você + word)
      normalized = normalized.replace(/\b(ajudar|tem|gostaria|preciso|quero)\s+(você)(hoje|tem|gostaria|preciso|quero)\b/gi, '$1 $2 $3');
    }

    // Ensure numbered lists have proper line breaks before them
    normalized = normalized.replace(/([^\n])(\d+\.\s)/g, '$1\n$2');

    // Ensure bold markers are preserved
    normalized = normalized.replace(/\*\*([^*]+)\*\*/g, '**$1**');

    // Normalize multiple line breaks
    normalized = normalized.replace(/\n{3,}/g, '\n\n');

    // Ensure proper spacing around headings
    normalized = normalized.replace(/([^\n])(#{1,6}\s)/g, '$1\n\n$2');

    // Normalize multiple spaces (but preserve single spaces)
    normalized = normalized.replace(/[ \t]+/g, ' ');

    // Trim apenas se não está em streaming
    return isStreaming ? normalized : normalized.trim();
  }, [content, isStreaming]);

  // Get normalized content - recalculated on every render during streaming
  const normalizedContent = processContent();

  // Detectar estrutura de código
  const fenceCount = (normalizedContent.match(/```/g) || []).length;
  const isCodeComplete = fenceCount % 2 === 0;
  const languageMatches = normalizedContent.match(/```(\w+)/g) || [];
  const languages = languageMatches.map(m => m.replace('```', '')).join(',');

  // Key única que força re-montagem do ReactMarkdown
  // Durante streaming: usa streamingKey que incrementa a cada mudança
  // Após streaming: usa renderKey estável
  const markdownKey = isStreaming
    ? `streaming-${streamingKey}-${fenceCount}-${isCodeComplete}-${normalizedContent.length}`
    : `complete-${renderKey}-${fenceCount}-${languages}-${normalizedContent.length}`;

  return (
    <ReactMarkdown
      key={markdownKey}
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[]}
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
        // Code blocks - com syntax highlighting e botão copiar
        code: ({ node, inline, className, children, ...props }: any) => {
          const match = /language-(\w+)/.exec(className || '');
          const language = match ? match[1] : '';
          const codeString = String(children).replace(/\n$/, '');

          // Se não é inline, verifica se está dentro de um pre
          // Se não estiver, força como inline para evitar erro de hidratação
          const isInsidePre = node?.parent?.tagName === 'pre';

          if (inline || (!isInsidePre && !match)) {
            return (
              <code className="bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400" {...props}>
                {children}
              </code>
            );
          }

          // Só renderiza CodeBlock se estiver dentro de um pre
          // Passa isStreaming para controlar se mostra texto simples ou syntax highlighting
          return <CodeBlock language={language} children={codeString} isStreaming={isStreaming} />;
        },
        pre: ({ node, children, ...props }: any) => {
          // O react-markdown renderiza <pre><code> para blocos de código
          // Retornamos um <div> wrapper para garantir contexto de bloco válido
          return <div className="my-4">{children}</div>;
        },
        // Ajusta parágrafos para evitar renderizar elementos de bloco dentro de <p>
        p: ({ node, children, ...props }: any) => {
          // Verifica se algum filho é um pre ou div (que pode conter CodeBlock)
          const childrenArray = React.Children.toArray(children);
          const hasBlockElement = childrenArray.some((child: any) => {
            if (!child || typeof child !== 'object') return false;
            // Verifica se é um pre ou div
            if (child.type === 'pre' || child.type === 'div') return true;
            // Verifica se tem className que indica CodeBlock
            if (child.props && child.props.className &&
              typeof child.props.className === 'string' &&
              child.props.className.includes('relative group')) {
              return true;
            }
            return false;
          });

          // Se tem elemento de bloco, renderiza como div em vez de p
          if (hasBlockElement) {
            return <div className="mb-3 leading-7 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props}>{children}</div>;
          }

          return <p className="mb-3 leading-7 text-zinc-700 dark:text-zinc-300 last:mb-0" {...props}>{children}</p>;
        },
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
      {normalizedContent}
    </ReactMarkdown>
  );
}

interface MessageBoxChatProps {
  output: string;
  isStreaming?: boolean; // Indica se o conteúdo ainda está sendo recebido via streaming
}

export default function MessageBoxChat(props: MessageBoxChatProps) {
  const { output, isStreaming = false } = props;

  // Estado para forçar re-montagem completa do ReactMarkdown quando streaming termina
  const [renderVersion, setRenderVersion] = useState(0);

  // Estado para rastrear o valor anterior de isStreaming
  const [prevIsStreaming, setPrevIsStreaming] = useState(isStreaming);

  // Detectar quando o streaming termina e forçar re-render
  // Usa padrão getDerivedStateFromProps para detecção síncrona
  if (prevIsStreaming !== isStreaming) {
    setPrevIsStreaming(isStreaming);

    // Streaming acabou de terminar
    if (prevIsStreaming && !isStreaming && output.length > 0) {
      // Agendar re-render para próximo ciclo
      setTimeout(() => {
        setRenderVersion(prev => prev + 1);
      }, 100);
    }
  }

  if (!output) return null;

  // DURANTE STREAMING: usar StreamingContent (texto simples com detecção básica de código)
  if (isStreaming) {
    return (
      <div className="streaming-content">
        <StreamingContent content={output} />
      </div>
    );
  }

  // APÓS STREAMING: usar ReactMarkdown com formatação completa
  // A key inclui renderVersion para forçar remontagem quando streaming termina
  const renderKey = `formatted-${renderVersion}-${output.length}`;

  return (
    <div key={renderKey}>
      <MarkdownRenderer
        content={output}
        renderKey={renderVersion}
        isStreaming={false}
      />
    </div>
  );
}

// Componente para renderizar conteúdo durante streaming
// Mostra texto simples com blocos de código detectados
function StreamingContent({ content }: { content: string }) {
  // Dividir conteúdo em partes: texto normal e blocos de código
  const parts = useMemo(() => {
    const result: Array<{ type: 'text' | 'code'; content: string; language?: string }> = [];

    // Regex para encontrar blocos de código completos e incompletos
    const codeBlockRegex = /```(\w*)\n?([\s\S]*?)(?:```|$)/g;
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      // Adicionar texto antes do bloco de código
      if (match.index > lastIndex) {
        const textBefore = content.slice(lastIndex, match.index);
        if (textBefore.trim()) {
          result.push({ type: 'text', content: textBefore });
        }
      }

      // Adicionar bloco de código
      const language = match[1] || 'text';
      const codeContent = match[2] || '';
      result.push({ type: 'code', content: codeContent, language });

      lastIndex = match.index + match[0].length;
    }

    // Adicionar texto restante após último bloco de código
    if (lastIndex < content.length) {
      const remainingText = content.slice(lastIndex);
      if (remainingText.trim()) {
        result.push({ type: 'text', content: remainingText });
      }
    }

    // Se não encontrou nenhum bloco, retornar todo o conteúdo como texto
    if (result.length === 0) {
      result.push({ type: 'text', content });
    }

    return result;
  }, [content]);

  return (
    <div className="space-y-4">
      {parts.map((part, idx) => {
        if (part.type === 'code') {
          return (
            <div
              key={`code-${idx}`}
              className="relative my-4 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
            >
              {/* Header com linguagem */}
              <div className="flex items-center justify-between px-4 py-2 bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-200 dark:border-zinc-700">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 uppercase tracking-wide">
                  {part.language || 'code'}
                </span>
              </div>
              {/* Código como texto simples - usando style inline para garantir tamanho correto */}
              <pre
                className="m-0 p-4 bg-transparent font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words overflow-x-auto"
                style={{ fontSize: '0.875rem', lineHeight: '1.6' }}
              >
                {part.content}
              </pre>
            </div>
          );
        }

        // Texto normal - renderizar como parágrafo com tamanho fixo
        return (
          <div
            key={`text-${idx}`}
            className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap"
            style={{ fontSize: '0.875rem', lineHeight: '1.75' }}
          >
            {part.content}
          </div>
        );
      })}
    </div>
  );
}
