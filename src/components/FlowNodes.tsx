// ============================================================================
// Custom ReactFlow Node Components
// Each node type gets a distinct visual style to make the flowchart readable.
// ============================================================================

import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '../types';

// ---------------------------------------------------------------------------
// Terminal Node (Start / End / Return)
// ---------------------------------------------------------------------------
export const TerminalNode = memo(({ data }: NodeProps) => {
  const d = data as unknown as FlowNodeData;
  const isStart = d.nodeType === 'start';
  const isEnd = d.nodeType === 'end';
  const isReturn = d.nodeType === 'returnStatement';

  return (
    <div
      className={`flow-node terminal-node ${isStart ? 'start' : isEnd ? 'end' : 'return'}`}
      title={d.code ?? d.label}
    >
      {!isStart && <Handle type="target" position={Position.Top} />}
      <div className="node-icon">
        {isStart ? '▶' : isEnd ? '⏹' : '↩'}
      </div>
      <div className="node-label">{d.label}</div>
      {!isEnd && <Handle type="source" position={Position.Bottom} />}
    </div>
  );
});
TerminalNode.displayName = 'TerminalNode';

// ---------------------------------------------------------------------------
// Process Node (Declaration / Assignment / Expression)
// ---------------------------------------------------------------------------
export const ProcessNode = memo(({ data }: NodeProps) => {
  const d = data as unknown as FlowNodeData;
  return (
    <div className="flow-node process-node" title={d.code ?? d.label}>
      <Handle type="target" position={Position.Top} />
      <div className="node-icon">
        {d.nodeType === 'declaration' ? '📦' : d.nodeType === 'assignment' ? '✏️' : '⚡'}
      </div>
      <div className="node-label">{d.label}</div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
});
ProcessNode.displayName = 'ProcessNode';

// ---------------------------------------------------------------------------
// Diamond Node (If Condition / Switch)
// ---------------------------------------------------------------------------
export const DiamondNode = memo(({ data }: NodeProps) => {
  const d = data as unknown as FlowNodeData;
  const isSwitch = d.nodeType === 'switchStatement';
  return (
    <div className="flow-node diamond-node" title={d.code ?? d.label}>
      <Handle type="target" position={Position.Top} />
      <div className="diamond-shape">
        <div className="node-icon">{isSwitch ? '🔀' : '❓'}</div>
        <div className="node-label">{d.label}</div>
      </div>
      <Handle type="source" position={Position.Bottom} id="bottom" />
      <Handle type="source" position={Position.Left} id="left" />
      <Handle type="source" position={Position.Right} id="right" />
    </div>
  );
});
DiamondNode.displayName = 'DiamondNode';

// ---------------------------------------------------------------------------
// Loop Node (For / While / Do-While)
// ---------------------------------------------------------------------------
export const LoopNode = memo(({ data }: NodeProps) => {
  const d = data as unknown as FlowNodeData;
  return (
    <div className="flow-node loop-node" title={d.code ?? d.label}>
      <Handle type="target" position={Position.Top} />
      <div className="node-icon">🔄</div>
      <div className="node-label">{d.label}</div>
      <Handle type="source" position={Position.Bottom} id="bottom" />
      <Handle type="target" position={Position.Left} id="left" />
    </div>
  );
});
LoopNode.displayName = 'LoopNode';

// ---------------------------------------------------------------------------
// Function Node
// ---------------------------------------------------------------------------
export const FunctionNode = memo(({ data }: NodeProps) => {
  const d = data as unknown as FlowNodeData;
  return (
    <div className="flow-node function-node" title={d.code ?? d.label}>
      <Handle type="target" position={Position.Top} />
      <div className="node-icon">ƒ</div>
      <div className="node-label">{d.label}</div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
});
FunctionNode.displayName = 'FunctionNode';

// ---------------------------------------------------------------------------
// Merge Node (tiny dot where branches converge)
// ---------------------------------------------------------------------------
export const MergeNode = memo(({ data: _data }: NodeProps) => {
  return (
    <div className="flow-node merge-node">
      <Handle type="target" position={Position.Top} />
      <div className="merge-dot" />
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
});
MergeNode.displayName = 'MergeNode';

// ---------------------------------------------------------------------------
// Export the nodeTypes map for ReactFlow
// ---------------------------------------------------------------------------
export const nodeTypes = {
  terminalNode: TerminalNode,
  processNode: ProcessNode,
  diamondNode: DiamondNode,
  loopNode: LoopNode,
  functionNode: FunctionNode,
  mergeNode: MergeNode,
};
