'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  Bold,
  CodeSquare,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Underline as UnderlineIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
};

export function RichTextEditor({
  value,
  onChange,
  className,
  disabled = false,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  // track last value emitted internally to avoid overwriting cursor on re-render
  const lastEmitted = useRef<string>('');

  // set <p> as the paragraph separator so Enter produces <p> tags (not <div>) in all browsers
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand('defaultParagraphSeparator', false, 'p');
  }, []);

  // sync external value changes (e.g. form.reset) into the contentEditable div
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    // skip if value came from our own handleInput (avoids cursor jump)
    if (value === lastEmitted.current) return;
    // only update DOM if content actually differs
    if (el.innerHTML !== value) {
      el.innerHTML = value || '';
      lastEmitted.current = value;
    }
  }, [value]);

  const handleInput = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    lastEmitted.current = html;
    onChange(html);
  }, [onChange]);

  const execFormat = (command: string, arg?: string) => {
    editorRef.current?.focus();
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand(command, false, arg);
    handleInput();
  };

  const insertCode = () => {
    editorRef.current?.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const selectedText = range.toString();
    const code = document.createElement('code');
    code.textContent = selectedText || 'code';
    code.className = 'inline-code';
    range.deleteContents();
    range.insertNode(code);
    selection.collapseToEnd();
    handleInput();
  };

  const setLink = () => {
    const url = window.prompt('آدرس لینک را وارد کنید', 'https://');
    if (!url) return;
    execFormat('createLink', url);
  };

  return (
    <div className={cn('space-y-3', className)}>
      {/* نوار ابزار */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/30 p-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => execFormat('bold')}
          disabled={disabled}
          title="بولد (Ctrl+B)"
        >
          <Bold />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => execFormat('italic')}
          disabled={disabled}
          title="ایتالیک (Ctrl+I)"
        >
          <Italic />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => execFormat('underline')}
          disabled={disabled}
          title="زیرخط (Ctrl+U)"
        >
          <UnderlineIcon />
        </Button>
        <div className="h-5 w-px bg-border" />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => execFormat('insertUnorderedList')}
          disabled={disabled}
          title="لیست نقطه‌ای"
        >
          <List />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => execFormat('insertOrderedList')}
          disabled={disabled}
          title="لیست شماره‌دار"
        >
          <ListOrdered />
        </Button>
        <div className="h-5 w-px bg-border" />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={setLink}
          disabled={disabled}
          title="لینک"
        >
          <LinkIcon />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={insertCode}
          disabled={disabled}
          title="کد"
        >
          <CodeSquare />
        </Button>
      </div>

      {/* ناحیه ویرایش */}
      <div
        ref={editorRef}
        contentEditable={!disabled}
        suppressContentEditableWarning
        onInput={handleInput}
        dir="rtl"
        className={cn(
          'min-h-[220px] w-full rounded-lg border border-input bg-background px-4 py-3 text-sm leading-relaxed focus:outline-none focus:ring-1 focus:ring-ring',
          '[&_b]:font-bold [&_strong]:font-bold',
          '[&_i]:italic [&_em]:italic',
          '[&_u]:underline',
          '[&_ul]:list-disc [&_ul]:ms-6 [&_ol]:list-decimal [&_ol]:ms-6 [&_li]:my-0.5',
          '[&_a]:text-primary [&_a]:underline',
          '[&_.inline-code]:font-mono [&_.inline-code]:bg-muted [&_.inline-code]:px-1 [&_.inline-code]:rounded [&_.inline-code]:text-xs',
          '[&_pre]:font-mono [&_pre]:bg-muted [&_pre]:rounded-md [&_pre]:p-3 [&_pre]:text-xs [&_pre]:overflow-auto',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      />
    </div>
  );
}
