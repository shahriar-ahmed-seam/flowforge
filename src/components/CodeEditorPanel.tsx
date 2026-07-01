// ============================================================================
// Code Editor Panel
// Monaco Editor instance configured for JavaScript/TypeScript with a dark
// theme. Debounces changes before sending to the parent for AST parsing.
// ============================================================================

import React, { useRef, useCallback } from 'react';
import Editor, { type OnMount, type OnChange } from '@monaco-editor/react';
import type * as monacoEditor from 'monaco-editor';

interface CodeEditorPanelProps {
  code: string;
  onChange: (code: string) => void;
  language?: string;
}

export default function CodeEditorPanel({
  code,
  onChange,
  language = 'javascript',
}: CodeEditorPanelProps) {
  const editorRef = useRef<monacoEditor.editor.IStandaloneCodeEditor | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;

    // Define a clean dark theme matching our UI
    monaco.editor.defineTheme('flowchartDark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c084fc' },
        { token: 'string', foreground: '34d399' },
        { token: 'number', foreground: 'fb923c' },
        { token: 'type', foreground: '60a5fa' },
        { token: 'identifier', foreground: 'e2e8f0' },
        { token: 'delimiter', foreground: '94a3b8' },
      ],
      colors: {
        'editor.background': '#0f172a',
        'editor.foreground': '#e2e8f0',
        'editorLineNumber.foreground': '#475569',
        'editorLineNumber.activeForeground': '#94a3b8',
        'editor.selectionBackground': '#334155',
        'editor.lineHighlightBackground': '#1e293b',
        'editorCursor.foreground': '#38bdf8',
        'editor.inactiveSelectionBackground': '#1e293b',
        'editorWidget.background': '#1e293b',
        'editorWidget.border': '#334155',
        'editorSuggestWidget.background': '#1e293b',
        'editorSuggestWidget.border': '#334155',
        'editorSuggestWidget.highlightForeground': '#38bdf8',
        'editorSuggestWidget.selectedBackground': '#334155',
        'scrollbar.shadow': '#00000000',
        'scrollbarSlider.background': '#33415580',
        'scrollbarSlider.hoverBackground': '#475569',
        'scrollbarSlider.activeBackground': '#64748b',
      },
    });
    monaco.editor.setTheme('flowchartDark');

    // Editor settings
    editor.updateOptions({
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
      fontLigatures: true,
      lineHeight: 22,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      tabSize: 2,
      renderLineHighlight: 'gutter',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      padding: { top: 16, bottom: 16 },
      bracketPairColorization: { enabled: true },
      guides: {
        bracketPairs: true,
        indentation: true,
      },
    });
  }, []);

  const handleChange: OnChange = useCallback(
    (value) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onChange(value ?? '');
      }, 400); // 400ms debounce
    },
    [onChange],
  );

  // Expose a way to set editor value externally without triggering onChange loop
  React.useEffect(() => {
    if (editorRef.current) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== code) {
        // Preserve cursor position
        const position = editorRef.current.getPosition();
        editorRef.current.setValue(code);
        if (position) editorRef.current.setPosition(position);
      }
    }
  }, [code]);

  return (
    <div className="code-editor-panel">
      <div className="editor-header">
        <div className="editor-title">
          <span className="editor-icon">📝</span>
          Code Editor
        </div>
        <div className="editor-language">{language.toUpperCase()}</div>
      </div>
      <div className="editor-container">
        <Editor
          height="100%"
          language={language}
          value={code}
          onMount={handleMount}
          onChange={handleChange}
          loading={
            <div className="editor-loading">
              <div className="loading-spinner" />
              Loading editor...
            </div>
          }
          options={{
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
