import localforage from 'localforage';
import type { Note } from '../types';

const NOTES_KEY = 'brain_notes';
const MIGRATION_KEY = 'brain_migration_completed';

/** Moves notes from the first version's IndexedDB store into the notes folder. */
export async function migrateLegacyNotes(saveNote: (note: Note) => Promise<void>): Promise<void> {
  if (localStorage.getItem(MIGRATION_KEY) === 'true') return;

  const legacyNotes = (await localforage.getItem<Note[]>(NOTES_KEY)) ?? [];
  for (const note of legacyNotes) await saveNote(note);

  await localforage.removeItem(NOTES_KEY);
  localStorage.setItem(MIGRATION_KEY, 'true');
}
