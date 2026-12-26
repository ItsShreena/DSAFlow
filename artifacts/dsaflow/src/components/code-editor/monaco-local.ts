// -----------------------------------------------------------------------
// Bundles Monaco with the app instead of letting @monaco-editor/react fetch it
// from a CDN at runtime. Without this, the editor never appears when the
// student is offline, on a network that blocks the CDN, or behind an ad blocker.
//
// Only the core editor and Java highlighting are included (not every language
// Monaco supports), and this module is imported on demand by CodeEditor, so
// the cost is paid only when someone opens a practice problem.
// -----------------------------------------------------------------------
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/languages/definitions/java/register';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';

// Java has no language-service worker (only the generic editor worker is needed).
(self as unknown as { MonacoEnvironment: { getWorker: () => Worker } }).MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
};

loader.config({ monaco });
