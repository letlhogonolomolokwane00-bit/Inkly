import { File, Paths } from 'expo-file-system';

import { Note } from '@/types/note';

const NOTES_FILE = new File(Paths.document, 'inkly-notes.json');

const normalizeNote = (value: unknown): Note | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const note = value as Partial<Note>;
  if (typeof note.id !== 'string') {
    return null;
  }

  const title = typeof note.title === 'string' ? note.title : 'Untitled note';
  const type =
    note.type === 'checklist' || note.type === 'cue_cards' ? note.type : 'note';
  const content = typeof note.content === 'string' ? note.content : '';
  const checklistItems = Array.isArray(note.checklistItems)
    ? note.checklistItems
        .filter((item): item is { id: string; text: string; done: boolean } => {
          return (
            !!item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.text === 'string' &&
            typeof item.done === 'boolean'
          );
        })
        .map((item) => ({ id: item.id, text: item.text, done: item.done }))
    : [];
  const cueCards = Array.isArray(note.cueCards)
    ? note.cueCards
        .filter((item): item is { id: string; front: string; back: string } => {
          return (
            !!item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.front === 'string' &&
            typeof item.back === 'string'
          );
        })
        .map((item) => ({ id: item.id, front: item.front, back: item.back }))
    : [];
  const createdAt = typeof note.createdAt === 'string' ? note.createdAt : new Date().toISOString();
  const updatedAt = typeof note.updatedAt === 'string' ? note.updatedAt : createdAt;
  const pinned = typeof note.pinned === 'boolean' ? note.pinned : false;
  const status =
    note.status === 'archived' || note.status === 'trashed' || note.status === 'active'
      ? note.status
      : 'active';
  const archivedAt = typeof note.archivedAt === 'string' ? note.archivedAt : null;
  const trashedAt = typeof note.trashedAt === 'string' ? note.trashedAt : null;
  const folder = typeof note.folder === 'string' ? note.folder.trim() : '';
  const labels = Array.isArray(note.labels)
    ? note.labels.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
    : [];
  const reminderAt = typeof note.reminderAt === 'string' ? note.reminderAt : null;
  const reminderNotificationId =
    typeof note.reminderNotificationId === 'string' ? note.reminderNotificationId : null;
  const reminderNotifiedAt = typeof note.reminderNotifiedAt === 'string' ? note.reminderNotifiedAt : null;

  return {
    id: note.id,
    type,
    title,
    content,
    checklistItems,
    cueCards,
    pinned,
    status,
    archivedAt,
    trashedAt,
    folder,
    labels: Array.from(new Set(labels)),
    reminderAt,
    reminderNotificationId,
    reminderNotifiedAt,
    createdAt,
    updatedAt,
  };
};

export async function loadNotes(): Promise<Note[]> {
  try {
    if (!NOTES_FILE.exists) {
      return [];
    }

    const contents = await NOTES_FILE.text();
    const parsed = JSON.parse(contents);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map(normalizeNote).filter((note): note is Note => note !== null);
  } catch {
    return [];
  }
}

export async function saveNotes(notes: Note[]): Promise<void> {
  if (!NOTES_FILE.exists) {
    NOTES_FILE.create({ intermediates: true });
  }

  NOTES_FILE.write(JSON.stringify(notes));
}
