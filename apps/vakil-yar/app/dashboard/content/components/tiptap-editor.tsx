'use client'

// ویرایشگر محتوای مقاله — TipTap (starter-kit + link + underline)، همان نسخه‌های
// shaback/frontend/package.json تا واگرایی نخوریم. توجه: خروجی این کامپوننت (HTML خام)
// امن نیست و هرگز مستقیم رندر نمی‌شود — پاک‌سازی allow-list همیشه در سرور
// (lib/content/sanitize.ts) پیش از ذخیره انجام می‌شود؛ این‌جا فقط تجربه‌ی نگارش است.
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Link as LinkIcon, List, ListOrdered, Quote, Code, Heading2,
} from 'lucide-react'
import { Button } from '@atlas/ui'
import { cn } from '@/lib/utils'

interface TiptapEditorProps {
  value: string
  onChange: (html: string) => void
  disabled?: boolean
}

export function TiptapEditor({ value, onChange, disabled = false }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer nofollow' },
      }),
    ],
    content: value,
    editable: !disabled,
    // جلوگیری از هشدار hydration در Next.js (رندر اول باید فقط سمت کلاینت باشد)
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: 'prose prose-sm dark:prose-invert max-w-none min-h-[240px] focus:outline-none',
      },
    },
  })

  if (!editor) return null

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('آدرس لینک را وارد کنید', previousUrl || 'https://')
    if (url === null) return
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  const toolbarItems: { icon: React.ComponentType<{ className?: string }>; title: string; isActive: boolean; onClick: () => void }[] = [
    { icon: Bold, title: 'بولد', isActive: editor.isActive('bold'), onClick: () => editor.chain().focus().toggleBold().run() },
    { icon: Italic, title: 'ایتالیک', isActive: editor.isActive('italic'), onClick: () => editor.chain().focus().toggleItalic().run() },
    { icon: UnderlineIcon, title: 'زیرخط', isActive: editor.isActive('underline'), onClick: () => editor.chain().focus().toggleUnderline().run() },
    { icon: Strikethrough, title: 'خط‌خورده', isActive: editor.isActive('strike'), onClick: () => editor.chain().focus().toggleStrike().run() },
    { icon: Heading2, title: 'تیتر', isActive: editor.isActive('heading', { level: 2 }), onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { icon: List, title: 'فهرست نقطه‌ای', isActive: editor.isActive('bulletList'), onClick: () => editor.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, title: 'فهرست شماره‌دار', isActive: editor.isActive('orderedList'), onClick: () => editor.chain().focus().toggleOrderedList().run() },
    { icon: Quote, title: 'نقل‌قول', isActive: editor.isActive('blockquote'), onClick: () => editor.chain().focus().toggleBlockquote().run() },
    { icon: Code, title: 'کد', isActive: editor.isActive('code'), onClick: () => editor.chain().focus().toggleCode().run() },
    { icon: LinkIcon, title: 'لینک', isActive: editor.isActive('link'), onClick: setLink },
  ]

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-input bg-muted/30 p-2">
        {toolbarItems.map(({ icon: Icon, title, isActive, onClick }) => (
          <Button
            key={title}
            type="button"
            size="icon"
            variant={isActive ? 'primary' : 'ghost'}
            title={title}
            disabled={disabled}
            onClick={onClick}
          >
            <Icon className="size-4" />
          </Button>
        ))}
      </div>
      <div
        className={cn(
          'rounded-lg border border-input p-3',
          disabled && 'pointer-events-none opacity-60'
        )}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
