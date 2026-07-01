// ============================================================================
// AST Parser Module
// Parses JavaScript/TypeScript code into an AST using Acorn, then transforms
// the AST into an array of nodes and edges for the visual graph renderer.
// ============================================================================

import * as acorn from 'acorn';
import type {
  FlowNode,
  FlowEdge,
  FlowNodeData,
  FlowNodeType,
  ConversionContext,
} from '../types';

// ---------------------------------------------------------------------------
// Helper: create a unique node ID
// ---------------------------------------------------------------------------
function makeId(ctx: ConversionContext): string {
  return `node_${ctx.nodeCounter++}`;
}

// ---------------------------------------------------------------------------
// Helper: create a FlowNode
// ---------------------------------------------------------------------------
function createNode(
  ctx: ConversionContext,
  nodeType: FlowNodeType,
  label: string,
  code?: string,
): FlowNode {
  const id = makeId(ctx);
  const node: FlowNode = {
    id,
    type: getReactFlowType(nodeType),
    position: { x: 0, y: 0 }, // Layout engine will set real positions
    data: {
      label,
      nodeType,
      code: code ?? label,
      depth: ctx.depth,
    },
  };
  ctx.nodes.push(node);
  return node;
}

// ---------------------------------------------------------------------------
// Map our node types to ReactFlow custom node type names
// ---------------------------------------------------------------------------
function getReactFlowType(nodeType: FlowNodeType): string {
  switch (nodeType) {
    case 'start':
    case 'end':
      return 'terminalNode';
    case 'ifCondition':
      return 'diamondNode';
    case 'forLoop':
    case 'whileLoop':
    case 'doWhileLoop':
      return 'loopNode';
    case 'switchStatement':
      return 'diamondNode';
    case 'functionDecl':
      return 'functionNode';
    case 'returnStatement':
      return 'terminalNode';
    case 'merge':
      return 'mergeNode';
    default:
      return 'processNode';
  }
}

// ---------------------------------------------------------------------------
// Helper: create an edge
// ---------------------------------------------------------------------------
function createEdge(
  ctx: ConversionContext,
  source: string,
  target: string,
  label?: string,
  animated?: boolean,
): FlowEdge {
  const edge: FlowEdge = {
    id: `edge_${source}_${target}_${label ?? ''}`,
    source,
    target,
    label,
    animated: animated ?? false,
    type: 'smoothstep',
    style: { stroke: label === 'false' ? '#ef4444' : label === 'true' ? '#22c55e' : '#64748b', strokeWidth: 2 },
    labelStyle: { fill: '#e2e8f0', fontWeight: 600, fontSize: 11 },
    labelBgStyle: { fill: '#1e293b', fillOpacity: 0.85 },
  };
  ctx.edges.push(edge);
  return edge;
}

// ---------------------------------------------------------------------------
// Truncate long expressions for display
// ---------------------------------------------------------------------------
function truncate(text: string, max = 48): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 3) + '...';
}

// ---------------------------------------------------------------------------
// Extract source text for a node
// ---------------------------------------------------------------------------
function src(node: acorn.AnyNode, code: string): string {
  return code.slice((node as any).start, (node as any).end);
}

// ============================================================================
// MAIN: Parse code → AST → { nodes, edges }
// ============================================================================
export function parseCodeToGraph(code: string): { nodes: FlowNode[]; edges: FlowEdge[] } {
  // Parse with Acorn (loose module parsing, latest ecma)
  let ast: acorn.Program;
  try {
    ast = acorn.parse(code, {
      ecmaVersion: 'latest',
      sourceType: 'module',
      locations: true,
    });
  } catch (err: any) {
    // Return an error node if parsing fails
    return {
      nodes: [
        {
          id: 'error',
          type: 'processNode',
          position: { x: 0, y: 0 },
          data: {
            label: `Parse Error: ${err.message}`,
            nodeType: 'expression',
            code: '',
          },
        },
      ],
      edges: [],
    };
  }

  const ctx: ConversionContext = {
    nodes: [],
    edges: [],
    nodeCounter: 0,
    depth: 0,
  };

  // Start node
  const startNode = createNode(ctx, 'start', 'Start');

  // Walk the body
  const lastId = walkStatements(ctx, ast.body as acorn.Statement[], startNode.id, code);

  // End node
  const endNode = createNode(ctx, 'end', 'End');
  if (lastId) {
    createEdge(ctx, lastId, endNode.id);
  }

  return { nodes: ctx.nodes, edges: ctx.edges };
}

