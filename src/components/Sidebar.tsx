import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronsUpDown,
  Command,
  FileText,
  Search,
  Settings,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { getNotesFolder } from '../lib/storage';
import type { Note } from '../types';
import { BrainMark } from './BrainMark';

interface SidebarProps {
  notes: Note[];
  selectedId: string | null;
  query: string;
  searchRef: React.Ref<HTMLInputElement>;
  collapseIcon: LucideIcon;
  onQueryChange: (query: string) => void;
  onSelectNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onChangeFolder: () => Promise<void>;
  onCollapse: () => void;
  onShowShortcuts: () => void;
  onShowSettings: () => void;
}

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const formatDate = (date: Date) => {
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString();
};

export const Sidebar: React.FC<SidebarProps> = ({
  notes,
  selectedId,
  query,
  searchRef,
  collapseIcon: CollapseIcon,
  onQueryChange,
  onSelectNote,
  onDeleteNote,
  onChangeFolder,
  onCollapse,
  onShowShortcuts,
  onShowSettings,
}) => {
  const [folder, setFolder] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const loadFolder = () =>
    getNotesFolder().then(setFolder, () => setFolder('Folder unavailable'));

  useEffect(() => {
    void loadFolder();
  }, []);

  const focusNote = (index: number) => {
    const rows = listRef.current?.querySelectorAll<HTMLElement>('.note-row-main');
    if (rows?.length) rows[(index + rows.length) % rows.length].focus();
  };

  const handleArrows = (e: React.KeyboardEvent, down: number, up: number) => {
    // Alt+arrows switch notes from anywhere.
    if (e.altKey || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    focusNote(e.key === 'ArrowDown' ? down : up);
  };

  return (
    <aside className="sidebar">
      <header className="sidebar-header" data-tauri-drag-region>
        <span className="brand">
          <BrainMark size={18} /> brain
        </span>
        <button className="icon-button" onClick={onCollapse} title="Hide sidebar (Ctrl+B)">
          <CollapseIcon size={16} />
        </button>
      </header>

      <label className="search">
        <Search size={15} />
        <input
          ref={searchRef}
          type="text"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') {
              onQueryChange('');
              e.currentTarget.blur();
            }
            handleArrows(e, 0, -1);
          }}
          placeholder="Search"
          aria-label="Search notes"
        />
        <span className="search-hint">Ctrl F</span>
      </label>

      <div className="note-list" ref={listRef}>
        {notes.length === 0 && (
          <p className="note-list-empty">
            {query.trim() ? 'No notes match your search' : 'No notes yet'}
          </p>
        )}
        {notes.map((note, index) => (
          <div key={note.id} className="note-row" data-selected={note.id === selectedId || undefined}>
            <button
              className="note-row-main"
              aria-current={note.id === selectedId}
              onClick={() => onSelectNote(note.id)}
              onKeyDown={e => handleArrows(e, index + 1, index - 1)}
              title={`${note.title}\nEdited ${formatDate(note.updatedAt)}`}
            >
              <FileText size={15} strokeWidth={1.75} />
              <span>{note.title}</span>
            </button>
            <button
              className="icon-button note-row-delete"
              onClick={() => onDeleteNote(note.id)}
              title="Delete note (Ctrl+Shift+D)"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      <footer className="sidebar-footer">
        <button
          className="folder-button"
          onClick={() => onChangeFolder().then(loadFolder)}
          title={`${folder}\nClick to change the notes folder`}
        >
          <ChevronsUpDown size={14} />
          <span>{folder.split(/[\\/]/).slice(-2).join(' / ')}</span>
        </button>
        <button
          className="icon-button"
          onClick={onShowShortcuts}
          title="Keyboard shortcuts (Ctrl+K)"
        >
          <Command size={15} />
        </button>
        <button className="icon-button" onClick={onShowSettings} title="Settings (Ctrl+,)">
          <Settings size={15} />
        </button>
      </footer>
    </aside>
  );
};
