'use client';

import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Braces, Italic, Link2, List, Shuffle } from 'lucide-react';
import { useEffect } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export const VARIABLES = [
  { token: '{{firstName|there}}', label: 'First name (fallback "there")' },
  { token: '{{lastName}}', label: 'Last name' },
  { token: '{{company|your team}}', label: 'Company (fallback "your team")' },
  { token: '{{title}}', label: 'Job title' },
  { token: '{{city}}', label: 'City (custom field)' },
  { token: '{{industry}}', label: 'Industry (custom field)' },
  { token: '{{senderFirstName}}', label: 'Your first name' },
  { token: '{{unsubscribeUrl}}', label: 'Unsubscribe link URL' },
];

/** Rich-text email body (TipTap). Variables and spintax are plain text the backend renders. */
export function EmailEditor({
  value,
  onChange,
  disabled,
  label,
}: {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  label: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({ placeholder: 'Hi {{firstName|there}}, …' }),
    ],
    content: value,
    editorProps: { attributes: { 'aria-label': label, class: 'tiptap px-3 py-2 text-sm' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  // Keep the editor in sync when the value is replaced from outside (e.g. after a save).
  useEffect(() => {
    if (
      editor &&
      !editor.isFocused &&
      value !== editor.getHTML() &&
      !(value === '' && editor.isEmpty)
    ) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);
  useEffect(() => editor?.setEditable(!disabled), [editor, disabled]);

  const btn = (active: boolean) =>
    cn(
      'rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40',
      active && 'bg-accent text-foreground',
    );

  return (
    <div className="rounded-md border border-input bg-card shadow-xs focus-within:outline-2 focus-within:outline-ring">
      <div
        className="flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1"
        role="toolbar"
        aria-label={`${label} formatting`}
      >
        <button
          type="button"
          className={btn(Boolean(editor?.isActive('bold')))}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          disabled={disabled}
          aria-label="Bold"
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          className={btn(Boolean(editor?.isActive('italic')))}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          disabled={disabled}
          aria-label="Italic"
        >
          <Italic className="size-3.5" />
        </button>
        <button
          type="button"
          className={btn(Boolean(editor?.isActive('bulletList')))}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          disabled={disabled}
          aria-label="Bullet list"
        >
          <List className="size-3.5" />
        </button>
        <button
          type="button"
          className={btn(Boolean(editor?.isActive('link')))}
          disabled={disabled}
          aria-label="Link"
          onClick={() => {
            if (!editor) return;
            if (editor.isActive('link')) return void editor.chain().focus().unsetLink().run();
            const url = window.prompt('Link URL', 'https://');
            if (url && /^https?:\/\//.test(url))
              editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
          }}
        >
          <Link2 className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(btn(false), 'flex items-center gap-1 text-xs')}
              disabled={disabled}
            >
              <Braces className="size-3.5" /> Variable
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {VARIABLES.map((v) => (
              <DropdownMenuItem
                key={v.token}
                onSelect={() => editor?.chain().focus().insertContent(v.token).run()}
              >
                <code className="text-xs">{v.token}</code>
                <span className="ml-2 text-xs text-muted-foreground">{v.label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          type="button"
          className={cn(btn(false), 'flex items-center gap-1 text-xs')}
          disabled={disabled}
          onClick={() => editor?.chain().focus().insertContent('{Hi|Hello|Hey}').run()}
          title="Spintax: one option is picked per contact"
        >
          <Shuffle className="size-3.5" /> Spintax
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
