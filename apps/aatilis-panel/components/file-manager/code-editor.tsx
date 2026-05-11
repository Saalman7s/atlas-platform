'use client';

import dynamic from 'next/dynamic';
import { loader } from '@monaco-editor/react';

loader.config({ paths: { vs: '/vs' } });

const MonacoEditor = dynamic(
  () => import('@monaco-editor/react'),
  {
    ssr: false,
    loading: () => (
      <div className="h-full flex items-center justify-center bg-[#1e1e1e] text-gray-400 text-sm">
        Loading editor...
      </div>
    ),
  }
);

interface CodeEditorProps {
  value: string;
  language?: string;
  onChange: (value: string) => void;
}

export function CodeEditor({ value, language = 'plaintext', onChange }: CodeEditorProps) {
  return (
    <div className="h-full border rounded-xl overflow-hidden" dir="ltr">
      <MonacoEditor
        height="100%"
        language={language}
        value={value}
        theme="vs-dark"
        onChange={(next) => onChange(next || '')}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          automaticLayout: true,
          scrollBeyondLastLine: false,
        }}
      />
    </div>
  );
}
