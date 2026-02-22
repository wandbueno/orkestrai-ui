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
  CheckIcon,
  CpuChipIcon,
  WrenchScrewdriverIcon,
  BookOpenIcon,
  ShieldCheckIcon,
  DocumentCheckIcon,
  SparklesIcon,
  QueueListIcon,
  ArrowsPointingOutIcon,
} from '@heroicons/react/24/outline';
import { PlusCircleIcon } from '@heroicons/react/24/solid';

export type WorkflowPanelId = 'details' | 'model' | 'tools' | 'rag' | 'permissions' | 'review' | 'workflow';

export type WorkflowType = 'sequential' | 'loop' | 'parallel';

export interface WorkflowAgentItem {
  id: string;
  name: string;
}

export interface AgentWorkflowCanvasProps {
  activePanel: WorkflowPanelId | null;
  onSelectNode: (id: WorkflowPanelId) => void;
  agentName?: string;
  modelLabel?: string;
  toolsCount?: number;
  useFileSearch?: boolean;
  /** Steps that are complete (required fields filled) – show check in node */
  completedSteps?: Set<WorkflowPanelId> | Record<WorkflowPanelId, boolean>;
  /** When set, show workflow graph with selected agents as nodes (sequential/loop/parallel) */
  workflowType?: WorkflowType | null;
  workflowAgents?: WorkflowAgentItem[];
  /** Name of the main workflow agent (orchestrator); shown as first node with sub-agents plugged in */
  mainWorkflowAgentName?: string;
  /** For LLM/custom: only show these panels in the node (e.g. hide "Agentes do fluxo"). Omit = show all. */
  panelOrder?: WorkflowPanelId[];
}

interface AgentNodeData {
  onSelectNode: (id: WorkflowPanelId) => void;
  activePanel: WorkflowPanelId | null;
  agentName?: string;
  modelLabel?: string;
  toolsCount?: number;
  useFileSearch?: boolean;
  completedSteps?: Set<WorkflowPanelId> | Record<WorkflowPanelId, boolean>;
  /** When set, only these panel ids are shown (e.g. LLM omits "workflow"). */
  panelOrder?: WorkflowPanelId[];
}

const HANDLES: { id: WorkflowPanelId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'details', label: 'Detalhes', icon: SparklesIcon },
  { id: 'model', label: 'Modelo de IA', icon: CpuChipIcon },
  { id: 'rag', label: 'Base de Conhecimento', icon: BookOpenIcon },
  { id: 'tools', label: 'Ferramentas', icon: WrenchScrewdriverIcon },
  { id: 'workflow', label: 'Agentes do fluxo', icon: SparklesIcon },
  { id: 'permissions', label: 'Papéis autorizados', icon: ShieldCheckIcon },
  { id: 'review', label: 'Revisão', icon: DocumentCheckIcon },
];

const NODE_WIDTH = 200;
const NODE_HEIGHT = 56;
const GAP = 80;

function WorkflowAgentNode({ data }: NodeProps) {
  const name = (data?.label as string) || 'Agente';
  return (
    <div className="rounded-xl border-2 bg-zinc-200/90 dark:bg-zinc-800/90 border-zinc-300 dark:border-zinc-700 shadow-lg min-w-[180px] px-4 py-3 flex items-center gap-2">
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !border-2 !bg-zinc-400 dark:!bg-zinc-500" />
      <CpuChipIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400 shrink-0" />
      <span className="text-sm font-semibold text-zinc-900 dark:text-white truncate flex-1">{name}</span>
      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !border-2 !bg-zinc-400 dark:!bg-zinc-500" />
    </div>
  );
}

