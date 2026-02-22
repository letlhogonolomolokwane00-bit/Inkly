import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  fromDateToReminderInputValue,
  reminderInputToDate,
} from '@/services/reminder-utils';

type NoteEditorModalProps = {
  visible: boolean;
  title: string;
  content: string;
  folder: string;
  availableFolders: string[];
  labels: string;
  reminderAt: string;
  mode: 'create' | 'edit';
  onChangeTitle: (value: string) => void;
  onChangeContent: (value: string) => void;
  onChangeFolder: (value: string) => void;
  onChangeLabels: (value: string) => void;
  onChangeReminderAt: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
};

export function NoteEditorModal({
  visible,
  title,
  content,
  folder,
  availableFolders,
  labels,
  reminderAt,
  mode,
  onChangeTitle,
  onChangeContent,
  onChangeFolder,
  onChangeLabels,
  onChangeReminderAt,
  onClose,
  onSave,
}: NoteEditorModalProps) {
  const insets = useSafeAreaInsets();
  const [androidPickerVisible, setAndroidPickerVisible] = useState(false);
  const [androidPickerMode, setAndroidPickerMode] = useState<'date' | 'time'>('date');
  const [androidWorkingDate, setAndroidWorkingDate] = useState<Date>(new Date());
  const [iosPickerVisible, setIosPickerVisible] = useState(false);
  const [iosWorkingDate, setIosWorkingDate] = useState<Date>(new Date());
  const DateTimePicker = useMemo(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('@react-native-community/datetimepicker').default as any;
    } catch {
      return null;
    }
  }, []);

  const getBaseReminderDate = () => {
    const fromInput = reminderInputToDate(reminderAt);
    if (fromInput) {
      return fromInput;
    }
    const base = new Date();
    base.setMinutes(base.getMinutes() + 5);
    base.setSeconds(0, 0);
    return base;
  };

  const openReminderPicker = () => {
    if (!DateTimePicker) {
      Alert.alert(
        'Reminder picker unavailable',
        'Install @react-native-community/datetimepicker and restart the app.'
      );
      return;
    }

    const baseDate = getBaseReminderDate();
    if (Platform.OS === 'android') {
      setAndroidWorkingDate(baseDate);
      setAndroidPickerMode('date');
      setAndroidPickerVisible(true);
      return;
    }

    setIosWorkingDate(baseDate);
    setIosPickerVisible(true);
  };

  const onClearReminder = () => {
    onChangeReminderAt('');
    setAndroidPickerVisible(false);
    setIosPickerVisible(false);
  };

  const onAndroidPickerChange = (event: { type?: string }, selectedDate?: Date) => {
    if (event?.type === 'dismissed' || !selectedDate) {
      setAndroidPickerVisible(false);
      return;
    }

    if (androidPickerMode === 'date') {
      const mergedDate = new Date(selectedDate);
      mergedDate.setHours(androidWorkingDate.getHours(), androidWorkingDate.getMinutes(), 0, 0);
      setAndroidWorkingDate(mergedDate);
      setAndroidPickerMode('time');
      return;
    }

    const mergedDate = new Date(androidWorkingDate);
    mergedDate.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
    onChangeReminderAt(fromDateToReminderInputValue(mergedDate));
    setAndroidPickerVisible(false);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        style={styles.container}>
        <View
          style={[
            styles.header,
            {
              paddingTop: 14 + (Platform.OS === 'android' ? insets.top : 0),
            },
          ]}>
          <Pressable onPress={onClose}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{mode === 'create' ? 'New note' : 'Edit note'}</Text>
          <Pressable onPress={onSave}>
            <Text style={styles.save}>Save</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <TextInput
            value={title}
            onChangeText={onChangeTitle}
            placeholder="Title"
            placeholderTextColor="#9ca3af"
            style={styles.titleInput}
            maxLength={120}
          />

          <TextInput
            value={folder}
            onChangeText={onChangeFolder}
            placeholder="Folder (optional)"
            placeholderTextColor="#9ca3af"
            style={styles.metaInput}
            maxLength={40}
          />

          {availableFolders.length > 0 ? (
            <View style={styles.existingFoldersBlock}>
              <Text style={styles.existingFoldersLabel}>Existing folders</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.existingFoldersRow}>
                {availableFolders.map((folderName) => {
                  const active = folderName === folder.trim();
                  return (
                    <Pressable
                      key={folderName}
                      style={[styles.existingFolderChip, active ? styles.existingFolderChipActive : null]}
                      onPress={() => onChangeFolder(folderName)}>
                      <Text
                        style={[
                          styles.existingFolderChipText,
                          active ? styles.existingFolderChipTextActive : null,
                        ]}>
                        {folderName}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <TextInput
            value={labels}
            onChangeText={onChangeLabels}
            placeholder="Labels (comma separated)"
            placeholderTextColor="#9ca3af"
            style={styles.metaInput}
            maxLength={120}
          />

          <Pressable style={styles.metaInput} onPress={openReminderPicker}>
            <Text style={reminderAt ? styles.metaInputText : styles.metaPlaceholder}>
              {reminderAt || 'Reminder (pick date and time)'}
            </Text>
          </Pressable>

          <View style={styles.reminderActions}>
            <Pressable style={styles.reminderActionButton} onPress={openReminderPicker}>
              <Text style={styles.reminderActionText}>{reminderAt ? 'Change' : 'Set'}</Text>
            </Pressable>
            {reminderAt ? (
              <Pressable
                style={[styles.reminderActionButton, styles.reminderClearButton]}
                onPress={onClearReminder}>
                <Text style={[styles.reminderActionText, styles.reminderClearText]}>Clear</Text>
              </Pressable>
            ) : null}
          </View>

          <TextInput
            value={content}
            onChangeText={onChangeContent}
            placeholder="Write your note..."
            placeholderTextColor="#9ca3af"
            style={styles.contentInput}
            multiline
            textAlignVertical="top"
          />
        </ScrollView>

        {DateTimePicker && Platform.OS === 'android' && androidPickerVisible ? (
          <DateTimePicker
            value={androidWorkingDate}
            mode={androidPickerMode}
            is24Hour
            onChange={onAndroidPickerChange}
          />
        ) : null}

        {DateTimePicker && Platform.OS === 'ios' && iosPickerVisible ? (
          <View style={styles.iosPickerCard}>
            <DateTimePicker
              value={iosWorkingDate}
              mode="datetime"
              display="spinner"
              onChange={(_: unknown, selectedDate?: Date) => {
                if (!selectedDate) {
                  return;
                }
                setIosWorkingDate(selectedDate);
                onChangeReminderAt(fromDateToReminderInputValue(selectedDate));
              }}
            />
            <View style={styles.iosPickerActions}>
              <Pressable
                style={[styles.reminderActionButton, styles.reminderClearButton]}
                onPress={onClearReminder}>
                <Text style={[styles.reminderActionText, styles.reminderClearText]}>Clear</Text>
              </Pressable>
              <Pressable style={styles.reminderActionButton} onPress={() => setIosPickerVisible(false)}>
                <Text style={styles.reminderActionText}>Done</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  cancel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4b5563',
  },
  save: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  body: {
    padding: 16,
    gap: 12,
    flexGrow: 1,
  },
  titleInput: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  metaInput: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#111827',
  },
  metaInputText: {
    fontSize: 15,
    color: '#111827',
  },
  metaPlaceholder: {
    fontSize: 15,
    color: '#9ca3af',
  },
  existingFoldersBlock: {
    gap: 8,
    marginTop: -4,
  },
  existingFoldersLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
  },
  existingFoldersRow: {
    gap: 8,
    paddingBottom: 2,
  },
  existingFolderChip: {
    borderRadius: 999,
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  existingFolderChipActive: {
    backgroundColor: '#1d4ed8',
  },
  existingFolderChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  existingFolderChipTextActive: {
    color: '#ffffff',
  },
  reminderActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -4,
  },
  reminderActionButton: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  reminderActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1f2937',
  },
  reminderClearButton: {
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  reminderClearText: {
    color: '#dc2626',
  },
  iosPickerCard: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  iosPickerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingVertical: 8,
  },
  contentInput: {
    minHeight: 240,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
    color: '#111827',
  },
});
