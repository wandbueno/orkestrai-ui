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
function CodeBlock({ language, children }: { language: string; children: string }) {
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
      
      {/* Código com syntax highlighting */}
      <div className="overflow-x-auto">
        <SyntaxHighlighter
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
      </div>
    </div>
  );
}

// Internal component that renders ReactMarkdown
function MarkdownRenderer({ content, renderKey, isStreaming = false }: { content: string; renderKey: number; isStreaming?: boolean }) {
  // Memoize normalized content para evitar re-processamento desnecessário
  const normalizedContent = useMemo(() => {
    let normalized = content;
    
    // Fix code blocks that might be incomplete during streaming
    // Regex mais robusto que lida com blocos de código incompletos
    const codeBlockStartPattern = /```(\w*)\n?/g;
    const codeBlockEndPattern = /```/g;
    
    // Contar blocos de código abertos e fechados
    const openMatches = normalized.match(codeBlockStartPattern) || [];
    const closeMatches = normalized.match(codeBlockEndPattern) || [];
    
    // Se número de aberturas é maior que fechamentos, temos bloco incompleto
    const hasUnclosedCodeBlock = openMatches.length > closeMatches.length / 2;
    
    // Se está em streaming e tem bloco incompleto, adicionar fechamento temporário
    if (isStreaming && hasUnclosedCodeBlock) {
      // Encontrar o último bloco de código aberto sem fechamento
      const lastOpenIndex = normalized.lastIndexOf('```');
      const contentAfterLastOpen = normalized.slice(lastOpenIndex);
      
      // Verificar se o último ``` é uma abertura (seguido de nome de linguagem ou quebra de linha)
      if (contentAfterLastOpen.match(/^```\w*\n/) || contentAfterLastOpen.match(/^```\w*$/)) {
        // É uma abertura sem fechamento - adicionar fechamento
        normalized = normalized + '\n```';
      }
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
  
  // Create a content-based hash for the key to force re-mount when content changes significantly
  const contentHash = useMemo(() => {
    return normalizedContent.slice(-200).split('').reduce((acc, char, idx) => {
      return ((acc << 5) - acc) + char.charCodeAt(0) + idx;
    }, normalizedContent.length);
  }, [normalizedContent]);
  
  // Key única que força re-montagem do ReactMarkdown
  // Quando isStreaming muda para false, o renderKey muda e força re-montagem
  const markdownKey = `markdown-${renderKey}-${isStreaming ? 'streaming' : 'complete'}-${normalizedContent.length}`;
  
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
          return <CodeBlock language={language} children={codeString} />;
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
  
  // Estado para forçar re-montagem completa do ReactMarkdown
  const [forceRemount, setForceRemount] = useState(0);
  
  // Referências para rastrear estado anterior
  const prevOutputRef = useRef<string>('');
  const prevStreamingRef = useRef<boolean>(false);
  const stableTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastContentUpdateRef = useRef<number>(Date.now());
  
  // Detectar quando o streaming termina ou conteúdo fica estável
  useEffect(() => {
    const outputChanged = output !== prevOutputRef.current;
    const streamingChanged = isStreaming !== prevStreamingRef.current;
    
    // Atualizar referências
    prevOutputRef.current = output;
    prevStreamingRef.current = isStreaming;
    
    // Limpar timeout pendente
    if (stableTimeoutRef.current) {
      clearTimeout(stableTimeoutRef.current);
      stableTimeoutRef.current = null;
    }
    
    // Atualizar timestamp de última mudança
    if (outputChanged) {
      lastContentUpdateRef.current = Date.now();
    }
    
    // CASO 1: Streaming acabou de terminar -> força re-montagem imediata
    if (streamingChanged && !isStreaming && output.length > 0) {
      // Força re-montagem completa para garantir formatação correta
      setForceRemount(prev => prev + 1);
      return;
    }
    
    // CASO 2: Durante streaming, agendar verificação de estabilidade
    if (isStreaming) {
      // Verificar a cada 300ms se o conteúdo parou de chegar
      stableTimeoutRef.current = setTimeout(() => {
        const timeSinceLastUpdate = Date.now() - lastContentUpdateRef.current;
        // Se passou mais de 300ms sem atualização, força re-render
        if (timeSinceLastUpdate >= 300) {
          setForceRemount(prev => prev + 1);
        }
      }, 350);
    }
    
    // CASO 3: Conteúdo mudou enquanto NÃO está em streaming (ex: carregou histórico)
    if (outputChanged && !isStreaming) {
      setForceRemount(prev => prev + 1);
    }
    
    return () => {
      if (stableTimeoutRef.current) {
        clearTimeout(stableTimeoutRef.current);
      }
    };
  }, [output, isStreaming]);
  
  // Efeito adicional para garantir re-montagem após streaming terminar
  useEffect(() => {
    if (!isStreaming && output.length > 0) {
      // Pequeno delay para garantir que o último chunk foi processado
      const finalTimeout = setTimeout(() => {
        setForceRemount(prev => prev + 1);
      }, 100);
      
      return () => clearTimeout(finalTimeout);
    }
  }, [isStreaming]);
  
  if (!output) return null;
  
  // Key única que força re-montagem completa do ReactMarkdown
  // Combina: forceRemount (para controle manual) + tamanho do conteúdo + hash do final
  const contentHash = output.slice(-100).split('').reduce((acc, char, idx) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  
  const renderKey = `msg-${forceRemount}-${output.length}-${Math.abs(contentHash)}`;
  
  return (
    <div key={renderKey}>
      <MarkdownRenderer 
        content={output} 
        renderKey={forceRemount} 
        isStreaming={isStreaming}
      />
    </div>
  );
}