// ============================================================================
// Recursive walker: process an array of statements, chain them sequentially,
// and return the ID of the last node (to connect the next sibling).
// ============================================================================
function walkStatements(
  ctx: ConversionContext,
  stmts: acorn.Statement[],
  prevId: string,
  code: string,
): string {
  let currentPrev = prevId;

  for (const stmt of stmts) {
    const result = walkStatement(ctx, stmt, currentPrev, code);
    if (result) {
      currentPrev = result;
    }
  }

  return currentPrev;
}

// ============================================================================
// Walk a single statement and return the exit node ID
// ============================================================================
function walkStatement(
  ctx: ConversionContext,
  stmt: acorn.Statement,
  prevId: string,
  code: string,
): string {
  switch (stmt.type) {
    // -- Variable declarations -----------------------------------------------
    case 'VariableDeclaration':
      return handleVariableDeclaration(ctx, stmt as any, prevId, code);

    // -- Expression statements -----------------------------------------------
    case 'ExpressionStatement':
      return handleExpressionStatement(ctx, stmt as any, prevId, code);

    // -- If statements -------------------------------------------------------
    case 'IfStatement':
      return handleIfStatement(ctx, stmt as any, prevId, code);

    // -- For loops -----------------------------------------------------------
    case 'ForStatement':
      return handleForStatement(ctx, stmt as any, prevId, code);

    // -- For...in / For...of -------------------------------------------------
    case 'ForInStatement':
    case 'ForOfStatement':
      return handleForInOfStatement(ctx, stmt as any, prevId, code);

    // -- While loops ---------------------------------------------------------
    case 'WhileStatement':
      return handleWhileStatement(ctx, stmt as any, prevId, code);

    // -- Do-while loops ------------------------------------------------------
    case 'DoWhileStatement':
      return handleDoWhileStatement(ctx, stmt as any, prevId, code);

    // -- Switch statements ---------------------------------------------------
    case 'SwitchStatement':
      return handleSwitchStatement(ctx, stmt as any, prevId, code);

    // -- Function declarations -----------------------------------------------
    case 'FunctionDeclaration':
      return handleFunctionDeclaration(ctx, stmt as any, prevId, code);

    // -- Return statements ---------------------------------------------------
    case 'ReturnStatement':
      return handleReturnStatement(ctx, stmt as any, prevId, code);

    // -- Try/Catch -----------------------------------------------------------
    case 'TryStatement':
      return handleTryStatement(ctx, stmt as any, prevId, code);

    // -- Throw ---------------------------------------------------------------
    case 'ThrowStatement': {
      const throwNode = createNode(ctx, 'throwStatement', `throw ${truncate(src((stmt as any).argument, code))}`, src(stmt, code));
      createEdge(ctx, prevId, throwNode.id);
      return throwNode.id;
    }

    // -- Break / Continue ----------------------------------------------------
    case 'BreakStatement': {
      const br = createNode(ctx, 'breakStatement', 'break', 'break;');
      createEdge(ctx, prevId, br.id);
      return br.id;
    }
    case 'ContinueStatement': {
      const cont = createNode(ctx, 'continueStatement', 'continue', 'continue;');
      createEdge(ctx, prevId, cont.id);
      return cont.id;
    }

    // -- Block statement (just unwrap) ---------------------------------------
    case 'BlockStatement':
      return walkStatements(ctx, (stmt as any).body, prevId, code);

    // -- Fallback for any other statement ------------------------------------
    default: {
      const raw = src(stmt, code);
      const generic = createNode(ctx, 'expression', truncate(raw), raw);
      createEdge(ctx, prevId, generic.id);
      return generic.id;
    }
  }
}

