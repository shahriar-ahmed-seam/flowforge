// ============================================================================
// Main App Component
// Split-screen layout with bi-directional synchronization:
//   Code Editor (left) ↔ Flowchart Canvas (right)
// Changes in either panel propagate to the other in real-time.
// ============================================================================

import React, { useState, useCallback, useRef } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import CodeEditorPanel from './components/CodeEditorPanel';
import FlowchartPanel from './components/FlowchartPanel';
import BlockPalette from './components/BlockPalette';
import Hero from './components/Hero';
import { parseCodeToGraph, generateCodeFromGraph, applyAutoLayout } from './engine';
import type { FlowNode, FlowEdge } from './types';
import { BRAND, HERO_CREDIT } from './lib/brand';
import { readInitialCode, persistCode, buildShareUrl } from './lib/share';
import { SAMPLES } from './lib/samples';

// ---------------------------------------------------------------------------
// Default sample code to show on first load
// ---------------------------------------------------------------------------
const DEFAULT_CODE = `// 🔄 Bi-Directional Code ↔ Flowchart Engine
// Edit code here and watch the flowchart update!
// Or drag blocks from the palette onto the flowchart.

function fibonacci(n) {
  if (n <= 1) {
    return n;
  }

  let a = 0;
  let b = 1;

  for (let i = 2; i <= n; i++) {
    let temp = a + b;
    a = b;
    b = temp;
  }

  return b;
}

let result = fibonacci(10);
console.log("Fibonacci(10) =", result);

if (result > 50) {
  console.log("That's a big number!");
} else {
  console.log("That's a small number.");
}
`;

// ---------------------------------------------------------------------------
// Sync direction tracking to prevent infinite loops
// ---------------------------------------------------------------------------
type SyncSource = 'code' | 'graph' | 'none';

