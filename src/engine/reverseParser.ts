// ============================================================================
// Reverse Parser Module
// Takes a flowchart graph state (nodes + edges) and generates valid,
// formatted TypeScript/JavaScript code by walking the graph topology.
// ============================================================================

import type { FlowNode, FlowEdge, GraphState } from '../types';

// ---------------------------------------------------------------------------
// Build adjacency from edges
// ---------------------------------------------------------------------------
interface AdjEntry {
  targetId: string;
  label?: string;
}

function buildAdjacencyList(edges: FlowEdge[]): Map<string, AdjEntry[]> {
  const adj = new Map<string, AdjEntry[]>();
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    adj.get(edge.source)!.push({ targetId: edge.target, label: edge.label as string | undefined });
  }
  return adj;
}

// ---------------------------------------------------------------------------
// Find the start node
// ---------------------------------------------------------------------------
function findStartNode(nodes: FlowNode[]): FlowNode | undefined {
  return nodes.find(n => n.data.nodeType === 'start');
}

// ---------------------------------------------------------------------------
// Look up a node by ID
// ---------------------------------------------------------------------------
function nodeById(nodes: FlowNode[], id: string): FlowNode | undefined {
  return nodes.find(n => n.id === id);
}

// ============================================================================
// MAIN: Generate code from graph state
// ============================================================================
export function generateCodeFromGraph(state: GraphState): string {
  const { nodes, edges } = state;
  if (nodes.length === 0) return '// Empty flowchart\n';

  const adj = buildAdjacencyList(edges);
  const start = findStartNode(nodes);
  if (!start) return '// No start node found\n';

  const visited = new Set<string>();
  const lines: string[] = [];

  walkNode(start.id, nodes, adj, visited, lines, 0);

  return lines.join('\n') + '\n';
}

