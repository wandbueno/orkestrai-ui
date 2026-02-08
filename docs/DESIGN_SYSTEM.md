# OrkestrAI — Design System

Documentação de UX e design system para manter consistência em novas páginas e componentes. Use este documento como base ao criar ou alterar interfaces.

---

## 1. Princípios de UX

- **Hierarquia visual**: Tamanhos, pesos e contraste guiam o olhar para o mais importante.
- **Legibilidade**: Contraste adequado, tipografia limpa e espaço em branco suficiente.
- **Navegação clara**: Sidebar fixa, item ativo destacado, rótulos explícitos.
- **Consistência**: Mesmos padrões de raio, padding, ícones e cores em toda a aplicação.
- **Feedback**: Estados visuais (ativo, hover, loading, sucesso/erro) sempre visíveis.
- **Ação clara**: CTAs evidentes (ex.: "Ver tudo →", "+ Nova Unidade") para próximos passos.

---

## 2. Tipografia

### Fonte principal

- **Font family**: `Inter` (sans-serif).
- Definida em `styles/globals.css` e `tailwind.config.ts` (alias `font-jakarta`).
- Fallback: `sans-serif` do sistema.

### Escala e uso

| Uso | Classe Tailwind (ex.) | Tamanho | Peso | Cor |
|-----|------------------------|---------|------|-----|
| Título principal (H1) | `text-3xl` a `text-4xl` | 1.875–2.25rem | 700 | `text-zinc-950 dark:text-white` |
| Título de seção (H2) | `text-xl` a `text-2xl` | 1.25–1.5rem | 600 | `text-zinc-950 dark:text-white` |
| Descrição / subtítulo | `text-base` a `text-lg` | 1rem–1.125rem | 400 | `text-zinc-600 dark:text-zinc-400` |
| Valores de KPI / destaque | `text-2xl` a `text-4xl` | 1.5–2.25rem | 700 | `text-zinc-950 dark:text-white` |
| Labels (uppercase) | `text-[10px]` a `text-xs` | 0.625–0.75rem | 500 | `text-zinc-500 dark:text-zinc-400` |
| Navegação | `text-sm` a `text-base` | 0.875–1rem | 500 | sidebar (ver Cores) |
| Corpo / lista | `text-sm` a `text-base` | 0.875–1rem | 400 | `text-zinc-950 dark:text-white` |
| Texto secundário | `text-xs` a `text-sm` | 0.75–0.875rem | 400 | `text-zinc-500 dark:text-zinc-400` |

### Títulos no dashboard

- **Fonte**: usar `font-sans` (Inter) em todos os títulos de página e seção do dashboard.
- **H1 (título da página)**: `text-4xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase font-sans` — ex.: "MINHA REDE", "USUÁRIOS DO SISTEMA".
- **H2 (título de seção)**: `text-xl font-black text-zinc-950 dark:text-white tracking-tight uppercase font-sans` — ex.: "LISTA DE UNIDADES", "EM BREVE".
- **Mensagens de estado (ex.: empty state)**: mesmo padrão de H2 quando for título de bloco.
- **Subtítulos/descrições**: manter em sentence case, sem `uppercase`.

### Boas práticas

- Evitar mais de três níveis de hierarquia em uma tela.
- Labels em UPPERCASE com `tracking-wider` quando fizer sentido (ex.: "UNIDADES", "PERFORMANCE").
- Letter-spacing padrão em parágrafos: `0` (já em `globals.css`).

---

## 3. Paleta de cores

### Tema claro (`:root`)

| Papel | Uso | Variável CSS | Tailwind (ex.) |
|-------|-----|--------------|----------------|
| Fundo principal | Área de conteúdo | `--background` | `bg-background` |
| Texto principal | Títulos e corpo | `--foreground` | `text-foreground` / `text-zinc-950` |
| Texto secundário | Descrições, labels | `--muted-foreground` | `text-zinc-600` / `text-muted-foreground` |
| Cards | Fundo de cards | `--card` | `bg-card` / `bg-white` |
| Borda | Divisores, inputs | `--border` | `border-border` / `border-zinc-200` |
| Primário | CTAs, links, sucesso | `--primary` (verde) | `bg-primary` / `text-primary` |
| Destrutivo | Erro, remover | `--destructive` | `bg-destructive` / `text-destructive` |

### Tema escuro (`.dark`)

- Fundo: `--background` (zinc muito escuro).
- Texto: `--foreground` (branco).
- Bordas: `--border` (zinc-800).
- Sidebar: `--sidebar-background`, `--sidebar-foreground`, `--sidebar-accent`.

### Cores semânticas

- **Sucesso / ativo**: verde — `green-500` / `green-600` — ex.: "+4.8%", badge "ATIVO".
- **Aviso / status**: vermelho para indicadores — ex.: ponto "REDE OPERACIONAL".
- **Neutros**: escala zinc para textos e fundos (`zinc-50` a `zinc-950`).

### Uso no código

- Preferir variáveis CSS e tokens do Tailwind (`background`, `foreground`, `primary`, etc.).
- Para cinzas, usar `zinc-*` em vez de gray quando quiser alinhar ao dashboard.

---

## 4. Layout e estrutura

### Grid geral

- **Sidebar**: largura fixa (ex.: 250–300px), fundo escuro no dark, item ativo em destaque (fundo preto/sólido).
- **Conteúdo**: ocupa o restante; container com `container mx-auto px-4` (ou `padding` do theme).
- **Breakpoints** (Tailwind): `sm` 576px, `md` 768px, `lg` 992px, `xl` 1200px, `2xl` 1320px, `3xl` 1600px, `4xl` 1850px.