// ============================================================================
// Handler: VariableDeclaration
// ============================================================================
function handleVariableDeclaration(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const kind: string = stmt.kind; // let, const, var
  const parts = stmt.declarations.map((d: any) => {
    const name = src(d.id, code);
    const init = d.init ? ` = ${truncate(src(d.init, code), 32)}` : '';
    return `${name}${init}`;
  });
  const label = `${kind} ${parts.join(', ')}`;
  const node = createNode(ctx, 'declaration', truncate(label), src(stmt, code));
  createEdge(ctx, prevId, node.id);
  return node.id;
}

// ============================================================================
// Handler: ExpressionStatement
// ============================================================================
function handleExpressionStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const expr = stmt.expression;
  let nodeType: FlowNodeType = 'expression';
  let label = truncate(src(expr, code));

  if (expr.type === 'AssignmentExpression') {
    nodeType = 'assignment';
    label = truncate(src(expr, code));
  } else if (expr.type === 'CallExpression') {
    label = truncate(src(expr, code));
  }

  const node = createNode(ctx, nodeType, label, src(stmt, code));
  createEdge(ctx, prevId, node.id);
  return node.id;
}

// ============================================================================
// Handler: IfStatement (recursive for else-if chains)
// ============================================================================
function handleIfStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const testSrc = src(stmt.test, code);
  const condNode = createNode(ctx, 'ifCondition', truncate(`if (${testSrc})`), `if (${testSrc})`);
  createEdge(ctx, prevId, condNode.id);

  // Merge point after both branches
  const mergeNode = createNode(ctx, 'merge', '•');

  // TRUE branch (consequent)
  ctx.depth++;
  const trueBranch = stmt.consequent.type === 'BlockStatement'
    ? walkStatements(ctx, stmt.consequent.body, condNode.id, code)
    : walkStatement(ctx, stmt.consequent, condNode.id, code);
  ctx.depth--;

  // Relabel the first edge of true branch
  const trueEdge = ctx.edges.find(e => e.source === condNode.id && e.target !== mergeNode.id);
  if (trueEdge) trueEdge.label = 'true';

  createEdge(ctx, trueBranch, mergeNode.id);

  // FALSE branch (alternate)
  if (stmt.alternate) {
    ctx.depth++;
    const falseBranch = stmt.alternate.type === 'BlockStatement'
      ? walkStatements(ctx, stmt.alternate.body, condNode.id, code)
      : walkStatement(ctx, stmt.alternate, condNode.id, code);
    ctx.depth--;

    const falseEdge = ctx.edges.find(
      e => e.source === condNode.id && e.target !== mergeNode.id && e.label !== 'true',
    );
    if (falseEdge) falseEdge.label = 'false';

    createEdge(ctx, falseBranch, mergeNode.id);
  } else {
    // No else → direct edge from condition to merge
    createEdge(ctx, condNode.id, mergeNode.id, 'false');
  }

  return mergeNode.id;
}

// ============================================================================
// Handler: ForStatement
// ============================================================================
function handleForStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  // Init
  let initLabel = '';
  if (stmt.init) {
    initLabel = truncate(src(stmt.init, code));
  }

  // Test
  const testLabel = stmt.test ? src(stmt.test, code) : 'true';

  // Update
  const updateLabel = stmt.update ? src(stmt.update, code) : '';

  const headerLabel = `for (${initLabel}; ${truncate(testLabel)}; ${truncate(updateLabel)})`;
  const loopNode = createNode(ctx, 'forLoop', truncate(headerLabel), headerLabel);
  createEdge(ctx, prevId, loopNode.id);

  // Merge after loop
  const mergeNode = createNode(ctx, 'merge', '•');

  // Exit edge (false)
  createEdge(ctx, loopNode.id, mergeNode.id, 'done');

  // Body
  ctx.depth++;
  const bodyExit = stmt.body.type === 'BlockStatement'
    ? walkStatements(ctx, stmt.body.body, loopNode.id, code)
    : walkStatement(ctx, stmt.body, loopNode.id, code);
  ctx.depth--;

  // Label the entry-to-body edge
  const bodyEntryEdge = ctx.edges.find(
    e => e.source === loopNode.id && e.target !== mergeNode.id && !e.label,
  );
  if (bodyEntryEdge) bodyEntryEdge.label = 'loop';

  // Back edge
  createEdge(ctx, bodyExit, loopNode.id, 'next', true);

  return mergeNode.id;
}