// ============================================================================
// Recursive graph walker → code lines
// ============================================================================
function walkNode(
  nodeId: string,
  nodes: FlowNode[],
  adj: Map<string, AdjEntry[]>,
  visited: Set<string>,
  lines: string[],
  indent: number,
): void {
  if (visited.has(nodeId)) return;
  visited.add(nodeId);

  const node = nodeById(nodes, nodeId);
  if (!node) return;

  const pad = '  '.repeat(indent);
  const data = node.data;
  const children = adj.get(nodeId) ?? [];

  switch (data.nodeType) {
    // -- Start / End / Merge: skip, just follow edges -----------------------
    case 'start':
    case 'end':
    case 'merge': {
      for (const child of children) {
        walkNode(child.targetId, nodes, adj, visited, lines, indent);
      }
      break;
    }

    // -- Variable declaration -----------------------------------------------
    case 'declaration': {
      const code = data.code ?? data.label;
      lines.push(`${pad}${ensureSemicolon(code)}`);
      followNonLoopChildren(children, nodes, adj, visited, lines, indent);
      break;
    }

    // -- Assignment / Expression --------------------------------------------
    case 'assignment':
    case 'expression': {
      const code = data.code ?? data.label;
      // Don't emit "try", "finally", etc. as code — they are structural
      if (code !== 'try' && code !== 'finally') {
        lines.push(`${pad}${ensureSemicolon(code)}`);
      }
      followNonLoopChildren(children, nodes, adj, visited, lines, indent);
      break;
    }

    // -- If / Else ----------------------------------------------------------
    case 'ifCondition': {
      const condition = extractCondition(data.code ?? data.label, 'if');
      const trueChild = children.find(c => c.label === 'true');
      const falseChild = children.find(c => c.label === 'false');

      lines.push(`${pad}if (${condition}) {`);

      if (trueChild) {
        walkBranch(trueChild.targetId, nodes, adj, visited, lines, indent + 1);
      }

      if (falseChild) {
        const falseNode = nodeById(nodes, falseChild.targetId);
        if (falseNode && falseNode.data.nodeType !== 'merge') {
          // Check if the false branch leads to another if (else-if chain)
          if (falseNode.data.nodeType === 'ifCondition') {
            const elseCondition = extractCondition(falseNode.data.code ?? falseNode.data.label, 'if');
            lines.push(`${pad}} else if (${elseCondition}) {`);
            visited.add(falseNode.id);
            const falseChildren = adj.get(falseNode.id) ?? [];
            const innerTrue = falseChildren.find(c => c.label === 'true');
            if (innerTrue) {
              walkBranch(innerTrue.targetId, nodes, adj, visited, lines, indent + 1);
            }
            const innerFalse = falseChildren.find(c => c.label === 'false');
            if (innerFalse) {
              const innerFalseNode = nodeById(nodes, innerFalse.targetId);
              if (innerFalseNode && innerFalseNode.data.nodeType !== 'merge') {
                lines.push(`${pad}} else {`);
                walkBranch(innerFalse.targetId, nodes, adj, visited, lines, indent + 1);
              }
            }
          } else {
            lines.push(`${pad}} else {`);
            walkBranch(falseChild.targetId, nodes, adj, visited, lines, indent + 1);
          }
        }
      }

      lines.push(`${pad}}`);

      // Follow to merge node
      const mergeTarget = findMergeTarget(children, nodes, adj);
      if (mergeTarget) {
        walkNode(mergeTarget, nodes, adj, visited, lines, indent);
      }
      break;
    }

    // -- For loop -----------------------------------------------------------
    case 'forLoop': {
      const header = data.code ?? data.label;
      const cleanHeader = header.endsWith(')') ? header : `${header})`;
      lines.push(`${pad}${cleanHeader} {`);

      const bodyChild = children.find(c => c.label === 'loop');
      if (bodyChild) {
        walkBranch(bodyChild.targetId, nodes, adj, visited, lines, indent + 1);
      }

      lines.push(`${pad}}`);

      const doneChild = children.find(c => c.label === 'done');
      if (doneChild) {
        walkNode(doneChild.targetId, nodes, adj, visited, lines, indent);
      }
      break;
    }

    // -- While loop ---------------------------------------------------------
    case 'whileLoop': {
      const condition = extractCondition(data.code ?? data.label, 'while');
      lines.push(`${pad}while (${condition}) {`);

      const bodyChild = children.find(c => c.label === 'loop');
      if (bodyChild) {
        walkBranch(bodyChild.targetId, nodes, adj, visited, lines, indent + 1);
      }

      lines.push(`${pad}}`);

      const doneChild = children.find(c => c.label === 'done');
      if (doneChild) {
        walkNode(doneChild.targetId, nodes, adj, visited, lines, indent);
      }
      break;
    }

    // -- Do-while loop ------------------------------------------------------
    case 'doWhileLoop': {
      lines.push(`${pad}do {`);

      for (const child of children) {
        walkBranch(child.targetId, nodes, adj, visited, lines, indent + 1);
      }

      // The while condition follows this in the graph
      break;
    }

    // -- Switch statement ---------------------------------------------------
    case 'switchStatement': {
      const disc = extractCondition(data.code ?? data.label, 'switch');
      lines.push(`${pad}switch (${disc}) {`);

      for (const child of children) {
        const caseNode = nodeById(nodes, child.targetId);
        if (caseNode && caseNode.data.nodeType === 'caseClause') {
          const caseLabel = caseNode.data.label;
          if (caseLabel === 'default') {
            lines.push(`${pad}  default:`);
          } else {
            lines.push(`${pad}  ${caseLabel}:`);
          }
          visited.add(caseNode.id);
          const caseChildren = adj.get(caseNode.id) ?? [];
          for (const cc of caseChildren) {
            walkBranch(cc.targetId, nodes, adj, visited, lines, indent + 2);
          }
          lines.push(`${pad}    break;`);
        }
      }

      lines.push(`${pad}}`);

      const mergeTarget = findMergeFromCases(children, nodes, adj);
      if (mergeTarget) {
        walkNode(mergeTarget, nodes, adj, visited, lines, indent);
      }
      break;
    }

    // -- Function declaration -----------------------------------------------
    case 'functionDecl': {
      const header = data.code ?? data.label;
      // If we have the full function source, just emit the header
      const funcHeader = header.includes('{') ? header.split('{')[0].trim() : header;
      lines.push(`${pad}${funcHeader} {`);

      for (const child of children) {
        walkBranch(child.targetId, nodes, adj, visited, lines, indent + 1);
      }

      lines.push(`${pad}}`);
      break;
    }

    // -- Return statement ---------------------------------------------------
    case 'returnStatement': {
      const code = data.code ?? data.label;
      lines.push(`${pad}${ensureSemicolon(code)}`);
      // Don't follow edges after return
      break;
    }

    // -- Break / Continue ---------------------------------------------------
    case 'breakStatement':
      lines.push(`${pad}break;`);
      break;
    case 'continueStatement':
      lines.push(`${pad}continue;`);
      break;

    // -- Try / Catch --------------------------------------------------------
    case 'tryBlock': {
      lines.push(`${pad}try {`);
      const normalChild = children.find(c => c.label !== 'error');
      const errorChild = children.find(c => c.label === 'error');

      if (normalChild) {
        walkBranch(normalChild.targetId, nodes, adj, visited, lines, indent + 1);
      }

      if (errorChild) {
        const catchNode = nodeById(nodes, errorChild.targetId);
        if (catchNode) {
          const catchLabel = catchNode.data.code ?? catchNode.data.label;
          lines.push(`${pad}} ${catchLabel} {`);
          visited.add(catchNode.id);
          const catchChildren = adj.get(catchNode.id) ?? [];
          for (const cc of catchChildren) {
            walkBranch(cc.targetId, nodes, adj, visited, lines, indent + 1);
          }
        }
      }

      lines.push(`${pad}}`);

      const mergeTarget = findMergeTarget(children, nodes, adj);
      if (mergeTarget) {
        walkNode(mergeTarget, nodes, adj, visited, lines, indent);
      }
      break;
    }

    case 'catchBlock': {
      // Handled by tryBlock
      for (const child of children) {
        walkNode(child.targetId, nodes, adj, visited, lines, indent);
      }
      break;
    }

    case 'throwStatement': {
      const code = data.code ?? data.label;
      lines.push(`${pad}${ensureSemicolon(code)}`);
      followNonLoopChildren(children, nodes, adj, visited, lines, indent);
      break;
    }

    // -- Case clause (handled by switch) ------------------------------------
    case 'caseClause': {
      for (const child of children) {
        walkNode(child.targetId, nodes, adj, visited, lines, indent);
      }
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Walk until we hit a merge node or already-visited node
// ---------------------------------------------------------------------------
function walkBranch(
  nodeId: string,
  nodes: FlowNode[],
  adj: Map<string, AdjEntry[]>,
  visited: Set<string>,
  lines: string[],
  indent: number,
): void {
  const node = nodeById(nodes, nodeId);
  if (!node) return;
  if (node.data.nodeType === 'merge') return; // Stop at merge
  walkNode(nodeId, nodes, adj, visited, lines, indent);
}

// ---------------------------------------------------------------------------
// Follow children that aren't loop-back edges
// ---------------------------------------------------------------------------
function followNonLoopChildren(
  children: AdjEntry[],
  nodes: FlowNode[],
  adj: Map<string, AdjEntry[]>,
  visited: Set<string>,
  lines: string[],
  indent: number,
): void {
  for (const child of children) {
    if (child.label === 'next') continue; // skip loop-back edges
    walkNode(child.targetId, nodes, adj, visited, lines, indent);
  }
}

// ---------------------------------------------------------------------------
// Find the merge node that branches converge to
// ---------------------------------------------------------------------------
function findMergeTarget(
  children: AdjEntry[],
  nodes: FlowNode[],
  adj: Map<string, AdjEntry[]>,
): string | null {
  // BFS to find the nearest merge node
  const queue: string[] = [];
  for (const child of children) {
    queue.push(child.targetId);
  }

  const seen = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);

    const node = nodeById(nodes, id);
    if (!node) continue;
    if (node.data.nodeType === 'merge') return id;

    const next = adj.get(id) ?? [];
    for (const n of next) {
      queue.push(n.targetId);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Find merge from switch cases
// ---------------------------------------------------------------------------
function findMergeFromCases(
  children: AdjEntry[],
  nodes: FlowNode[],
  adj: Map<string, AdjEntry[]>,
): string | null {
  for (const child of children) {
    const caseNode = nodeById(nodes, child.targetId);
    if (!caseNode) continue;
    const caseChildren = adj.get(caseNode.id) ?? [];
    const result = findMergeTarget(caseChildren, nodes, adj);
    if (result) return result;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Extract the condition from labels like "if (x > 0)" → "x > 0"
// ---------------------------------------------------------------------------
function extractCondition(label: string, keyword: string): string {
  const regex = new RegExp(`^${keyword}\\s*\\((.+)\\)$`);
  const match = label.match(regex);
  return match ? match[1] : label;
}

// ---------------------------------------------------------------------------
// Ensure a statement ends with semicolon
// ---------------------------------------------------------------------------
function ensureSemicolon(code: string): string {
  const trimmed = code.trim();
  if (trimmed.endsWith(';') || trimmed.endsWith('}') || trimmed.endsWith('{')) return trimmed;
  return trimmed + ';';
}
