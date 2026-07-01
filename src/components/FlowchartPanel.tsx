// ============================================================================
// Flowchart Panel Component
// Renders the ReactFlow canvas with custom nodes, minimap, controls,
// and drag-and-drop support for adding new nodes from the palette.
// ============================================================================

import React, { useCallback, useRef } from 'react';
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
  getNodesBounds,
  getViewportForBounds,
  type Connection,
  type OnConnect,
  type Node,
  type Edge,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng } from 'html-to-image';

import { nodeTypes } from './FlowNodes';
import type { FlowNode, FlowEdge, FlowNodeData, FlowNodeType } from '../types';

interface FlowchartPanelProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  onNodesChange: (nodes: FlowNode[]) => void;
  onEdgesChange: (edges: FlowEdge[]) => void;
  onGraphChange: (nodes: FlowNode[], edges: FlowEdge[]) => void;
}

export default function FlowchartPanel({
  nodes: externalNodes,
  edges: externalEdges,
  onNodesChange: _onNodesChange,
  onEdgesChange: _onEdgesChange,
  onGraphChange,
}: FlowchartPanelProps) {
  const [nodes, setNodes, onNodesChangeInternal] = useNodesState(externalNodes as Node[]);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState(externalEdges as Edge[]);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { getNodes } = useReactFlow();

  // Rasterise the current graph to a downloadable PNG.
  const exportPng = useCallback(() => {
    const rfNodes = getNodes();
    if (rfNodes.length === 0) return;
    const bounds = getNodesBounds(rfNodes);
    const pad = 80;
    const width = Math.max(bounds.width + pad * 2, 640);
    const height = Math.max(bounds.height + pad * 2, 480);
    const viewport = getViewportForBounds(bounds, width, height, 0.4, 2, pad);
    const viewportEl = reactFlowWrapper.current?.querySelector<HTMLElement>('.react-flow__viewport');
    if (!viewportEl) return;

    void toPng(viewportEl, {
      backgroundColor: '#0b0f1e',
      width,
      height,
      style: {
        width: `${width}px`,
        height: `${height}px`,
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
      },
    }).then((dataUrl) => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'flowforge-diagram.png';
      a.click();
    });
  }, [getNodes]);

  // Sync external nodes/edges when they change
  React.useEffect(() => {
    setNodes(externalNodes as Node[]);
  }, [externalNodes, setNodes]);

  React.useEffect(() => {
    setEdges(externalEdges as Edge[]);
  }, [externalEdges, setEdges]);

  // Handle new connections drawn by the user
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const newEdge: FlowEdge = {
        id: `edge_${connection.source}_${connection.target}_user`,
        source: connection.source!,
        target: connection.target!,
        type: 'smoothstep',
        style: { stroke: '#64748b', strokeWidth: 2 },
        animated: false,
      };
      setEdges(eds => addEdge(newEdge, eds));
      // Notify parent
      setTimeout(() => {
        onGraphChange(nodes as FlowNode[], [...edges, newEdge] as FlowEdge[]);
      }, 100);
    },
    [setEdges, onGraphChange, nodes, edges],
  );

  // Handle drop from palette
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const dataStr = event.dataTransfer.getData('application/flownode');
      if (!dataStr) return;

      const blockData = JSON.parse(dataStr) as {
        type: FlowNodeType;
        label: string;
        defaultCode: string;
      };

      const bounds = reactFlowWrapper.current?.getBoundingClientRect();
      if (!bounds) return;

      const newNode: FlowNode = {
        id: `user_${Date.now()}`,
        type: getReactFlowNodeType(blockData.type),
        position: {
          x: event.clientX - bounds.left - 100,
          y: event.clientY - bounds.top - 30,
        },
        data: {
          label: blockData.label,
          nodeType: blockData.type,
          code: blockData.defaultCode,
          isUserAdded: true,
        },
      };

      setNodes(nds => [...nds, newNode as Node]);
      setTimeout(() => {
        onGraphChange([...nodes, newNode] as FlowNode[], edges as FlowEdge[]);
      }, 100);
    },
    [setNodes, onGraphChange, nodes, edges],
  );

  // Node deletion
  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      const deletedIds = new Set(deleted.map(n => n.id));
      const remainingNodes = nodes.filter(n => !deletedIds.has(n.id));
      const remainingEdges = edges.filter(
        e => !deletedIds.has(e.source) && !deletedIds.has(e.target),
      );
      setTimeout(() => onGraphChange(remainingNodes as FlowNode[], remainingEdges as FlowEdge[]), 50);
    },
    [nodes, edges, onGraphChange],
  );

  return (
    <div className="flowchart-panel" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChangeInternal}
        onEdgesChange={onEdgesChangeInternal}
        onConnect={onConnect}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onNodesDelete={onNodesDelete}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={3}
        defaultEdgeOptions={{
          type: 'smoothstep',
          style: { strokeWidth: 2 },
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#334155"
        />
        <Controls
          showInteractive={true}
          className="flow-controls"
        />
        <MiniMap
          nodeColor={(node) => {
            const data = node.data as unknown as FlowNodeData;
            switch (data.nodeType) {
              case 'start': return '#22c55e';
              case 'end': return '#ef4444';
              case 'ifCondition': return '#f59e0b';
              case 'forLoop':
              case 'whileLoop':
              case 'doWhileLoop': return '#8b5cf6';
              case 'functionDecl': return '#3b82f6';
              case 'merge': return '#475569';
              default: return '#06b6d4';
            }
          }}
          maskColor="rgba(15, 23, 42, 0.7)"
          className="flow-minimap"
        />
        <Panel position="top-left" className="flow-toolbar">
          <button className="flow-tool-btn" onClick={exportPng} title="Export flowchart as PNG">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            PNG
          </button>
        </Panel>
        <Panel position="top-right" className="flow-legend">
          <div className="legend-title">Node Types</div>
          <div className="legend-item"><span className="legend-dot start" /> Start/End</div>
          <div className="legend-item"><span className="legend-dot condition" /> Condition</div>
          <div className="legend-item"><span className="legend-dot loop" /> Loop</div>
          <div className="legend-item"><span className="legend-dot process" /> Process</div>
          <div className="legend-item"><span className="legend-dot function" /> Function</div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

// Map our node type to ReactFlow node type name
function getReactFlowNodeType(type: FlowNodeType): string {
  switch (type) {
    case 'start':
    case 'end':
    case 'returnStatement':
      return 'terminalNode';
    case 'ifCondition':
    case 'switchStatement':
      return 'diamondNode';
    case 'forLoop':
    case 'whileLoop':
    case 'doWhileLoop':
      return 'loopNode';
    case 'functionDecl':
      return 'functionNode';
    case 'merge':
      return 'mergeNode';
    default:
      return 'processNode';
  }
}