// ============================================================================
// Handler: ForInStatement / ForOfStatement
// ============================================================================
function handleForInOfStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const keyword = stmt.type === 'ForInStatement' ? 'in' : 'of';
  const left = src(stmt.left, code).replace(/;$/, '');
  const right = src(stmt.right, code);
  const headerLabel = `for (${truncate(left)} ${keyword} ${truncate(right)})`;
  const loopNode = createNode(ctx, 'forLoop', truncate(headerLabel), headerLabel);
  createEdge(ctx, prevId, loopNode.id);

  const mergeNode = createNode(ctx, 'merge', '•');
  createEdge(ctx, loopNode.id, mergeNode.id, 'done');

  ctx.depth++;
  const bodyExit = stmt.body.type === 'BlockStatement'
    ? walkStatements(ctx, stmt.body.body, loopNode.id, code)
    : walkStatement(ctx, stmt.body, loopNode.id, code);
  ctx.depth--;

  const bodyEntryEdge = ctx.edges.find(
    e => e.source === loopNode.id && e.target !== mergeNode.id && !e.label,
  );
  if (bodyEntryEdge) bodyEntryEdge.label = 'loop';

  createEdge(ctx, bodyExit, loopNode.id, 'next', true);
  return mergeNode.id;
}

// ============================================================================
// Handler: WhileStatement
// ============================================================================
function handleWhileStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const testSrc = src(stmt.test, code);
  const loopNode = createNode(ctx, 'whileLoop', truncate(`while (${testSrc})`), `while (${testSrc})`);
  createEdge(ctx, prevId, loopNode.id);

  const mergeNode = createNode(ctx, 'merge', '•');
  createEdge(ctx, loopNode.id, mergeNode.id, 'done');

  ctx.depth++;
  const bodyExit = stmt.body.type === 'BlockStatement'
    ? walkStatements(ctx, stmt.body.body, loopNode.id, code)
    : walkStatement(ctx, stmt.body, loopNode.id, code);
  ctx.depth--;

  const bodyEntryEdge = ctx.edges.find(
    e => e.source === loopNode.id && e.target !== mergeNode.id && !e.label,
  );
  if (bodyEntryEdge) bodyEntryEdge.label = 'loop';

  createEdge(ctx, bodyExit, loopNode.id, 'next', true);
  return mergeNode.id;
}

// ============================================================================
// Handler: DoWhileStatement
// ============================================================================
function handleDoWhileStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const testSrc = src(stmt.test, code);
  const bodyEntryNode = createNode(ctx, 'doWhileLoop', 'do', 'do');
  createEdge(ctx, prevId, bodyEntryNode.id);

  ctx.depth++;
  const bodyExit = stmt.body.type === 'BlockStatement'
    ? walkStatements(ctx, stmt.body.body, bodyEntryNode.id, code)
    : walkStatement(ctx, stmt.body, bodyEntryNode.id, code);
  ctx.depth--;

  const condNode = createNode(ctx, 'whileLoop', truncate(`while (${testSrc})`), `while (${testSrc})`);
  createEdge(ctx, bodyExit, condNode.id);

  const mergeNode = createNode(ctx, 'merge', '•');
  createEdge(ctx, condNode.id, mergeNode.id, 'done');
  createEdge(ctx, condNode.id, bodyEntryNode.id, 'loop', true);

  return mergeNode.id;
}

