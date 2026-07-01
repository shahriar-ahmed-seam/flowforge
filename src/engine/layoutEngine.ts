// ============================================================================
// Auto-Layout Engine
// Uses Dagre to calculate X/Y coordinates for flowchart nodes based on the
// directed graph structure. Handles spacing, nesting depth offsets, and
// ensures edges don't overlap.
// ============================================================================

import dagre from 'dagre';
import type { FlowNode, FlowEdge } from '../types';

export interface LayoutOptions {
  direction: 'TB' | 'LR'; // Top-to-Bottom or Left-to-Right
  nodeWidth: number;
  nodeHeight: number;
  rankSep: number;   // Vertical spacing between ranks
  nodeSep: number;   // Horizontal spacing between nodes in same rank
  edgeSep: number;   // Minimum spacing between edges
}

const DEFAULT_OPTIONS: LayoutOptions = {
  direction: 'TB',
  nodeWidth: 220,
  nodeHeight: 60,
  rankSep: 80,
  nodeSep: 50,
  edgeSep: 20,
};

// Node dimensions by type
function getNodeDimensions(node: FlowNode): { width: number; height: number } {
  const type = node.data.nodeType;
  switch (type) {
    case 'start':
    case 'end':
      return { width: 120, height: 48 };
    case 'ifCondition':
    case 'switchStatement':
      return { width: 240, height: 70 };
    case 'forLoop':
    case 'whileLoop':
    case 'doWhileLoop':
      return { width: 260, height: 60 };
    case 'functionDecl':
      return { width: 280, height: 64 };
    case 'merge':
      return { width: 40, height: 40 };
    case 'returnStatement':
      return { width: 180, height: 48 };
    default:
      // Process, declaration, expression, etc.
      return { width: 220, height: 56 };
  }
}

// ============================================================================
// MAIN: Apply Dagre auto-layout to nodes and edges
// ============================================================================
export function applyAutoLayout(
  nodes: FlowNode[],
  edges: FlowEdge[],
  options?: Partial<LayoutOptions>,
): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Create a new directed graph
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: opts.direction,
    ranksep: opts.rankSep,
    nodesep: opts.nodeSep,
    edgesep: opts.edgeSep,
    marginx: 40,
    marginy: 40,
  });
  g.setDefaultEdgeLabel(() => ({}));

  // Add nodes to the dagre graph
  for (const node of nodes) {
    const dims = getNodeDimensions(node);
    g.setNode(node.id, {
      width: dims.width,
      height: dims.height,
      label: node.data.label,
    });
  }

  // Add edges
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target, {
      label: edge.label ?? '',
      weight: edge.label === 'true' || edge.label === 'loop' ? 2 : 1,
      minlen: edge.animated ? 2 : 1, // Back-edges get more spacing
    });
  }

  // Run the layout algorithm
  dagre.layout(g);

  // Apply computed positions back to ReactFlow nodes
  const layoutedNodes: FlowNode[] = nodes.map(node => {
    const dagreNode = g.node(node.id);
    if (!dagreNode) return node;

    const dims = getNodeDimensions(node);
    return {
      ...node,
      position: {
        x: dagreNode.x - dims.width / 2,
        y: dagreNode.y - dims.height / 2,
      },
      measured: {
        width: dims.width,
        height: dims.height,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}