export default function App() {
  const [code, setCode] = useState(() => readInitialCode(DEFAULT_CODE));
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [isPaletteOpen, setIsPaletteOpen] = useState(true);
  const [parseError, setParseError] = useState<string | null>(null);
  const [stats, setStats] = useState({ nodes: 0, edges: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const syncSourceRef = useRef<SyncSource>('none');
  const initializedRef = useRef(false);
  const studioRef = useRef<HTMLDivElement>(null);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  // -------------------------------------------------------------------------
  // Code → Flowchart (forward parsing)
  // -------------------------------------------------------------------------
  const updateFlowchartFromCode = useCallback((newCode: string) => {
    if (syncSourceRef.current === 'graph') return; // Skip if graph triggered this

    syncSourceRef.current = 'code';
    try {
      const { nodes: rawNodes, edges: rawEdges } = parseCodeToGraph(newCode);

      // Check for parse errors
      if (rawNodes.length === 1 && rawNodes[0].id === 'error') {
        setParseError(rawNodes[0].data.label);
        syncSourceRef.current = 'none';
        return;
      }

      setParseError(null);

      // Apply auto-layout
      const { nodes: layoutedNodes, edges: layoutedEdges } = applyAutoLayout(rawNodes, rawEdges);

      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
      setStats({ nodes: layoutedNodes.length, edges: layoutedEdges.length });
    } catch (err: any) {
      setParseError(err.message);
    }

    syncSourceRef.current = 'none';
  }, []);

  // -------------------------------------------------------------------------
  // Flowchart → Code (reverse parsing)
  // -------------------------------------------------------------------------
  const updateCodeFromGraph = useCallback((newNodes: FlowNode[], newEdges: FlowEdge[]) => {
    if (syncSourceRef.current === 'code') return; // Skip if code triggered this

    syncSourceRef.current = 'graph';
    try {
      const generatedCode = generateCodeFromGraph({ nodes: newNodes, edges: newEdges });
      setCode(generatedCode);
      setNodes(newNodes);
      setEdges(newEdges);
      setStats({ nodes: newNodes.length, edges: newEdges.length });
    } catch (err: any) {
      console.error('Reverse parse error:', err);
    }
    syncSourceRef.current = 'none';
  }, []);

  // -------------------------------------------------------------------------
  // Handle code changes from the editor
  // -------------------------------------------------------------------------
  const handleCodeChange = useCallback(
    (newCode: string) => {
      setCode(newCode);
      updateFlowchartFromCode(newCode);
    },
    [updateFlowchartFromCode],
  );

  // -------------------------------------------------------------------------
  // Handle graph changes from the flowchart panel
  // -------------------------------------------------------------------------
  const handleGraphChange = useCallback(
    (newNodes: FlowNode[], newEdges: FlowEdge[]) => {
      updateCodeFromGraph(newNodes, newEdges);
    },
    [updateCodeFromGraph],
  );

  // -------------------------------------------------------------------------
  // Handle code insertion from palette
  // -------------------------------------------------------------------------
  const handleInsertCode = useCallback(
    (snippetCode: string) => {
      const newCode = code.trimEnd() + '\n\n' + snippetCode + '\n';
      setCode(newCode);
      updateFlowchartFromCode(newCode);
    },
    [code, updateFlowchartFromCode],
  );

  // -------------------------------------------------------------------------
  // Initial parse on mount
  // -------------------------------------------------------------------------
  React.useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      updateFlowchartFromCode(code);
    }
  }, [updateFlowchartFromCode, code]);

  React.useEffect(() => {
    persistCode(code);
  }, [code]);

  const scrollToStudio = () => studioRef.current?.scrollIntoView({ behavior: 'smooth' });

  const loadSample = useCallback((sampleCode: string) => {
    setCode(sampleCode);
    updateFlowchartFromCode(sampleCode);
    scrollToStudio();
  }, [updateFlowchartFromCode]);

  const copyCode = useCallback(async () => {
    try { await navigator.clipboard.writeText(code); flash('Code copied to clipboard'); }
    catch { flash('Copy failed'); }
  }, [code, flash]);

  const downloadCode = useCallback(() => {
    const blob = new Blob([code], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'flowforge.js'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [code]);

  const share = useCallback(async () => {
    const url = buildShareUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      window.history.replaceState(null, '', url);
      flash('Shareable link copied to clipboard');
    } catch { flash('Copy failed'); }
  }, [code, flash]);

  return (
    <div className="app-root">
      <Hero onLaunch={scrollToStudio} />

      {/* Header Bar */}
      <header className="app-header" ref={studioRef}>
        <div className="header-left">
          <div className="app-logo">
            <span className="logo-icon">⟷</span>
            <div className="logo-text">
              <h1>{BRAND.name}</h1>
              <span className="app-subtitle">Code ↔ Flowchart Studio</span>
            </div>
          </div>
        </div>
        <div className="header-center">
          {parseError && (
            <div className="parse-error">
              <span className="error-icon">⚠️</span>
              {parseError}
            </div>
          )}
        </div>
        <div className="header-right">
          <select
            className="sample-select"
            value=""
            onChange={(e) => {
              const s = SAMPLES.find((x) => x.name === e.target.value);
              if (s) loadSample(s.code);
            }}
          >
            <option value="" disabled>Load a sample…</option>
            {SAMPLES.map((s) => (
              <option key={s.name} value={s.name}>{s.name} · {s.blurb}</option>
            ))}
          </select>
          <div className="stats-badge">
            <span className="stat">{stats.nodes} nodes</span>
            <span className="stat-sep">·</span>
            <span className="stat">{stats.edges} edges</span>
          </div>
          <button className="tool-btn" onClick={copyCode} title="Copy code">Copy</button>
          <button className="tool-btn" onClick={downloadCode} title="Download .js">Download</button>
          <button className="tool-btn" onClick={share} title="Copy shareable link">Share</button>
          <button
            className={`tool-btn ${isPaletteOpen ? 'active' : ''}`}
            onClick={() => setIsPaletteOpen(!isPaletteOpen)}
            title="Toggle block palette"
          >
            🧩 Blocks
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="app-content">
        {/* Left: Code Editor */}
        <div className="panel-left">
          <CodeEditorPanel
            code={code}
            onChange={handleCodeChange}
          />
        </div>

        {/* Resizer */}
        <PanelResizer />

        {/* Right: Flowchart + optional palette */}
        <div className="panel-right">
          <ReactFlowProvider>
            <FlowchartPanel
              nodes={nodes}
              edges={edges}
              onNodesChange={setNodes}
              onEdgesChange={setEdges}
              onGraphChange={handleGraphChange}
            />
          </ReactFlowProvider>

          {/* Palette sidebar */}
          {isPaletteOpen && (
            <div className="palette-sidebar">
              <BlockPalette onInsertCode={handleInsertCode} />
            </div>
          )}
        </div>
      </div>

      <footer className="app-footer">
        <span>
          {BRAND.name} — {BRAND.tagline} Built by{' '}
          <a href="https://github.com/shahriar-ahmed-seam" target="_blank" rel="noreferrer">shahriar-ahmed-seam</a>.
        </span>
        <span className="app-footer-credit">
          Hero photo by{' '}
          <a href={HERO_CREDIT.href} target="_blank" rel="noreferrer">{HERO_CREDIT.author}</a> on{' '}
          <a href={HERO_CREDIT.platformHref} target="_blank" rel="noreferrer">{HERO_CREDIT.platform}</a>.
        </span>
      </footer>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

// ============================================================================
// Panel Resizer (draggable divider between code editor and flowchart)
// ============================================================================
function PanelResizer() {
  const resizerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const container = document.querySelector('.app-content') as HTMLElement;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const percentage = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(20, Math.min(80, percentage));

      const left = container.querySelector('.panel-left') as HTMLElement;
      const right = container.querySelector('.panel-right') as HTMLElement;
      if (left && right) {
        left.style.flex = `0 0 ${clamped}%`;
        right.style.flex = `0 0 ${100 - clamped - 0.5}%`;
      }
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, []);

  return (
    <div
      ref={resizerRef}
      className="panel-resizer"
      onMouseDown={onMouseDown}
    >
      <div className="resizer-handle" />
    </div>
  );
}
