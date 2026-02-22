/**
 * Workflow execution as a system event (not a chat message).
 * Used by WorkflowResultCard and WorkflowDetailsDrawer.
 */
export type WorkflowExecutionStatus = 'running' | 'completed' | 'error';
export type WorkflowExecutionType = 'parallel' | 'sequential' | 'loop';

export interface WorkflowAgentResult {
  id: string;
  name: string;
  status: 'completed' | 'error';
  summary: string;
}

export interface WorkflowExecution {
  id: string;
  objective: string;
  executionType: WorkflowExecutionType;
  status: WorkflowExecutionStatus;
  startedAt: number;
  finishedAt?: number;
  durationMs?: number;
  agents: WorkflowAgentResult[];
  finalSummary: string;
}
