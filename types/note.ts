export type NoteStatus = 'active' | 'archived' | 'trashed';
export type NoteType = 'note' | 'checklist' | 'cue_cards';

export type ChecklistItem = {
  id: string;
  text: string;
  done: boolean;
};

export type CueCardItem = {
  id: string;
  front: string;
  back: string;
};

export type Note = {
  id: string;
  type: NoteType;
  title: string;
  content: string;
  checklistItems: ChecklistItem[];
  cueCards: CueCardItem[];
  pinned: boolean;
  status: NoteStatus;
  archivedAt: string | null;
  trashedAt: string | null;
  folder: string;
  labels: string[];
  reminderAt: string | null;
  reminderNotificationId: string | null;
  reminderNotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
