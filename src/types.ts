// ============================================================================
// Type definitions for the Bi-Directional Code-to-Flowchart Engine
// ============================================================================

import type { Node, Edge } from '@xyflow/react';

// -- Graph Node Types --------------------------------------------------------

export type FlowNodeType =
  | 'start'
  | 'end'
  | 'declaration'
  | 'assignment'
  | 'expression'
  | 'ifCondition'
  | 'forLoop'
  | 'whileLoop'
  | 'doWhileLoop'
  | 'switchStatement'
  | 'caseClause'
  | 'functionDecl'
  | 'returnStatement'
  | 'breakStatement'
  | 'continueStatement'
  | 'tryBlock'
  | 'catchBlock'
  | 'throwStatement'
  | 'merge';

export interface FlowNodeData {
  [key: string]: unknown;
  label: string;
  nodeType: FlowNodeType;
  code?: string;
  /** For if-conditions: which branch is this edge? */
  astNodeType?: string;
  /** Nesting depth for layout */
  depth?: number;
  /** Whether this is user-added from drag-drop palette */
  isUserAdded?: boolean;
}

export type FlowNode = Node<FlowNodeData, string>;
export type FlowEdge = Edge & {
  label?: string;
  animated?: boolean;
};

// -- AST-to-Graph conversion context -----------------------------------------

export interface ConversionContext {
  nodes: FlowNode[];
  edges: FlowEdge[];
  nodeCounter: number;
  depth: number;
}

// -- Reverse-parser: flowchart JSON → code -----------------------------------

export interface GraphState {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

// -- Palette block definition ------------------------------------------------

export interface PaletteBlock {
  type: FlowNodeType;
  label: string;
  icon: string;
  defaultCode: string;
  category: 'control' | 'data' | 'loop' | 'function';
}
