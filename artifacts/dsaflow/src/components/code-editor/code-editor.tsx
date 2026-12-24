import { useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type * as MonacoTypes from 'monaco-editor';
import { Check, ClipboardCopy, Play, RotateCcw, WandSparkles } from 'lucide-react';
import { formatJavaCode } from './java-formatter';
import type { SupportedLanguage } from './code-editor-types';

const LANGUAGE_LABEL: Record<SupportedLanguage, string> = { java: 'Java' };
const MONACO_LANGUAGE_ID: Record<SupportedLanguage, string> = { java: 'java' };

export type CodeEditorProps = {
  /** Current editor contents (controlled). */
  value: string;
  /** The original starter code — what "Reset" restores. */
  defaultValue: string;
  language?: SupportedLanguage;
  onChange: (nextValue: string) => void;
  onRun: () => void;
  isRunning?: boolean;
  height?: string | number;
};

/**
 * A self-contained, reusable Java code editor: Monaco under the hood, plus a
 * small toolbar for formatting, copying, resetting, and running. It knows
 * nothing about problems, judges, or test cases — callers own that via
 * `onChange`/`onRun` and whatever they do with the result.
 */
export function CodeEditor({
  value,
  defaultValue,
  language = 'java',
  onChange,
  onRun,
  isRunning = false,
  height = '100%',
}: CodeEditorProps) {
  const [copied, setCopied] = useState(false);

  const handleMount: OnMount = (editorInstance: MonacoTypes.editor.IStandaloneCodeEditor) => {
    editorInstance.updateOptions({ tabSize: 4 });
  };

  const handleFormat = () => {
    onChange(formatJavaCode(value));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied (no permission, non-secure context).
      // There's nothing useful to recover into here — just skip the toast.
    }
  };

  const handleReset = () => {
    onChange(defaultValue);
  };

  return (
    <div className="code-editor" data-testid="card-code-editor">
      <div className="code-editor-toolbar">
        <span className="code-editor-language-tag" data-testid="text-code-editor-language">{LANGUAGE_LABEL[language]}</span>
        <div className="code-editor-actions">
          <button type="button" className="code-editor-action" onClick={handleFormat} disabled={isRunning} data-testid="button-format-code">
            <WandSparkles size={13} /> Format
          </button>
          <button type="button" className="code-editor-action" onClick={handleCopy} disabled={isRunning} data-testid="button-copy-code">
            {copied ? <Check size={13} /> : <ClipboardCopy size={13} />} {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="code-editor-action" onClick={handleReset} disabled={isRunning} data-testid="button-reset-code">
            <RotateCcw size={13} /> Reset
          </button>
          <button type="button" className="code-editor-action run" onClick={onRun} disabled={isRunning} data-testid="button-run-code">
            <Play size={13} /> {isRunning ? 'Running…' : 'Run'}
          </button>
        </div>
      </div>
      <div className="code-editor-surface" style={{ height }}>
        <Editor
          language={MONACO_LANGUAGE_ID[language]}
          theme="vs-dark"
          value={value}
          onChange={(next) => onChange(next ?? '')}
          onMount={handleMount}
          loading={<div className="code-editor-loading" data-testid="status-code-editor-loading">Loading editor…</div>}
          options={{
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, monospace",
            lineNumbers: 'on',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            insertSpaces: true,
            renderLineHighlight: 'line',
            padding: { top: 14, bottom: 14 },
            scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
            readOnly: isRunning,
            wordWrap: 'off',
            ariaLabel: `${LANGUAGE_LABEL[language]} code editor`,
          }}
        />
      </div>
    </div>
  );
}
