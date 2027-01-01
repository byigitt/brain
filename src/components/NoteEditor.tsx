import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';
import { openUrl } from '@tauri-apps/plugin-opener';
import { useSettings } from '../contexts/SettingsContext';
import { blocksText, blocksTitle, parseBlocks } from '../lib/noteText';
import type { Note } from '../types';
import { Glass } from './Glass';

const SAVE_DELAY_MS = 300;
const WORDS_PER_MINUTE = 200;
const ZOOM_MIN = 50;
const ZOOM_MAX = 200;
const ZOOM_STEP = 5;

export interface NoteEditorHandle {
  /** Reports an edit that is still waiting for the save delay. */
  flush: () => void;
  focus: () => void;
}

interface NoteEditorProps {
  ref: React.Ref<NoteEditorHandle>;
  note: Note;
  zoom: number;
  onEdit: (id: string, title: string, content: string) => void;
  onZoom: React.Dispatch<React.SetStateAction<number>>;
}

const measure = (blocks: unknown[]) => {
  const text = blocksText(blocks);
  return { words: text.split(/\s+/).filter(Boolean).length, characters: text.length };
};

const count = (value: number, unit: string) =>
  `${value.toLocaleString('en-US')} ${unit}${value === 1 ? '' : 's'}`;

/** Editor for one note. Give it `key={note.id}`: undo history is per note. */
export function NoteEditor({
  ref,
  note,
  zoom,
  onEdit,
  onZoom,
}: NoteEditorProps) {
  const { theme } = useSettings().settings;
  const editor = useCreateBlockNote({
    initialContent: parseBlocks(note.content) ?? [
      { type: 'heading', props: { level: 1 } },
      { type: 'paragraph' },
    ],
    links: {
      onClick: event => {
        const href = (event.target as Element).closest('a')?.href;
        if (href) void openUrl(href);
      },
    },
  });
  const [stats, setStats] = useState(() => measure(editor.document));
  const reportedContent = useRef<string | null>(null);
  reportedContent.current ??= JSON.stringify(editor.document);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);

  const flush = () => {
    if (saveTimer.current === undefined) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = undefined;

    const blocks = editor.document;
    const content = JSON.stringify(blocks);
    if (content === reportedContent.current) return;
    reportedContent.current = content;
    onEdit(note.id, blocksTitle(blocks), content);
  };

  const handleChange = () => {
    setStats(measure(editor.document));
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  useImperativeHandle(ref, () => ({ flush, focus: () => editor.focus() }));

  useEffect(() => {
    if (!note.content) editor.focus();
    return () => clearTimeout(saveTimer.current);
    // Only when the note is opened.
  }, [editor]);

  // React's onWheel is passive, so it can't stop the scroll.
  useEffect(() => {
    const container = scrollRef.current!;
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const step = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
      onZoom(value => Math.min(Math.max(value + step, ZOOM_MIN), ZOOM_MAX));
    };
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [onZoom]);

  const createdAt = note.createdAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <>
      <div className="note-scroll" ref={scrollRef}>
        <div className="note-page" style={{ '--editor-zoom': zoom / 100 } as React.CSSProperties}>
          <BlockNoteView editor={editor} theme={theme} onChange={handleChange} />
        </div>
      </div>

      <Glass className="note-stats">
        {zoom !== 100 && <span>{zoom}%</span>}
        {note.tags?.map(tag => <span key={tag}>#{tag}</span>)}
        <span>{createdAt}</span>
        <span>{count(stats.words, 'word')}</span>
        <span>{count(stats.characters, 'character')}</span>
        <span>{Math.ceil(stats.words / WORDS_PER_MINUTE)} min read</span>
      </Glass>
    </>
  );
}
