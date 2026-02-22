import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs))
}

/** Detecta se o conteúdo da mensagem é erro de limite de tokens (para não exibir no chat, só toast). */
export function isTokenLimitContent(text: string | null | undefined): boolean {
  if (!text || typeof text !== 'string') return false
  const lower = text.toLowerCase()
  return (
    lower.includes('token limit exceeded') ||
    lower.includes('limite de tokens') ||
    lower.includes('limite de quota') ||
    /\b429\b/.test(text) ||
    (lower.includes('tokens_used') && lower.includes('tokens_limit'))
  )
}

/** Mensagem curta para exibir no lugar do erro de token (ex.: histórico). */
export const TOKEN_LIMIT_DISPLAY_MESSAGE = 'Limite de tokens do seu plano atingido. Verifique em Ajustes.'

/** Encontra o índice do '}' que fecha o objeto JSON começando em start. */
function findBalancedJsonEnd(str: string, start: number): number {
  if (str[start] !== '{') return -1;
  let depth = 0;
  let inString = false;
  let escape = false;
  let quote = '';
  for (let i = start; i < str.length; i++) {
    const c = str[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (inString) {
      if (c === '\\') escape = true;
      else if (c === quote) inString = false;
      continue;
    }
    if (c === '"' || c === "'") {
      inString = true;
      quote = c;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Remove JSON de evento do stream (thought, tool_call, etc.) do texto para exibição limpa. */
export function cleanStreamContentForDisplay(content: string | null | undefined): string {
  if (!content || typeof content !== 'string') return '';
  const eventTypes = ['thought', 'tool_call', 'error', 'workflow_step', 'workflow_complete', 'session'];
  let out = content;
  let again = true;
  while (again) {
    again = false;
    for (const type of eventTypes) {
      const needle = `"type":"${type}"`;
      const idx = out.indexOf(needle);
      if (idx === -1) {
        const alt = `"type": "${type}"`;
        const idxAlt = out.indexOf(alt);
        if (idxAlt === -1) continue;
        const start = out.lastIndexOf('{', idxAlt);
        if (start === -1) continue;
        const end = findBalancedJsonEnd(out, start);
        if (end !== -1) {
          out = out.slice(0, start) + ' ' + out.slice(end + 1);
          again = true;
          break;
        }
      } else {
        const start = out.lastIndexOf('{', idx);
        if (start === -1) continue;
        const end = findBalancedJsonEnd(out, start);
        if (end !== -1) {
          out = out.slice(0, start) + ' ' + out.slice(end + 1);
          again = true;
          break;
        }
      }
    }
  }
  return out.replace(/\n{3,}/g, '\n\n').replace(/  +/g, ' ').trim();
}
