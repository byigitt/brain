import type { PartialBlock } from '@blocknote/core';
import type { Note } from '../types';

const TITLE_LENGTH = 50;

/** Text of inline content: a string, styled text, links, or a table. */
function inlineText(node: any): string {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(inlineText).join('');
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (node.rows) return node.rows.flatMap((row: any) => row.cells).map(inlineText).join(' ');
  return inlineText(node.content);
}

/** Plain text of blocks and their nested children. */
export function blocksText(blocks: any[]): string {
  return blocks
    .flatMap(block => [inlineText(block.content), blocksText(block.children ?? [])])
    .filter(Boolean)
    .join(' ');
}

export function blocksTitle(blocks: any[]): string {
  return inlineText(blocks[0]?.content).trim().substring(0, TITLE_LENGTH) || 'Untitled';
}

/**
 * Blocks stored in a note, or undefined for an empty one. Content that is not
 * block JSON is kept as plain paragraphs, so that editing never discards it.
 */
export function parseBlocks(content: string): PartialBlock[] | undefined {
  if (!content) return undefined;
  try {
    const blocks = JSON.parse(content);
    if (Array.isArray(blocks)) return blocks.length > 0 ? blocks : undefined;
  } catch {
    // Not JSON: fall through to plain text.
  }
  return content.split('\n').map(line => ({ type: 'paragraph', content: line }));
}

const bodyCache = new WeakMap<Note, string>();

/** Text below the title. Cached per note object, which is replaced on edit. */
export function noteBody(note: Note): string {
  let body = bodyCache.get(note);
  if (body === undefined) {
    const [first, ...rest] = parseBlocks(note.content) ?? [];
    body = first ? blocksText([{ content: '', children: first.children }, ...rest]) : '';
    bodyCache.set(note, body);
  }
  return body;
}

export function matchesQuery(note: Note, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return (
    note.title.toLowerCase().includes(needle) ||
    noteBody(note).toLowerCase().includes(needle) ||
    (note.tags?.some(tag => tag.toLowerCase().includes(needle)) ?? false)
  );
}
