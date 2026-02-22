import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Note } from '@/types/note';

type NoteCardProps = {
  note: Note;
  onPress: (note: Note) => void;
  primaryActionLabel: string;
  onPrimaryAction: (note: Note) => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: (note: Note) => void;
  dangerActionLabel: string;
  onDangerAction: (note: Note) => void;
};

const getPreview = (content: string) => {
  const trimmed = content.trim();
  if (trimmed.length === 0) {
    return 'No note content yet.';
  }
  return trimmed.length > 90 ? `${trimmed.slice(0, 90)}...` : trimmed;
};

const getChecklistPreview = (note: Note) => {
  const total = note.checklistItems.length;
  if (total === 0) {
    return 'No checklist items yet.';
  }

  const done = note.checklistItems.filter((item) => item.done).length;
  const firstPending = note.checklistItems.find((item) => !item.done)?.text.trim();
  const previewText = firstPending || note.checklistItems[0]?.text.trim() || '';
  const cleanPreview = previewText.length > 70 ? `${previewText.slice(0, 70)}...` : previewText;
  return `${done}/${total} done${cleanPreview ? ` - ${cleanPreview}` : ''}`;
};

const getCueCardsPreview = (note: Note) => {
  const total = note.cueCards.length;
  if (total === 0) {
    return "No cue cards yet.";
  }

  const firstFront = note.cueCards[0]?.front.trim() || "";
  const shortFront = firstFront.length > 60 ? `${firstFront.slice(0, 60)}...` : firstFront;
  return `${total} cards${shortFront ? ` - ${shortFront}` : ""}`;
};

const getReminderText = (reminderAt: string | null) => {
  if (!reminderAt) {
    return null;
  }

  const date = new Date(reminderAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const prefix = date.getTime() <= Date.now() ? 'Due' : 'Reminder';
  return `${prefix}: ${date.toLocaleString()}`;
};

export function NoteCard({
  note,
  onPress,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  dangerActionLabel,
  onDangerAction,
}: NoteCardProps) {
  const reminderText = getReminderText(note.reminderAt);

  return (
    <Pressable style={styles.card} onPress={() => onPress(note)}>
      <View style={styles.row}>
        <View style={styles.titleRow}>
          <Text style={styles.typeIcon}>
            {note.type === "checklist" ? "✓" : note.type === "cue_cards" ? "▣" : "✎"}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {note.title}
          </Text>
        </View>
        {note.pinned ? <Text style={styles.pinned}>Pinned</Text> : null}
      </View>

      <Text style={styles.preview} numberOfLines={2}>
        {note.type === "checklist"
          ? getChecklistPreview(note)
          : note.type === "cue_cards"
            ? getCueCardsPreview(note)
            : getPreview(note.content)}
      </Text>

      <View style={styles.metaRow}>
        {note.folder ? <Text style={styles.folderChip}>{note.folder}</Text> : null}
        {note.labels.map((label) => (
          <Text key={label} style={styles.labelChip}>
            #{label}
          </Text>
        ))}
      </View>

      {reminderText ? (
        <Text style={styles.reminderText} numberOfLines={1}>
          {reminderText}
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.date}>{new Date(note.updatedAt).toLocaleString()}</Text>
        <View style={styles.actions}>
          <Pressable style={styles.actionButton} onPress={() => onPrimaryAction(note)}>
            <Text style={styles.actionText}>{primaryActionLabel}</Text>
          </Pressable>
          {secondaryActionLabel && onSecondaryAction ? (
            <Pressable style={styles.actionButton} onPress={() => onSecondaryAction(note)}>
              <Text style={styles.actionText}>{secondaryActionLabel}</Text>
            </Pressable>
          ) : null}
          <Pressable style={[styles.actionButton, styles.deleteButton]} onPress={() => onDangerAction(note)}>
            <Text style={[styles.actionText, styles.deleteText]}>{dangerActionLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e4e4e7',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  typeIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  pinned: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ca8a04',
    backgroundColor: '#fef9c3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  preview: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  folderChip: {
    fontSize: 11,
    color: '#1d4ed8',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontWeight: '700',
  },
  labelChip: {
    fontSize: 11,
    color: '#334155',
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontWeight: '700',
  },
  reminderText: {
    fontSize: 12,
    color: '#b45309',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  date: {
    fontSize: 12,
    color: '#6b7280',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  deleteButton: {
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  deleteText: {
    color: '#dc2626',
  },
});
