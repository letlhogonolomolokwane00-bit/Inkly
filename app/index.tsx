import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChecklistEditorModal } from "@/components/notes/checklist-editor-modal";
import { CueCardsEditorModal } from "@/components/notes/cue-cards-editor-modal";
import { CueCardsStudyModal } from "@/components/notes/cue-cards-study-modal";
import { NoteCard } from "@/components/notes/note-card";
import { NoteEditorModal } from "@/components/notes/note-editor-modal";
import { loadNotes, saveNotes } from "@/services/notes-storage";
import {
  cancelNoteReminder,
  configureNotifications,
  scheduleNoteReminder,
} from "@/services/notifications";
import {
  parseReminderInput,
  toReminderInputValue,
} from "@/services/reminder-utils";
import { ChecklistItem, CueCardItem, Note, NoteStatus } from "@/types/note";

const ALL_FOLDERS = "All";
const TRASH_RETENTION_DAYS = 30;
const VIEW_OPTIONS: { key: NoteStatus; label: string }[] = [
  { key: "active", label: "Notes" },
  { key: "archived", label: "Archive" },
  { key: "trashed", label: "Trash" },
];

const sortNotes = (notes: Note[]) => {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
};

const buildTitleFromContent = (content: string) => {
  const firstLine = content.trim().split("\n")[0]?.trim() ?? "";
  if (firstLine.length === 0) {
    return "Untitled note";
  }
  return firstLine.length > 60 ? `${firstLine.slice(0, 60)}...` : firstLine;
};

const parseLabelsInput = (value: string): string[] => {
  const labels = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(labels));
};