/** Nó principal do fluxo (sequencial/loop/parallel) ao qual os subagentes são conectados */
function WorkflowMainNode({ data }: NodeProps) {
  const label = (data?.label as string) || 'Fluxo';
  const workflowType = (data?.workflowType as WorkflowType) || 'sequential';
  const onOpenPanel = data?.onOpenPanel as ((panelId: WorkflowPanelId) => void) | undefined;
  const openPanelId = (data?.openPanelId as WorkflowPanelId) || 'details';
  const typeLabel = workflowType === 'sequential' ? 'Sequencial' : workflowType === 'parallel' ? 'Paralelo' : 'Loop';
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onOpenPanel?.(openPanelId);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onOpenPanel?.(openPanelId);
        }
      }}
      className="rounded-xl border-2 bg-violet-100 dark:bg-violet-950/60 border-violet-400 dark:border-violet-600 shadow-lg min-w-[200px] px-4 py-3 flex items-center gap-2 cursor-pointer hover:bg-violet-200/80 dark:hover:bg-violet-900/50 transition-colors"
      aria-label={`Abrir painel de ${openPanelId}`}
    >
      {workflowType === 'parallel' ? (
        <ArrowsPointingOutIcon className="h-5 w-5 text-violet-600 dark:text-violet-400 shrink-0" />
      ) : (
        <QueueListIcon className="h-5 w-5 text-violet-600 dark:text-violet-400 shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-violet-600 dark:text-violet-400 font-medium">{typeLabel}</p>
        <span className="text-sm font-semibold text-zinc-900 dark:text-white truncate block">{label}</span>
      </div>
      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !border-2 !bg-violet-500 dark:!bg-violet-400" />
    </div>
  );
}

function isStepCompleted(completedSteps: AgentNodeData['completedSteps'], stepId: WorkflowPanelId): boolean {
  if (!completedSteps) return false;
  if (completedSteps instanceof Set) return completedSteps.has(stepId);
  return !!completedSteps[stepId];
}

