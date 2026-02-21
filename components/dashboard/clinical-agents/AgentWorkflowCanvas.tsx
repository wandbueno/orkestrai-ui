'use client';

import React, { useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeProps,
  Handle,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { cn } from '@/lib/utils';
import {
  ChatBubbleLeftRightIcon,
  CpuChipIcon,
  WrenchScrewdriverIcon,
  BookOpenIcon,
  ShieldCheckIcon,
  DocumentCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { BoltIcon, PlusCircleIcon } from '@heroicons/react/24/solid';

export type WorkflowPanelId = 'details' | 'model' | 'tools' | 'rag' | 'permissions' | 'review';

export interface AgentWorkflowCanvasProps {
  activePanel: WorkflowPanelId | null;
  onSelectNode: (id: WorkflowPanelId) => void;
  agentName?: string;
  modelLabel?: string;
  toolsCount?: number;
  useFileSearch?: boolean;
}

interface AgentNodeData {
  onSelectNode: (id: WorkflowPanelId) => void;
  activePanel: WorkflowPanelId | null;
  agentName?: string;
  modelLabel?: string;
  toolsCount?: number;
  useFileSearch?: boolean;
}

const HANDLES: { id: WorkflowPanelId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'details', label: 'Detalhes', icon: SparklesIcon },
  { id: 'model', label: 'Modelo de IA', icon: CpuChipIcon },
  { id: 'rag', label: 'Base de Conhecimento', icon: BookOpenIcon },
  { id: 'tools', label: 'Ferramentas', icon: WrenchScrewdriverIcon },
  { id: 'permissions', label: 'Papéis autorizados', icon: ShieldCheckIcon },
  { id: 'review', label: 'Revisão', icon: DocumentCheckIcon },
];

function TriggerNode({ data }: NodeProps) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 bg-zinc-200/90 dark:bg-zinc-800/90 border-zinc-300 dark:border-zinc-700 shadow-lg min-w-[200px]">
      <BoltIcon className="h-4 w-4 text-amber-500 shrink-0" />
      <ChatBubbleLeftRightIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400 shrink-0" />
      <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
        {(data?.label as string) ?? 'Quando mensagem de chat recebida'}
      </span>
      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !border-2 !bg-zinc-400 dark:!bg-zinc-500" />
    </div>
  );
}

function AgentNode({ data }: NodeProps) {
  const d = data as unknown as AgentNodeData;
  const onSelect = d?.onSelectNode;
  const activePanel = d?.activePanel ?? null;
  const agentName = d?.agentName?.trim() || 'Agente de IA';
  const modelLabel = d?.modelLabel;
  const toolsCount = d?.toolsCount ?? 0;
  const useFileSearch = d?.useFileSearch ?? false;

  return (
    <div className="rounded-xl border-2 bg-zinc-200/90 dark:bg-zinc-800/90 border-zinc-300 dark:border-zinc-700 shadow-xl min-w-[260px] overflow-hidden">
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !border-2 !bg-zinc-400 dark:!bg-zinc-500" />
      <div className="px-4 py-3 border-b border-zinc-300/80 dark:border-zinc-600/80">
        <div className="flex items-center gap-2">
          <CpuChipIcon className="h-5 w-5 text-zinc-700 dark:text-zinc-300 shrink-0" />
          <span className="text-sm font-bold text-zinc-900 dark:text-white truncate">{agentName}</span>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Tools Agent</p>
      </div>
      <div className="px-2 py-2 flex flex-col gap-1">
        {HANDLES.map((h) => {
          const Icon = h.icon;
          const isSelected = activePanel === h.id;
          const subtitle =
            h.id === 'model' && modelLabel
              ? modelLabel
              : h.id === 'tools' && toolsCount > 0
                ? `${toolsCount} selecionada(s)`
                : h.id === 'rag'
                  ? useFileSearch
                    ? 'Ativado'
                    : 'Desativado'
                  : undefined;
          return (
            <button
              key={h.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(h.id);
              }}
              className={cn(
                'flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-md text-xs transition-all',
                isSelected
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                  : 'hover:bg-zinc-300/80 dark:hover:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200'
              )}
              aria-label={`Configurar ${h.label}`}
            >
              <PlusCircleIcon className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="font-medium truncate flex-1">{h.label}</span>
              {subtitle && <span className="text-[10px] opacity-80 truncate max-w-[80px]">{subtitle}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const nodeTypes = { trigger: TriggerNode, agent: AgentNode };

const defaultNodes: Node[] = [
  {
    id: 'trigger',
    type: 'trigger',
    position: { x: 120, y: 320 },
    data: { label: 'Quando mensagem de chat recebida' },
    draggable: true,
  },
  {
    id: 'agent',
    type: 'agent',
    position: { x: 560, y: 280 },
    data: {} as Record<string, unknown>,
    draggable: true,
  },
];

const defaultEdges: Edge[] = [
  { id: 'e-trigger-agent', source: 'trigger', target: 'agent', type: 'smoothstep' },
];

export default function AgentWorkflowCanvas({
  activePanel,
  onSelectNode,
  agentName,
  modelLabel,
  toolsCount = 0,
  useFileSearch = false,
}: AgentWorkflowCanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(defaultEdges);

  const agentData: AgentNodeData = {
    onSelectNode,
    activePanel,
    agentName,
    modelLabel,
    toolsCount,
    useFileSearch,
  };

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === 'agent' && n.type === 'agent') {
          return { ...n, data: { ...n.data, ...agentData } as Record<string, unknown> };
        }
        return n;
      })
    );
  }, [activePanel, agentName, modelLabel, toolsCount, useFileSearch, onSelectNode]);

  return (
    <div className="w-full h-full rounded-none overflow-hidden bg-zinc-50 dark:bg-zinc-950 relative">
      {/* Very subtle grid - light mode (lighter gray) */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35]"
        style={{
          backgroundImage: 'linear-gradient(to right, rgb(0 0 0 / 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgb(0 0 0 / 0.04) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden
      />
      {/* Very subtle grid - dark mode */}
      <div
        className="absolute inset-0 pointer-events-none opacity-0 dark:opacity-[0.25]"
        style={{
          backgroundImage: 'linear-gradient(to right, rgb(255 255 255 / 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.04) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden
      />
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
        minZoom={0.25}
        maxZoom={1.5}
        defaultViewport={{ x: 0, y: 0, zoom: 0.85 }}
        proOptions={{ hideAttribution: true }}
        className="!bg-transparent"
      >
        <Controls className="!shadow-lg !border-zinc-200 dark:!border-zinc-700" />
      </ReactFlow>
    </div>
  );
}