const createEmptyChecklistItem = (): ChecklistItem => ({
  id: `check-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  text: "",
  done: false,
});

const createEmptyCueCard = (): CueCardItem => ({
  id: `cue-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  front: "",
  back: "",
});

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState(ALL_FOLDERS);
  const [viewMode, setViewMode] = useState<NoteStatus>("active");
  const [isLoading, setIsLoading] = useState(true);
  const [fabExpanded, setFabExpanded] = useState(false);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftFolder, setDraftFolder] = useState("");
  const [draftLabels, setDraftLabels] = useState("");
  const [draftReminderAt, setDraftReminderAt] = useState("");

  const [checklistEditorVisible, setChecklistEditorVisible] = useState(false);
  const [checklistEditorMode, setChecklistEditorMode] = useState<
    "create" | "edit"
  >("create");
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(
    null,
  );
  const [draftChecklistTitle, setDraftChecklistTitle] = useState("");
  const [draftChecklistItems, setDraftChecklistItems] = useState<
    ChecklistItem[]
  >([]);
  const [draftChecklistReminderAt, setDraftChecklistReminderAt] = useState("");
  const [cueEditorVisible, setCueEditorVisible] = useState(false);
  const [cueEditorMode, setCueEditorMode] = useState<"create" | "edit">(
    "create",
  );
  const [editingCueId, setEditingCueId] = useState<string | null>(null);
  const [draftCueTitle, setDraftCueTitle] = useState("");
  const [draftCueCards, setDraftCueCards] = useState<CueCardItem[]>([]);
  const [cueStudyVisible, setCueStudyVisible] = useState(false);
  const [studyingCueId, setStudyingCueId] = useState<string | null>(null);

  const hasLoaded = useRef(false);

  useEffect(() => {
    const run = async () => {
      await configureNotifications();
    };
    run();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      const storedNotes = await loadNotes();
      const now = Date.now();
      const maxTrashAgeMs = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;
      const keptNotes: Note[] = [];

      for (const note of storedNotes) {
        if (note.status === "trashed" && note.trashedAt) {
          const trashedAtMs = new Date(note.trashedAt).getTime();
          if (
            Number.isFinite(trashedAtMs) &&
            now - trashedAtMs > maxTrashAgeMs
          ) {
            await cancelNoteReminder(note.reminderNotificationId);
            continue;
          }
        }
        keptNotes.push(note);
      }

      if (!isMounted) {
        return;
      }
      setNotes(sortNotes(keptNotes));
      setIsLoading(false);
      hasLoaded.current = true;
    };

    run();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoaded.current) {
      return;
    }

    const run = async () => {
      try {
        await saveNotes(notes);
      } catch {
        Alert.alert("Save failed", "Could not save notes to device storage.");
      }
    };

    run();
  }, [notes]);

  const folders = useMemo(() => {
    const uniqueFolders = Array.from(
      new Set(
        notes
          .filter((note) => note.status === "active")
          .map((note) => note.folder)
          .filter((folder) => folder.length > 0),
      ),
    ).sort((a, b) => a.localeCompare(b));

    return [ALL_FOLDERS, ...uniqueFolders];
  }, [notes]);

  const editorFolders = useMemo(
    () =>
      Array.from(
        new Set(
          notes
            .filter((note) => note.status !== "trashed")
            .map((note) => note.folder)
            .filter((folder) => folder.length > 0),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [notes],
  );

  useEffect(() => {
    if (selectedFolder !== ALL_FOLDERS && !folders.includes(selectedFolder)) {
      setSelectedFolder(ALL_FOLDERS);
    }
  }, [folders, selectedFolder]);

  const notesInViewCount = useMemo(
    () => notes.filter((note) => note.status === viewMode).length,
    [notes, viewMode],
  );

  const filteredNotes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return sortNotes(notes).filter((note) => {
      if (note.status !== viewMode) {
        return false;
      }

      if (viewMode === "active") {
        const folderMatch =
          selectedFolder === ALL_FOLDERS || note.folder === selectedFolder;
        if (!folderMatch) {
          return false;
        }
      }

      if (normalizedQuery.length === 0) {
        return true;
      }

      const checklistText = note.checklistItems
        .map((item) => item.text)
        .join(" ");
      const cueCardsText = note.cueCards
        .flatMap((card) => [card.front, card.back])
        .join(" ");
      const haystack = [
        note.title,
        note.content,
        checklistText,
        cueCardsText,
        note.folder,
        ...note.labels,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [notes, query, selectedFolder, viewMode]);

  const openCreateNote = () => {
    setFabExpanded(false);
    setEditorMode("create");
    setEditingId(null);
    setDraftTitle("");
    setDraftContent("");
    setDraftFolder("");
    setDraftLabels("");
    setDraftReminderAt("");
    setEditorVisible(true);
  };

  const openCreateChecklist = () => {
    setFabExpanded(false);
    setChecklistEditorMode("create");
    setEditingChecklistId(null);
    setDraftChecklistTitle("");
    setDraftChecklistItems([createEmptyChecklistItem()]);
    setDraftChecklistReminderAt("");
    setChecklistEditorVisible(true);
  };

  const openCreateCueCards = () => {
    setFabExpanded(false);
    setCueEditorMode("create");
    setEditingCueId(null);
    setDraftCueTitle("");
    setDraftCueCards([createEmptyCueCard()]);
    setCueEditorVisible(true);
  };

  const openEdit = (note: Note) => {
    if (note.status === "trashed") {
      Alert.alert(
        "Restore first",
        "Restore this note from Trash before editing.",
      );
      return;
    }

    if (note.type === "checklist") {
      setChecklistEditorMode("edit");
      setEditingChecklistId(note.id);
      setDraftChecklistTitle(note.title);
      setDraftChecklistItems(
        note.checklistItems.length > 0
          ? note.checklistItems
          : [createEmptyChecklistItem()],
      );
      setDraftChecklistReminderAt(toReminderInputValue(note.reminderAt));
      setChecklistEditorVisible(true);
      return;
    }

    if (note.type === "cue_cards") {
      setStudyingCueId(note.id);
      setCueStudyVisible(true);
      return;
    }

    setEditorMode("edit");
    setEditingId(note.id);
    setDraftTitle(note.title);
    setDraftContent(note.content);
    setDraftFolder(note.folder);
    setDraftLabels(note.labels.join(", "));
    setDraftReminderAt(toReminderInputValue(note.reminderAt));
    setEditorVisible(true);
  };

  const closeEditor = () => {
    setEditorVisible(false);
  };

  const closeChecklistEditor = () => {
    setChecklistEditorVisible(false);
  };

  const saveCurrentNote = async () => {
    const title = draftTitle.trim();
    const content = draftContent.trim();
    const folder = draftFolder.trim();
    const labels = parseLabelsInput(draftLabels);
    const reminder = parseReminderInput(draftReminderAt);

    if (reminder.error) {
      Alert.alert("Invalid reminder", reminder.error);
      return;
    }

    if (title.length === 0 && content.length === 0) {
      Alert.alert("Nothing to save", "Add a title or note content first.");
      return;
    }

    const now = new Date().toISOString();
    const resolvedTitle = title || buildTitleFromContent(content);

    if (editingId) {
      const existingNote = notes.find((note) => note.id === editingId);
      if (!existingNote) {
        setEditorVisible(false);
        return;
      }

      const reminderChanged = existingNote.reminderAt !== reminder.value;
      let nextReminderNotificationId = existingNote.reminderNotificationId;

      const shouldScheduleMissingReminderId =
        !reminderChanged &&
        Boolean(reminder.value) &&
        !existingNote.reminderNotificationId;

      if (reminderChanged || shouldScheduleMissingReminderId) {
        await cancelNoteReminder(existingNote.reminderNotificationId);

        if (reminder.value) {
          nextReminderNotificationId = await scheduleNoteReminder(
            resolvedTitle,
            reminder.value,
          );
          if (!nextReminderNotificationId) {
            Alert.alert(
              "Reminder not scheduled",
              "Notification permission was not granted. Note saved without reminder notification.",
            );
          }
        } else {
          nextReminderNotificationId = null;
        }
      }

      const updatedNote: Note = {
        ...existingNote,
        title: resolvedTitle,
        content,
        checklistItems: [],
        cueCards: [],
        folder,
        labels,
        reminderAt: reminder.value,
        reminderNotificationId: nextReminderNotificationId,
        reminderNotifiedAt: reminderChanged
          ? null
          : existingNote.reminderNotifiedAt,
        updatedAt: now,
      };

      setNotes((currentNotes) =>
        sortNotes(
          currentNotes.map((note) =>
            note.id === editingId ? updatedNote : note,
          ),
        ),
      );
    } else {
      let reminderNotificationId: string | null = null;
      if (reminder.value) {
        reminderNotificationId = await scheduleNoteReminder(
          resolvedTitle,
          reminder.value,
        );
        if (!reminderNotificationId) {
          Alert.alert(
            "Reminder not scheduled",
            "Notification permission was not granted. Note saved without reminder notification.",
          );
        }
      }

      const newNote: Note = {
        id: `note-${Date.now()}`,
        type: "note",
        title: resolvedTitle,
        content,
        checklistItems: [],
        cueCards: [],
        pinned: false,
        status: "active",
        archivedAt: null,
        trashedAt: null,
        folder,
        labels,
        reminderAt: reminder.value,
        reminderNotificationId,
        reminderNotifiedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      setNotes((currentNotes) => sortNotes([newNote, ...currentNotes]));
    }

    setEditorVisible(false);
  };

  const saveChecklist = async () => {
    const title = draftChecklistTitle.trim();
    const reminder = parseReminderInput(draftChecklistReminderAt);
    const normalizedItems = draftChecklistItems
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text.length > 0);

    if (reminder.error) {
      Alert.alert("Invalid reminder", reminder.error);
      return;
    }

    if (title.length === 0 && normalizedItems.length === 0) {
      Alert.alert(
        "Nothing to save",
        "Add a checklist title or at least one checklist item.",
      );
      return;
    }

    const now = new Date().toISOString();
    const resolvedTitle =
      title ||
      normalizedItems[0]?.text ||
      `Checklist ${new Date().toLocaleDateString()}`;

    if (editingChecklistId) {
      const existingNote = notes.find((note) => note.id === editingChecklistId);
      if (!existingNote) {
        setChecklistEditorVisible(false);
        return;
      }

      const reminderChanged = existingNote.reminderAt !== reminder.value;
      let nextReminderNotificationId = existingNote.reminderNotificationId;

      const shouldScheduleMissingReminderId =
        !reminderChanged &&
        Boolean(reminder.value) &&
        !existingNote.reminderNotificationId;

      if (reminderChanged || shouldScheduleMissingReminderId) {
        await cancelNoteReminder(existingNote.reminderNotificationId);

        if (reminder.value) {
          nextReminderNotificationId = await scheduleNoteReminder(
            resolvedTitle,
            reminder.value,
          );
          if (!nextReminderNotificationId) {
            Alert.alert(
              "Reminder not scheduled",
              "Notification permission was not granted. Checklist saved without reminder notification.",
            );
          }
        } else {
          nextReminderNotificationId = null;
        }
      }

      setNotes((currentNotes) =>
        sortNotes(
          currentNotes.map((note) =>
            note.id === editingChecklistId
              ? {
                  ...note,
                  type: "checklist",
                  title: resolvedTitle,
                  content: "",
                  checklistItems: normalizedItems,
                  cueCards: [],
                  reminderAt: reminder.value,
                  reminderNotificationId: nextReminderNotificationId,
                  reminderNotifiedAt: reminderChanged
                    ? null
                    : existingNote.reminderNotifiedAt,
                  updatedAt: now,
                }
              : note,
          ),
        ),
      );
    } else {
      let reminderNotificationId: string | null = null;
      if (reminder.value) {
        reminderNotificationId = await scheduleNoteReminder(
          resolvedTitle,
          reminder.value,
        );
        if (!reminderNotificationId) {
          Alert.alert(
            "Reminder not scheduled",
            "Notification permission was not granted. Checklist saved without reminder notification.",
          );
        }
      }

      const newChecklist: Note = {
        id: `checklist-${Date.now()}`,
        type: "checklist",
        title: resolvedTitle,
        content: "",
        checklistItems: normalizedItems,
        cueCards: [],
        pinned: false,
        status: "active",
        archivedAt: null,
        trashedAt: null,
        folder: "",
        labels: [],
        reminderAt: reminder.value,
        reminderNotificationId,
        reminderNotifiedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      setNotes((currentNotes) => sortNotes([newChecklist, ...currentNotes]));
    }

    setChecklistEditorVisible(false);
  };

  const closeCueEditor = () => {
    setCueEditorVisible(false);
  };

  const closeCueStudy = () => {
    setCueStudyVisible(false);
    setStudyingCueId(null);
  };

  const openEditCueDeck = () => {
    if (!studyingCueId) {
      return;
    }
    const deck = notes.find((note) => note.id === studyingCueId);
    if (!deck) {
      return;
    }

    setCueStudyVisible(false);
    setCueEditorMode("edit");
    setEditingCueId(deck.id);
    setDraftCueTitle(deck.title);
    setDraftCueCards(deck.cueCards.length > 0 ? deck.cueCards : [createEmptyCueCard()]);
    setCueEditorVisible(true);
  };

  const saveCueDeck = () => {
    const title = draftCueTitle.trim();
    const normalizedCards = draftCueCards
      .map((card) => ({ ...card, front: card.front.trim(), back: card.back.trim() }))
      .filter((card) => card.front.length > 0 || card.back.length > 0);

    if (title.length === 0 && normalizedCards.length === 0) {
      Alert.alert("Nothing to save", "Add a deck title or at least one cue card.");
      return;
    }

    const now = new Date().toISOString();
    const resolvedTitle =
      title ||
      normalizedCards[0]?.front ||
      `Cue cards ${new Date().toLocaleDateString()}`;

    if (editingCueId) {
      setNotes((currentNotes) =>
        sortNotes(
          currentNotes.map((note) =>
            note.id === editingCueId
              ? {
                  ...note,
                  type: "cue_cards",
                  title: resolvedTitle,
                  content: "",
                  checklistItems: [],
                  cueCards: normalizedCards,
                  updatedAt: now,
                }
              : note,
          ),
        ),
      );
    } else {
      const newDeck: Note = {
        id: `cue-${Date.now()}`,
        type: "cue_cards",
        title: resolvedTitle,
        content: "",
        checklistItems: [],
        cueCards: normalizedCards,
        pinned: false,
        status: "active",
        archivedAt: null,
        trashedAt: null,
        folder: "",
        labels: [],
        reminderAt: null,
        reminderNotificationId: null,
        reminderNotifiedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((currentNotes) => sortNotes([newDeck, ...currentNotes]));
    }

    setCueEditorVisible(false);
  };

  const togglePin = (note: Note) => {
    if (note.status !== "active") {
      return;
    }

    setNotes((currentNotes) =>
      sortNotes(
        currentNotes.map((item) =>
          item.id === note.id ? { ...item, pinned: !item.pinned } : item,
        ),
      ),
    );
  };

  const archiveNote = (note: Note) => {
    const now = new Date().toISOString();
    setNotes((currentNotes) =>
      sortNotes(
        currentNotes.map((item) =>
          item.id === note.id
            ? { ...item, status: "archived", pinned: false, archivedAt: now }
            : item,
        ),
      ),
    );
  };

  const unarchiveNote = (note: Note) => {
    setNotes((currentNotes) =>
      sortNotes(
        currentNotes.map((item) =>
          item.id === note.id
            ? { ...item, status: "active", archivedAt: null }
            : item,
        ),
      ),
    );
  };

  const moveToTrash = (note: Note) => {
    Alert.alert("Move to Trash", `Move "${note.title}" to Trash?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Move",
        style: "destructive",
        onPress: async () => {
          await cancelNoteReminder(note.reminderNotificationId);
          const now = new Date().toISOString();
          setNotes((currentNotes) =>
            sortNotes(
              currentNotes.map((item) =>
                item.id === note.id
                  ? {
                      ...item,
                      status: "trashed",
                      pinned: false,
                      archivedAt: null,
                      trashedAt: now,
                      reminderNotificationId: null,
                    }
                  : item,
              ),
            ),
          );
        },
      },
    ]);
  };

  const restoreFromTrash = (note: Note) => {
    Alert.alert("Restore note", `Restore "${note.title}" to Notes?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Restore",
        onPress: async () => {
          let reminderNotificationId: string | null = null;
          if (
            note.reminderAt &&
            new Date(note.reminderAt).getTime() > Date.now()
          ) {
            reminderNotificationId = await scheduleNoteReminder(
              note.title,
              note.reminderAt,
            );
          }

          setNotes((currentNotes) =>
            sortNotes(
              currentNotes.map((item) =>
                item.id === note.id
                  ? {
                      ...item,
                      status: "active",
                      trashedAt: null,
                      reminderNotificationId,
                    }
                  : item,
              ),
            ),
          );
        },
      },
    ]);
  };

  const deleteForever = (note: Note) => {
    Alert.alert(
      "Delete forever",
      `Permanently delete "${note.title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete forever",
          style: "destructive",
          onPress: async () => {
            await cancelNoteReminder(note.reminderNotificationId);
            setNotes((currentNotes) =>
              currentNotes.filter((item) => item.id !== note.id),
            );
          },
        },
      ],
    );
  };

  const getEmptyTitle = () => {
    if (viewMode === "archived") {
      return "No archived notes";
    }
    if (viewMode === "trashed") {
      return "Trash is empty";
    }
    return notes.length === 0 ? "No notes yet" : "No matches found";
  };

  const getEmptyText = () => {
    if (viewMode === "archived") {
      return "Archive notes from the main list to keep them out of your active notes.";
    }
    if (viewMode === "trashed") {
      return `Deleted notes appear here and are auto-removed after ${TRASH_RETENTION_DAYS} days.`;
    }
    return notes.length === 0
      ? "Use + to create your first note or checklist."
      : "Try another search word or folder.";
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Inkly Notes</Text>
          <Text style={styles.subtitle}>
            {notesInViewCount} {notesInViewCount === 1 ? "note" : "notes"}
          </Text>
        </View>
      </View>

      <View style={styles.viewSwitcher}>
        {VIEW_OPTIONS.map((option) => {
          const active = option.key === viewMode;
          return (
            <Pressable
              key={option.key}
              style={[
                styles.viewSwitchButton,
                active ? styles.viewSwitchButtonActive : null,
              ]}
              onPress={() => setViewMode(option.key)}
            >
              <Text
                style={[
                  styles.viewSwitchText,
                  active ? styles.viewSwitchTextActive : null,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search notes..."
        placeholderTextColor="#9ca3af"
        style={styles.searchInput}
      />

      {viewMode === "active" ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.folderScroll}
          contentContainerStyle={styles.folderRow}
        >
          {folders.map((folderName) => {
            const active = folderName === selectedFolder;
            return (
              <Pressable
                key={folderName}
                style={[
                  styles.folderPill,
                  active ? styles.folderPillActive : null,
                ]}
                onPress={() => setSelectedFolder(folderName)}
              >
                <Text
                  style={[
                    styles.folderPillText,
                    active ? styles.folderPillTextActive : null,
                  ]}
                >
                  {folderName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {isLoading ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Loading notes...</Text>
        </View>
      ) : filteredNotes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>{getEmptyTitle()}</Text>
          <Text style={styles.emptyText}>{getEmptyText()}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredNotes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            if (viewMode === "active") {
              return (
                <NoteCard
                  note={item}
                  onPress={openEdit}
                  primaryActionLabel={item.pinned ? "Unpin" : "Pin"}
                  onPrimaryAction={togglePin}
                  secondaryActionLabel="Archive"
                  onSecondaryAction={archiveNote}
                  dangerActionLabel="Delete"
                  onDangerAction={moveToTrash}
                />
              );
            }

            if (viewMode === "archived") {
              return (
                <NoteCard
                  note={item}
                  onPress={openEdit}
                  primaryActionLabel="Unarchive"
                  onPrimaryAction={unarchiveNote}
                  dangerActionLabel="Delete"
                  onDangerAction={moveToTrash}
                />
              );
            }

            return (
              <NoteCard
                note={item}
                onPress={openEdit}
                primaryActionLabel="Restore"
                onPrimaryAction={restoreFromTrash}
                dangerActionLabel="Delete Forever"
                onDangerAction={deleteForever}
              />
            );
          }}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {fabExpanded ? (
        <Pressable
          style={styles.fabBackdrop}
          onPress={() => setFabExpanded(false)}
        />
      ) : null}

      <View style={styles.fabContainer}>
        {fabExpanded ? (
          <>
            <View style={styles.fabActionRow}>
              <Text style={styles.fabActionLabel}>Create note</Text>
              <Pressable
                style={styles.fabActionButton}
                onPress={openCreateNote}
              >
                <Text style={styles.fabActionIcon}>✎</Text>
              </Pressable>
            </View>
            <View style={styles.fabActionRow}>
              <Text style={styles.fabActionLabel}>Create checklist</Text>
              <Pressable
                style={styles.fabActionButton}
                onPress={openCreateChecklist}
              >
                <Text style={styles.fabActionIcon}>✓</Text>
              </Pressable>
            </View>
            <View style={styles.fabActionRow}>
              <Text style={styles.fabActionLabel}>Create cue cards</Text>
              <Pressable
                style={styles.fabActionButton}
                onPress={openCreateCueCards}
              >
                <Text style={styles.fabActionIcon}>▣</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        <Pressable
          style={[
            styles.fabMainButton,
            fabExpanded ? styles.fabMainButtonClose : null,
          ]}
          onPress={() => setFabExpanded((current) => !current)}
        >
          <Text style={styles.fabMainText}>{fabExpanded ? "×" : "+"}</Text>
        </Pressable>
      </View>

      <NoteEditorModal
        visible={editorVisible}
        mode={editorMode}
        title={draftTitle}
        content={draftContent}
        folder={draftFolder}
        availableFolders={editorFolders}
        labels={draftLabels}
        reminderAt={draftReminderAt}
        onChangeTitle={setDraftTitle}
        onChangeContent={setDraftContent}
        onChangeFolder={setDraftFolder}
        onChangeLabels={setDraftLabels}
        onChangeReminderAt={setDraftReminderAt}
        onClose={closeEditor}
        onSave={saveCurrentNote}
      />

      <ChecklistEditorModal
        visible={checklistEditorVisible}
        mode={checklistEditorMode}
        title={draftChecklistTitle}
        items={draftChecklistItems}
        reminderAt={draftChecklistReminderAt}
        onChangeTitle={setDraftChecklistTitle}
        onChangeItems={setDraftChecklistItems}
        onChangeReminderAt={setDraftChecklistReminderAt}
        onClose={closeChecklistEditor}
        onSave={saveChecklist}
      />

      <CueCardsEditorModal
        visible={cueEditorVisible}
        mode={cueEditorMode}
        title={draftCueTitle}
        cards={draftCueCards}
        onChangeTitle={setDraftCueTitle}
        onChangeCards={setDraftCueCards}
        onClose={closeCueEditor}
        onSave={saveCueDeck}
      />

      <CueCardsStudyModal
        visible={cueStudyVisible}
        title={notes.find((note) => note.id === studyingCueId)?.title || ""}
        cards={notes.find((note) => note.id === studyingCueId)?.cueCards || []}
        onClose={closeCueStudy}
        onEditDeck={openEditCueDeck}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 16,
    paddingTop: 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#111827",
  },
  subtitle: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 2,
  },
  viewSwitcher: {
    flexDirection: "row",
    backgroundColor: "#e5e7eb",
    borderRadius: 10,
    padding: 4,
    marginBottom: 10,
    gap: 4,
  },
  viewSwitchButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingVertical: 8,
  },
  viewSwitchButtonActive: {
    backgroundColor: "#1d4ed8",
  },
  viewSwitchText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  viewSwitchTextActive: {
    color: "#ffffff",
  },
  searchInput: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: "#111827",
    marginBottom: 10,
  },
  folderScroll: {
    flexGrow: 0,
    marginBottom: 10,
    minHeight: 40,
  },
  folderRow: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  folderPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#e5e7eb",
    minHeight: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  folderPillActive: {
    backgroundColor: "#1d4ed8",
  },
  folderPillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: "#374151",
    includeFontPadding: false,
  },
  folderPillTextActive: {
    color: "#ffffff",
  },
  listContent: {
    paddingBottom: 120,
  },
  separator: {
    height: 10,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  emptyText: {
    textAlign: "center",
    color: "#6b7280",
    lineHeight: 20,
  },
  fabBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  fabContainer: {
    position: "absolute",
    right: 20,
    bottom: 65,
    gap: 10,
    alignItems: "flex-end",
  },
  fabActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  fabActionLabel: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    color: "#111827",
    fontWeight: "600",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  fabActionButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  fabActionIcon: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
    marginTop: -1,
  },
  fabMainButton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  fabMainButtonClose: {
    backgroundColor: "#1f2937",
  },
  fabMainText: {
    color: "#ffffff",
    fontSize: 34,
    lineHeight: 34,
    fontWeight: "400",
    marginTop: -2,
  },
});