// ============================================================================
// Handler: SwitchStatement
// ============================================================================
function handleSwitchStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const discSrc = src(stmt.discriminant, code);
  const switchNode = createNode(ctx, 'switchStatement', truncate(`switch (${discSrc})`), `switch (${discSrc})`);
  createEdge(ctx, prevId, switchNode.id);

  const mergeNode = createNode(ctx, 'merge', '•');

  for (const caseClause of stmt.cases) {
    const isDefault = !caseClause.test;
    const caseLabel = isDefault ? 'default' : `case ${truncate(src(caseClause.test, code))}`;
    const caseNode = createNode(ctx, 'caseClause', caseLabel, caseLabel);
    createEdge(ctx, switchNode.id, caseNode.id, isDefault ? 'default' : truncate(src(caseClause.test, code), 20));

    ctx.depth++;
    const caseExit = walkStatements(ctx, caseClause.consequent, caseNode.id, code);
    ctx.depth--;

    createEdge(ctx, caseExit, mergeNode.id);
  }

  return mergeNode.id;
}

// ============================================================================
// Handler: FunctionDeclaration
// ============================================================================
function handleFunctionDeclaration(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const name = stmt.id ? stmt.id.name : '<anonymous>';
  const params = stmt.params.map((p: any) => src(p, code)).join(', ');
  const funcNode = createNode(ctx, 'functionDecl', `function ${name}(${truncate(params, 30)})`, src(stmt, code));
  createEdge(ctx, prevId, funcNode.id);

  // Walk function body
  ctx.depth++;
  const bodyExit = walkStatements(ctx, stmt.body.body, funcNode.id, code);
  ctx.depth--;

  // Implicit end-of-function merges back
  const funcEnd = createNode(ctx, 'merge', `end ${name}`);
  createEdge(ctx, bodyExit, funcEnd.id);

  return funcEnd.id;
}

// ============================================================================
// Handler: ReturnStatement
// ============================================================================
function handleReturnStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const retLabel = stmt.argument ? `return ${truncate(src(stmt.argument, code))}` : 'return';
  const retNode = createNode(ctx, 'returnStatement', retLabel, src(stmt, code));
  createEdge(ctx, prevId, retNode.id);
  return retNode.id;
}

// ============================================================================
// Handler: TryStatement
// ============================================================================
function handleTryStatement(
  ctx: ConversionContext,
  stmt: any,
  prevId: string,
  code: string,
): string {
  const tryNode = createNode(ctx, 'tryBlock', 'try', 'try');
  createEdge(ctx, prevId, tryNode.id);

  const mergeNode = createNode(ctx, 'merge', '•');

  // Try body
  ctx.depth++;
  const tryExit = walkStatements(ctx, stmt.block.body, tryNode.id, code);
  ctx.depth--;
  createEdge(ctx, tryExit, mergeNode.id);

  // Catch
  if (stmt.handler) {
    const param = stmt.handler.param ? src(stmt.handler.param, code) : '';
    const catchNode = createNode(ctx, 'catchBlock', `catch (${param})`, `catch (${param})`);
    createEdge(ctx, tryNode.id, catchNode.id, 'error');

    ctx.depth++;
    const catchExit = walkStatements(ctx, stmt.handler.body.body, catchNode.id, code);
    ctx.depth--;
    createEdge(ctx, catchExit, mergeNode.id);
  }

  // Finally (treated as normal continuation)
  if (stmt.finalizer) {
    const finalNode = createNode(ctx, 'expression', 'finally', 'finally');
    createEdge(ctx, mergeNode.id, finalNode.id);

    ctx.depth++;
    const finExit = walkStatements(ctx, stmt.finalizer.body, finalNode.id, code);
    ctx.depth--;

    const finalMerge = createNode(ctx, 'merge', '•');
    createEdge(ctx, finExit, finalMerge.id);
    return finalMerge.id;
  }

  return mergeNode.id;
}
