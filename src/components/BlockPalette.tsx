// ============================================================================
// Block Palette Component
// A sidebar of draggable flowchart blocks the user can drop onto the canvas.
// Dropping a block adds it to the graph AND generates code on the left.
// ============================================================================

import React from 'react';
import type { PaletteBlock, FlowNodeType } from '../types';

// ---------------------------------------------------------------------------
// Available palette blocks
// ---------------------------------------------------------------------------
const PALETTE_BLOCKS: PaletteBlock[] = [
  {
    type: 'declaration',
    label: 'Variable',
    icon: '📦',
    defaultCode: 'let x = 0;',
    category: 'data',
  },
  {
    type: 'assignment',
    label: 'Assignment',
    icon: '✏️',
    defaultCode: 'x = x + 1;',
    category: 'data',
  },
  {
    type: 'expression',
    label: 'Expression',
    icon: '⚡',
    defaultCode: 'console.log(x);',
    category: 'data',
  },
  {
    type: 'ifCondition',
    label: 'If / Else',
    icon: '❓',
    defaultCode: 'if (x > 0) {\n  // true branch\n} else {\n  // false branch\n}',
    category: 'control',
  },
  {
    type: 'forLoop',
    label: 'For Loop',
    icon: '🔄',
    defaultCode: 'for (let i = 0; i < 10; i++) {\n  // loop body\n}',
    category: 'loop',
  },
  {
    type: 'whileLoop',
    label: 'While Loop',
    icon: '🔁',
    defaultCode: 'while (condition) {\n  // loop body\n}',
    category: 'loop',
  },
  {
    type: 'doWhileLoop',
    label: 'Do-While',
    icon: '🔃',
    defaultCode: 'do {\n  // loop body\n} while (condition);',
    category: 'loop',
  },
  {
    type: 'switchStatement',
    label: 'Switch',
    icon: '🔀',
    defaultCode: 'switch (value) {\n  case 1:\n    break;\n  default:\n    break;\n}',
    category: 'control',
  },
  {
    type: 'functionDecl',
    label: 'Function',
    icon: 'ƒ',
    defaultCode: 'function myFunc(param) {\n  return param;\n}',
    category: 'function',
  },
  {
    type: 'returnStatement',
    label: 'Return',
    icon: '↩',
    defaultCode: 'return result;',
    category: 'function',
  },
  {
    type: 'tryBlock',
    label: 'Try/Catch',
    icon: '🛡️',
    defaultCode: 'try {\n  // try block\n} catch (err) {\n  // handle error\n}',
    category: 'control',
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface BlockPaletteProps {
  onInsertCode: (code: string) => void;
}

export default function BlockPalette({ onInsertCode }: BlockPaletteProps) {
  const categories = [
    { key: 'control', label: 'Control Flow', icon: '🔷' },
    { key: 'loop', label: 'Loops', icon: '🔶' },
    { key: 'data', label: 'Data', icon: '🟢' },
    { key: 'function', label: 'Functions', icon: '🟣' },
  ];

  const onDragStart = (
    event: React.DragEvent,
    block: PaletteBlock,
  ) => {
    event.dataTransfer.setData(
      'application/flownode',
      JSON.stringify({
        type: block.type,
        label: block.label,
        defaultCode: block.defaultCode,
      }),
    );
    event.dataTransfer.effectAllowed = 'move';
  };

  const onClickInsert = (block: PaletteBlock) => {
    onInsertCode(block.defaultCode);
  };

  return (
    <div className="block-palette">
      <div className="palette-header">
        <span className="palette-icon">🧩</span>
        Block Palette
      </div>
      <div className="palette-hint">
        Drag blocks onto the flowchart or click to insert code
      </div>
      <div className="palette-categories">
        {categories.map(cat => (
          <div key={cat.key} className="palette-category">
            <div className="category-header">
              <span>{cat.icon}</span> {cat.label}
            </div>
            <div className="category-blocks">
              {PALETTE_BLOCKS.filter(b => b.category === cat.key).map(block => (
                <div
                  key={block.type}
                  className={`palette-block palette-block-${block.category}`}
                  draggable
                  onDragStart={e => onDragStart(e, block)}
                  onClick={() => onClickInsert(block)}
                  title={`Drag or click to add: ${block.label}`}
                >
                  <span className="block-icon">{block.icon}</span>
                  <span className="block-label">{block.label}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
