import { basename, documentDir, join } from '@tauri-apps/api/path';
import { open } from '@tauri-apps/plugin-dialog';
import {
  exists,
  mkdir,
  readDir,
  readTextFile,
  remove,
  rename,
  writeTextFile,
} from '@tauri-apps/plugin-fs';
import type { Note } from '../types';
import { migrateLegacyNotes } from './storageMigration';

const FOLDER_KEY = 'brain_storage_path';
const FOLDER_NAME = 'Brain';

let migration: Promise<void> | undefined;

/** The notes folder: the one the user chose, or Documents/Brain. */
export async function getNotesFolder(): Promise<string> {
  const defaultFolder = await join(await documentDir(), FOLDER_NAME);
  const saved = localStorage.getItem(FOLDER_KEY);

  if (!saved || saved === defaultFolder) {
    await mkdir(defaultFolder, { recursive: true });
    return defaultFolder;
  }
  // `exists` also rejects when the app has no permission for the folder.
  if (!(await exists(saved).catch(() => false))) {
    throw new Error(`Can't open ${saved}. Pick the folder again with "Change".`);
  }
  return saved;
}

/** Lets the user pick a folder. Notes go in its "Brain" subfolder. */
export async function chooseNotesFolder(): Promise<boolean> {
  const selected = await open({
    directory: true,
    recursive: true,
    title: 'Select Notes Storage Folder',
  });
  if (!selected) return false;

  const folder =
    (await basename(selected)) === FOLDER_NAME ? selected : await join(selected, FOLDER_NAME);
  await mkdir(folder, { recursive: true });
  localStorage.setItem(FOLDER_KEY, folder);
  return true;
}

/** All notes, newest first. */
export async function loadNotes(): Promise<Note[]> {
  await (migration ??= migrateLegacyNotes(saveNote).catch(error => {
    migration = undefined;
    throw error;
  }));

  const folder = await getNotesFolder();
  const files = (await readDir(folder)).filter(
    file => file.isFile && file.name.endsWith('.json') && !file.name.startsWith('.'),
  );
  const notes = await Promise.all(
    files.map(async ({ name }) => {
      try {
        return reviveNote(JSON.parse(await readTextFile(await join(folder, name))));
      } catch (error) {
        console.error(`Skipping unreadable note ${name}:`, error);
        return null;
      }
    }),
  );
  return notes
    .filter(note => note !== null)
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

function reviveNote(note: Note): Note {
  return { ...note, createdAt: new Date(note.createdAt), updatedAt: new Date(note.updatedAt) };
}

// Writes run one at a time, in call order: an older save can't land after a
// newer one or bring back a deleted note.
let writes: Promise<unknown> = Promise.resolve();

function enqueue(write: () => Promise<void>): Promise<void> {
  const result = writes.then(write);
  writes = result.catch(() => {});
  return result;
}

export function saveNote(note: Note): Promise<void> {
  return enqueue(async () => {
    const path = await join(await getNotesFolder(), `${note.id}.json`);
    // Write next to the note, then swap: a crash can't leave it half written.
    await writeTextFile(`${path}.tmp`, JSON.stringify(note, null, 2));
    await rename(`${path}.tmp`, path);
  });
}

export function deleteNote(id: string): Promise<void> {
  return enqueue(async () => remove(await join(await getNotesFolder(), `${id}.json`)));
}
