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

import { ChecklistItem } from '@/types/note';
import {
  fromDateToReminderInputValue,
  reminderInputToDate,
} from '@/services/reminder-utils';

type ChecklistEditorModalProps = {
  visible: boolean;
  mode: 'create' | 'edit';
  title: string;
  items: ChecklistItem[];
  reminderAt: string;
  onChangeTitle: (value: string) => void;
  onChangeItems: (items: ChecklistItem[]) => void;
  onChangeReminderAt: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
};

export function ChecklistEditorModal({
  visible,
  mode,
  title,
  items,
  reminderAt,
  onChangeTitle,
  onChangeItems,
  onChangeReminderAt,
  onClose,
  onSave,
}: ChecklistEditorModalProps) {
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

  const addItem = () => {
    onChangeItems([
      ...items,
      {
        id: `check-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        text: '',
        done: false,
      },
    ]);
  };

  const updateItemText = (id: string, text: string) => {
    onChangeItems(items.map((item) => (item.id === id ? { ...item, text } : item)));
  };

  const toggleItem = (id: string) => {
    onChangeItems(items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  const removeItem = (id: string) => {
    onChangeItems(items.filter((item) => item.id !== id));
  };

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
          <Text style={styles.headerTitle}>{mode === 'create' ? 'New checklist' : 'Edit checklist'}</Text>
          <Pressable onPress={onSave}>
            <Text style={styles.save}>Save</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <TextInput
            value={title}
            onChangeText={onChangeTitle}
            placeholder="Checklist title"
            placeholderTextColor="#9ca3af"
            style={styles.titleInput}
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

          <View style={styles.itemsHeader}>
            <Text style={styles.itemsTitle}>Items</Text>
            <Pressable style={styles.addButton} onPress={addItem}>
              <Text style={styles.addButtonText}>+ Add Item</Text>
            </Pressable>
          </View>

          {items.length === 0 ? (
            <Text style={styles.emptyText}>No items yet. Tap + Add Item.</Text>
          ) : (
            items.map((item, index) => (
              <View key={item.id} style={styles.itemRow}>
                <Pressable
                  style={[styles.checkCircle, item.done ? styles.checkCircleDone : null]}
                  onPress={() => toggleItem(item.id)}>
                  <Text style={[styles.checkMark, item.done ? styles.checkMarkDone : null]}>✓</Text>
                </Pressable>
                <TextInput
                  value={item.text}
                  onChangeText={(text) => updateItemText(item.id, text)}
                  placeholder={`Item ${index + 1}`}
                  placeholderTextColor="#9ca3af"
                  style={[styles.itemInput, item.done ? styles.itemInputDone : null]}
                />
                <Pressable style={styles.removeButton} onPress={() => removeItem(item.id)}>
                  <Text style={styles.removeText}>×</Text>
                </Pressable>
              </View>
            ))
          )}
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
  itemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  itemsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  addButton: {
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#1d4ed8',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#9ca3af',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkCircleDone: {
    borderColor: '#22c55e',
    backgroundColor: '#dcfce7',
  },
  checkMark: {
    fontSize: 15,
    color: '#9ca3af',
    fontWeight: '700',
  },
  checkMarkDone: {
    color: '#15803d',
  },
  itemInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#111827',
    fontSize: 15,
  },
  itemInputDone: {
    textDecorationLine: 'line-through',
    color: '#6b7280',
  },
  removeButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: '#b91c1c',
    fontSize: 18,
    lineHeight: 18,
    fontWeight: '700',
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
});