function AgentNode({ data }: NodeProps) {
  const d = data as unknown as AgentNodeData;
  const onSelect = d?.onSelectNode;
  const activePanel = d?.activePanel ?? null;
  const agentName = d?.agentName?.trim() || 'Agente de IA';
  const modelLabel = d?.modelLabel;
  const toolsCount = d?.toolsCount ?? 0;
  const useFileSearch = d?.useFileSearch ?? false;
  const completedSteps = d?.completedSteps;
  const panelOrder = d?.panelOrder;
  const handlesToShow = panelOrder && panelOrder.length > 0
    ? HANDLES.filter((h) => panelOrder.includes(h.id))
    : HANDLES;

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
        {handlesToShow.map((h) => {
          const Icon = h.icon;
          const isSelected = activePanel === h.id;
          const completed = isStepCompleted(completedSteps, h.id);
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
              aria-label={completed ? `${h.label} (concluído)` : `Configurar ${h.label}`}
            >
              {completed ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 dark:bg-emerald-500 text-white" aria-hidden>
                  <CheckIcon className="h-3 w-3" />
                </span>
              ) : (
                <PlusCircleIcon className="h-3.5 w-3.5 shrink-0 opacity-80" />
              )}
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

const nodeTypes = { agent: AgentNode, workflowAgent: WorkflowAgentNode, workflowMain: WorkflowMainNode };

const defaultNodes: Node[] = [
  {
    id: 'agent',
    type: 'agent',
    position: { x: 120, y: 280 },
    data: {} as Record<string, unknown>,
    draggable: true,
  },
];

const defaultEdges: Edge[] = [];

const MAIN_NODE_ID = 'workflow-main';

function buildWorkflowNodesAndEdges(
  workflowType: WorkflowType,
  workflowAgents: WorkflowAgentItem[],
  mainAgentName?: string
): { nodes: Node[]; edges: Edge[] } {
  // Sem subagentes: apenas o nó principal (orquestrador). O usuário conecta subagentes na etapa "Agentes do fluxo".
  if (workflowAgents.length === 0) {
    const label = mainAgentName?.trim() || (workflowType === 'sequential' ? 'Agente sequencial' : workflowType === 'parallel' ? 'Agente paralelo' : 'Agente loop');
    return {
      nodes: [{
        id: MAIN_NODE_ID,
        type: 'workflowMain' as const,
        position: { x: 120, y: 280 },
        data: { label, workflowType },
        draggable: false,
      }],
      edges: [],
    };
  }
  const hasMain = !!mainAgentName;
  const mainNode: Node[] = hasMain
    ? [{
        id: MAIN_NODE_ID,
        type: 'workflowMain',
        position: { x: 120, y: 280 },
        data: { label: mainAgentName, workflowType },
        draggable: false,
      }]
    : [];
  const subNodes: Node[] = workflowAgents.map((a, i) => ({
    id: a.id,
    type: 'workflowAgent',
    position: { x: 120 + (hasMain ? 1 : 0) * (NODE_WIDTH + GAP) + i * (NODE_WIDTH + GAP), y: 280 },
    data: { label: a.name },
    draggable: true,
  }));
  const nodes = [...mainNode, ...subNodes];
  const edges: Edge[] = [];
  if (hasMain && subNodes.length > 0) {
    edges.push({
      id: `e-main-${subNodes[0].id}`,
      source: MAIN_NODE_ID,
      target: subNodes[0].id,
      type: 'smoothstep',
    });
  }
  for (let i = 0; i < workflowAgents.length - 1; i++) {
    edges.push({
      id: `e-${workflowAgents[i].id}-${workflowAgents[i + 1].id}`,
      source: workflowAgents[i].id,
      target: workflowAgents[i + 1].id,
      type: 'smoothstep',
    });
  }
  if (workflowType === 'loop' && workflowAgents.length > 0) {
    const lastId = workflowAgents[workflowAgents.length - 1].id;
    const firstId = workflowAgents[0].id;
    edges.push({
      id: `e-loop-${lastId}-${firstId}`,
      source: lastId,
      target: firstId,
      type: 'smoothstep',
    });
  }
  return { nodes, edges };
}

export default function AgentWorkflowCanvas({
  activePanel,
  onSelectNode,
  agentName,
  modelLabel,
  toolsCount = 0,
  useFileSearch = false,
  completedSteps,
  workflowType,
  workflowAgents = [],
  mainWorkflowAgentName,
  panelOrder,
}: AgentWorkflowCanvasProps) {
  const isWorkflowMode = workflowType && (workflowType === 'sequential' || workflowType === 'loop' || workflowType === 'parallel');
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(defaultEdges);

  const agentData: AgentNodeData = {
    onSelectNode,
    activePanel,
    agentName,
    modelLabel,
    toolsCount,
    useFileSearch,
    completedSteps,
    panelOrder,
  };

  useEffect(() => {
    if (isWorkflowMode) {
      const { nodes: wfNodes, edges: wfEdges } = buildWorkflowNodesAndEdges(
        workflowType!,
        workflowAgents,
        mainWorkflowAgentName ?? agentName ?? undefined
      );
      const nodesWithClick = wfNodes.map((n) => {
        if (n.id === MAIN_NODE_ID && n.data) {
          return {
            ...n,
            data: {
              ...n.data,
              onOpenPanel: onSelectNode,
              openPanelId: 'details' as WorkflowPanelId,
            },
          };
        }
        return n;
      });
      setNodes(nodesWithClick);
      setEdges(wfEdges);
      return;
    }
    setNodes(defaultNodes);
    setEdges(defaultEdges);
  }, [isWorkflowMode, workflowType, workflowAgents, mainWorkflowAgentName, agentName, onSelectNode]);

  useEffect(() => {
    if (isWorkflowMode) return;
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === 'agent' && n.type === 'agent') {
          return { ...n, data: { ...n.data, ...agentData } as Record<string, unknown> };
        }
        return n;
      })
    );
  }, [isWorkflowMode, activePanel, agentName, modelLabel, toolsCount, useFileSearch, onSelectNode, completedSteps, panelOrder]);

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