### Container

- `tailwind.config.ts`: `container` com `center: true`, `padding: '2rem'`.
- Em páginas principais: usar `max-w-6xl` ou `max-w-7xl` quando quiser limitar largura.

### Espaçamento

- **Entre seções**: `gap-6` a `gap-8`, ou `mb-8` / `mt-8`.
- **Entre cards**: `gap-4` a `gap-6`.
- **Padding interno de cards**: `p-5` a `p-6`.
- **Entre título e descrição**: `mb-1` a `mb-2` para descrição; `mb-6` a `mb-12` antes de blocos.

---

## 5. Componentes

### Navegação (sidebar)

- **Item ativo**: fundo sólido (ex.: `bg-black` dark), texto branco, cantos arredondados.
- **Item inativo**: texto escuro/claro conforme tema, hover sutil (`hover:bg-zinc-100` / `dark:hover:bg-zinc-800`).
- **Ícones**: Heroicons outline, tamanho consistente (`h-4 w-4` ou `h-5 w-5`), `text-inherit` para herdar cor.

### Cards

- **Fundo**: `bg-white` / `bg-card` (light), `bg-zinc-900` / `bg-card` (dark).
- **Borda**: `border border-zinc-200 dark:border-zinc-800`.
- **Raio**: usar `--radius` (10px) — classes `rounded-lg` / `rounded-xl`.
- **Sombra**: leve se necessário (`shadow-sm`); evitar sombras pesadas.
- **Card de ação** (CTA): fundo preto, texto branco, botão em contraste (ex.: branco com texto preto).

### Botões

- **Primário**: fundo escuro (light) ou claro (dark), texto invertido — ex.: `bg-zinc-900 dark:bg-white text-white dark:text-zinc-900`.
- **Secundário / outline**: `variant="outline"`, borda zinc.
- **Ghost**: `variant="ghost"` para ações secundárias (ex.: "Login" na landing).
- **Com ícone**: ícone à esquerda, `gap-2`, tamanhos `size="sm"` | `size="default"` | `size="lg"`.

### Badges / tags

- **Status ativo**: pill verde — `bg-green-500/20 text-green-600 dark:text-green-400`, `rounded-full`, `px-2 py-0.5`.
- **Labels uppercase**: `text-[10px] font-bold uppercase tracking-wider` com cor muted.

### Ícones

- **Biblioteca**: Heroicons 24 (outline para UI padrão).
- **Tamanhos**: `h-4 w-4` em listas/nav, `h-5 w-5` em botões, `h-6 w-6` em cards.
- Manter estilo outline consistente na mesma tela.

---

## 6. Bordas e raios

- **Raio base**: `--radius: 10px` em `globals.css`.
- **Uso**: `rounded-lg` (cards, inputs), `rounded-xl` (cards maiores, modais), `rounded-full` (pills, avatares).
- **Tailwind**: `borderRadius.lg` = `var(--radius)`.

---

## 7. Scrollbars

- **Listas/sessões**: classe `sessions-scrollbar` (6px, cor zinc clara/escura).
- **Formulários**: `custom-scrollbar`.
- **Dropdowns**: `dropdown-scrollbar` (mais discreto, 4px).
- **Chat**: `chat-input-scrollbar` e `chat-page-scrollbar`.
- Definidos em `styles/globals.css`; usar as classes correspondentes em novos componentes com scroll.

---

## 8. Acessibilidade e estados

- **Foco**: manter anel de foco visível (ring) para teclado.
- **Contraste**: texto principal e secundário dentro dos níveis recomendados (WCAG).
- **Hover**: feedback em itens clicáveis (nav, botões, linhas de tabela).
- **Loading**: spinner ou skeleton alinhado ao estilo (ex.: `text-muted-foreground`).

---

## 9. Referência rápida (Tailwind)

```txt
Tipografia:    text-zinc-950 dark:text-white | text-zinc-600 dark:text-zinc-400
Fundos:        bg-white dark:bg-zinc-900 | bg-zinc-50 dark:bg-zinc-800/50
Bordas:        border-zinc-200 dark:border-zinc-800
Botão primário: bg-zinc-900 dark:bg-white text-white dark:text-zinc-900
Raio:          rounded-lg (10px) | rounded-xl
Espaço:        p-4, p-5, p-6 | gap-4, gap-6 | mb-6, mb-8
Sidebar ativo: bg-black text-white rounded-lg (dark)
```

---

## 10. Checklist para novas páginas

- [ ] Títulos com hierarquia (H1 → H2) e classes de tamanho/peso acima.
- [ ] Cores via tokens (background, foreground, primary, muted) ou zinc.
- [ ] Cards com borda, raio e padding consistentes.
- [ ] Botões com variante correta (primary / outline / ghost).
- [ ] Navegação com estado ativo e ícones Heroicons.
- [ ] Espaçamento entre seções e dentro de cards padronizado.
- [ ] Suporte a dark mode em todos os elementos visíveis.
- [ ] Scrollbars customizadas em listas/áreas roláveis longas.

---

*Documento vivo: atualizar ao adicionar novos padrões ou componentes globais. Baseado no dashboard OrkestrAI e em `tailwind.config.ts`, `styles/globals.css` e componentes em `components/`.*
