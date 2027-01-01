import { useEffect } from 'react';

interface Shortcut {
  id: string;
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  /** Left to the editor while typing in a note, e.g. Ctrl+B for bold. */
  editorFirst?: boolean;
  description: string;
}

export const shortcuts = [
  { id: 'newNote', key: 'n', ctrl: true, description: 'Create new note' },
  { id: 'save', key: 's', ctrl: true, description: 'Save current note' },
  { id: 'search', key: 'f', ctrl: true, description: 'Search notes' },
  { id: 'showShortcuts', key: 'k', ctrl: true, description: 'Show shortcuts' },
  {
    id: 'toggleSidebar',
    key: 'b',
    ctrl: true,
    editorFirst: true,
    description: 'Toggle sidebar (bold in editor)',
  },
  { id: 'deleteNote', key: 'd', ctrl: true, shift: true, description: 'Delete current note' },
  { id: 'toggleTheme', key: 't', ctrl: true, shift: true, description: 'Toggle theme' },
  { id: 'toggleZenMode', key: 'z', ctrl: true, shift: true, description: 'Toggle Zen mode' },
  { id: 'nextNote', key: 'ArrowDown', alt: true, description: 'Next note' },
  { id: 'prevNote', key: 'ArrowUp', alt: true, description: 'Previous note' },
  { id: 'showSettings', key: ',', ctrl: true, description: 'Settings' },
  { id: 'toggleEditorFocus', key: 'Enter', ctrl: true, description: 'Toggle editor focus' },
] as const satisfies readonly Shortcut[];

type ShortcutId = (typeof shortcuts)[number]['id'];

export const isInEditor = (target: EventTarget | null) =>
  target instanceof Element && target.closest('.bn-editor') !== null;

export const useKeyboardShortcuts = (
  enabled: boolean,
  handlers: Record<ShortcutId, () => void>,
) => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const shortcut = (shortcuts as readonly Shortcut[]).find(
        s =>
          s.key.toLowerCase() === e.key.toLowerCase() &&
          !!s.ctrl === e.ctrlKey &&
          !!s.alt === e.altKey &&
          !!s.shift === e.shiftKey,
      );
      if (!shortcut || (shortcut.editorFirst && isInEditor(e.target))) return;
      e.preventDefault();
      e.stopPropagation();
      handlers[shortcut.id as ShortcutId]();
    };

    // Capture, so that the editor doesn't also act on the same keys.
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [enabled, handlers]);
};
