import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { ask, message } from '@tauri-apps/plugin-dialog';
import { Eye, EyeOff, PanelLeft, PanelRight, Plus } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { NoteEditor, type NoteEditorHandle } from './components/NoteEditor';
import { EmptyState } from './components/EmptyState';
import { Glass } from './components/Glass';
import { SettingsModal } from './components/SettingsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ConfirmModal } from './components/ConfirmModal';
import { SaveIndicator, type SaveStatus } from './components/SaveIndicator';
import { WindowControls } from './components/WindowControls';
import { ContextMenu } from './components/ContextMenu';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { isInEditor, useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { matchesQuery } from './lib/noteText';
import { chooseNotesFolder, deleteNote, loadNotes, saveNote } from './lib/storage';
import type { Note } from './types';

const SIDEBAR_MIN = 200;
const SIDEBAR_MAX = 500;

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

function AppContent() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [isResizing, setIsResizing] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [sidebarPosition, setSidebarPosition] = useState<'left' | 'right'>(
    () => (localStorage.getItem('sidebarPosition') as 'left' | 'right') || 'left',
  );
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const { toggleTheme } = useSettings();
  const editorRef = useRef<NoteEditorHandle>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const focusBeforeEditor = useRef<HTMLElement | null>(null);

  // Latest notes, readable between renders. Written only by `updateNotes`.
  const notesRef = useRef<Note[]>([]);
  // Notes whose latest version is not on disk yet.
  const unsavedIds = useRef(new Set<string>());

  const updateNotes = useCallback((next: Note[]) => {
    notesRef.current = next;
    setNotes(next);
  }, []);

  const persist = useCallback(async (id: string) => {
    const note = notesRef.current.find(n => n.id === id);
    if (!note) return;
    unsavedIds.current.add(id);
    setSaveStatus('saving');
    try {
      await saveNote(note);
      // Still unsaved if it was edited again during the write.
      if (notesRef.current.includes(note)) unsavedIds.current.delete(id);
      setSaveStatus('saved');
    } catch (error) {
      console.error('Error saving note:', error);
      setSaveStatus('error');
    }
  }, []);

  /** Writes every pending edit. Resolves to whether all of them are on disk. */
  const saveAll = useCallback(async () => {
    editorRef.current?.flush();
    await Promise.all([...unsavedIds.current].map(persist));
    return unsavedIds.current.size === 0;
  }, [persist]);

  const reload = useCallback(async () => {
    try {
      const loaded = await loadNotes();
      updateNotes(loaded);
      setSelectedId(loaded[0]?.id ?? null);
      setLoadError(null);
    } catch (error) {
      updateNotes([]);
      setSelectedId(null);
      setLoadError(errorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [updateNotes]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const timer = setTimeout(() => setSaveStatus('idle'), 2000);
    return () => clearTimeout(timer);
  }, [saveStatus]);

  useEffect(() => {
    const flush = () => editorRef.current?.flush();
    window.addEventListener('blur', flush);
    const unlisten = getCurrentWindow().onCloseRequested(async event => {
      if (await saveAll()) return;
      const close = await ask('Your latest changes could not be saved. Close anyway?', {
        title: 'brain',
        kind: 'warning',
      });
      if (!close) event.preventDefault();
    });
    return () => {
      window.removeEventListener('blur', flush);
      void unlisten.then(stop => stop());
    };
  }, [saveAll]);

  const handleEdit = useCallback(
    (id: string, title: string, content: string) => {
      updateNotes(
        notesRef.current.map(note =>
          note.id === id ? { ...note, title, content, updatedAt: new Date() } : note,
        ),
      );
      void persist(id);
    },
    [persist, updateNotes],
  );

  const selectNote = useCallback((id: string) => {
    editorRef.current?.flush();
    setSelectedId(id);
  }, []);

  const filteredNotes = useMemo(
    () => (query.trim() ? notes.filter(note => matchesQuery(note, query)) : notes),
    [notes, query],
  );
  const selectedNote = notes.find(note => note.id === selectedId) ?? null;
  const noteToDelete = notes.find(note => note.id === deletingId) ?? null;

  const handleCreateNote = () => {
    if (loadError) return;
    editorRef.current?.flush();
    const now = new Date();
    const note: Note = {
      id: now.getTime().toString(),
      title: 'Untitled',
      content: '',
      createdAt: now,
      updatedAt: now,
      tags: [],
    };
    updateNotes([note, ...notesRef.current]);
    setQuery('');
    setSelectedId(note.id);
    void persist(note.id);
  };

  const askToDelete = (id: string | null) => {
    // The dialog names the note, so its title has to be current.
    editorRef.current?.flush();
    setDeletingId(id);
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return;
    const { id } = noteToDelete;
    setDeletingId(null);
    // Queue a pending edit before the delete, so it can't bring the file back.
    editorRef.current?.flush();

    const index = notesRef.current.findIndex(note => note.id === id);
    const note = notesRef.current[index];
    const remaining = notesRef.current.filter(other => other !== note);
    updateNotes(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[Math.min(index, remaining.length - 1)]?.id ?? null);
    }
    try {
      await deleteNote(id);
      unsavedIds.current.delete(id);
    } catch (error) {
      updateNotes(notesRef.current.toSpliced(index, 0, note));
      await message(`The note could not be deleted: ${errorMessage(error)}`, {
        title: 'brain',
        kind: 'error',
      });
    }
  };

  const selectOffset = (offset: 1 | -1) => {
    if (filteredNotes.length === 0) return;
    const current = filteredNotes.findIndex(note => note.id === selectedId);
    const next =
      current === -1 ? 0 : (current + offset + filteredNotes.length) % filteredNotes.length;
    selectNote(filteredNotes[next].id);
  };

  const handleChangeFolder = async () => {
    // Pending edits belong to the folder that is open now.
    if (!(await saveAll())) return;
    if (await chooseNotesFolder()) await reload();
  };

  const toggleEditorFocus = () => {
    const active = document.activeElement as HTMLElement | null;
    if (isInEditor(active)) {
      focusBeforeEditor.current?.focus();
    } else {
      focusBeforeEditor.current = active;
      editorRef.current?.focus();
    }
  };

  const toggleSidebar = () => setSidebarCollapsed(collapsed => !collapsed);
  const toggleZenMode = () => setZenMode(on => !on);

  const toggleSidebarPosition = () => {
    const next = sidebarPosition === 'left' ? 'right' : 'left';
    setSidebarPosition(next);
    localStorage.setItem('sidebarPosition', next);
  };

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (e: PointerEvent) => {
      const width = sidebarPosition === 'left' ? e.clientX : window.innerWidth - e.clientX;
      setSidebarWidth(Math.min(Math.max(width, SIDEBAR_MIN), SIDEBAR_MAX));
    };
    const stop = () => setIsResizing(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', stop);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', stop);
    };
  }, [isResizing, sidebarPosition]);

  useKeyboardShortcuts(!showShortcuts && !showSettings && !noteToDelete, {
    newNote: handleCreateNote,
    save: () => void saveAll(),
    search: () => {
      setSidebarCollapsed(false);
      searchRef.current?.focus();
    },
    showShortcuts: () => setShowShortcuts(true),
    showSettings: () => setShowSettings(true),
    toggleSidebar,
    deleteNote: () => askToDelete(selectedId),
    toggleTheme,
    toggleZenMode,
    nextNote: () => selectOffset(1),
    prevNote: () => selectOffset(-1),
    toggleEditorFocus,
  });

  const SidebarIcon = sidebarPosition === 'left' ? PanelLeft : PanelRight;

  return (
    <div
      className="app"
      data-sidebar={sidebarPosition}
      data-collapsed={sidebarCollapsed || undefined}
      data-zen={zenMode || undefined}
      data-resizing={isResizing || undefined}
    >
      <div
        className="sidebar-slot"
        style={{ width: sidebarCollapsed ? 0 : sidebarWidth }}
        inert={sidebarCollapsed}
        onContextMenu={e => {
          e.preventDefault();
          setContextMenu({ x: e.clientX, y: e.clientY });
        }}
      >
        <div style={{ width: sidebarWidth, height: '100%' }}>
          <Sidebar
            notes={filteredNotes}
            selectedId={selectedId}
            query={query}
            searchRef={searchRef}
            collapseIcon={SidebarIcon}
            onQueryChange={setQuery}
            onSelectNote={selectNote}
            onDeleteNote={askToDelete}
            onChangeFolder={handleChangeFolder}
            onCollapse={toggleSidebar}
            onShowShortcuts={() => setShowShortcuts(true)}
            onShowSettings={() => setShowSettings(true)}
          />
        </div>
        <div className="resize-handle" onPointerDown={() => setIsResizing(true)} />
      </div>

      <main className="main">
        <header className="topbar" data-tauri-drag-region>
          <Glass className="topbar-group">
            {sidebarCollapsed && (
              <button
                className="icon-button"
                onClick={toggleSidebar}
                title="Show sidebar (Ctrl+B)"
              >
                <SidebarIcon size={16} />
              </button>
            )}
            {selectedNote && <h1 className="topbar-title">{selectedNote.title}</h1>}
            <button className="icon-button" onClick={handleCreateNote} title="New note (Ctrl+N)">
              <Plus size={16} />
            </button>
          </Glass>
          {selectedNote && (
            <Glass className="topbar-group zen-button">
              <button
                className="icon-button"
                onClick={toggleZenMode}
                title={`${zenMode ? 'Exit' : 'Enter'} Zen mode (Ctrl+Shift+Z)`}
              >
                {zenMode ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </Glass>
          )}
        </header>

        {selectedNote ? (
          <NoteEditor
            key={selectedNote.id}
            ref={editorRef}
            note={selectedNote}
            zoom={zoom}
            onEdit={handleEdit}
            onZoom={setZoom}
          />
        ) : (
          <EmptyState isLoading={isLoading} error={loadError} />
        )}
        <SaveIndicator status={saveStatus} />
      </main>

      <WindowControls />
      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {noteToDelete && (
        <ConfirmModal
          title="Delete Note"
          message={`Are you sure you want to delete "${noteToDelete.title}"? This action cannot be undone.`}
          confirmText="Delete"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingId(null)}
        />
      )}
      {contextMenu && (
        <ContextMenu
          {...contextMenu}
          onClose={() => setContextMenu(null)}
          sidebarPosition={sidebarPosition}
          onTogglePosition={toggleSidebarPosition}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <AppContent />
    </SettingsProvider>
  );
}
