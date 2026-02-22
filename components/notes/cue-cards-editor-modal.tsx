import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CueCardItem } from "@/types/note";

type CueCardsEditorModalProps = {
  visible: boolean;
  mode: "create" | "edit";
  title: string;
  cards: CueCardItem[];
  onChangeTitle: (value: string) => void;
  onChangeCards: (cards: CueCardItem[]) => void;
  onClose: () => void;
  onSave: () => void;
};

export function CueCardsEditorModal({
  visible,
  mode,
  title,
  cards,
  onChangeTitle,
  onChangeCards,
  onClose,
  onSave,
}: CueCardsEditorModalProps) {
  const insets = useSafeAreaInsets();

  const addCard = () => {
    onChangeCards([
      ...cards,
      {
        id: `cue-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        front: "",
        back: "",
      },
    ]);
  };

  const updateCard = (id: string, field: "front" | "back", value: string) => {
    onChangeCards(cards.map((card) => (card.id === id ? { ...card, [field]: value } : card)));
  };

  const removeCard = (id: string) => {
    onChangeCards(cards.filter((card) => card.id !== id));
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={styles.container}
      >
        <View
          style={[
            styles.header,
            {
              paddingTop: 14 + (Platform.OS === "android" ? insets.top : 0),
            },
          ]}
        >
          <Pressable onPress={onClose}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{mode === "create" ? "New cue cards" : "Edit cue cards"}</Text>
          <Pressable onPress={onSave}>
            <Text style={styles.save}>Save</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <TextInput
            value={title}
            onChangeText={onChangeTitle}
            placeholder="Deck title"
            placeholderTextColor="#9ca3af"
            style={styles.titleInput}
            maxLength={120}
          />

          <View style={styles.cardsHeader}>
            <Text style={styles.cardsTitle}>Cards</Text>
            <Pressable style={styles.addButton} onPress={addCard}>
              <Text style={styles.addButtonText}>+ Add Card</Text>
            </Pressable>
          </View>

          {cards.length === 0 ? (
            <Text style={styles.emptyText}>No cards yet. Tap + Add Card.</Text>
          ) : (
            cards.map((card, index) => (
              <View key={card.id} style={styles.cardBlock}>
                <View style={styles.cardBlockHeader}>
                  <Text style={styles.cardNumber}>Card {index + 1}</Text>
                  <Pressable style={styles.removeButton} onPress={() => removeCard(card.id)}>
                    <Text style={styles.removeText}>×</Text>
                  </Pressable>
                </View>
                <TextInput
                  value={card.front}
                  onChangeText={(value) => updateCard(card.id, "front", value)}
                  placeholder="Front (question/prompt)"
                  placeholderTextColor="#9ca3af"
                  style={styles.cardInput}
                />
                <TextInput
                  value={card.back}
                  onChangeText={(value) => updateCard(card.id, "back", value)}
                  placeholder="Back (answer)"
                  placeholderTextColor="#9ca3af"
                  style={styles.cardInput}
                  multiline
                />
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  cancel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#4b5563",
  },
  save: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1d4ed8",
  },
  body: {
    padding: 16,
    gap: 12,
    flexGrow: 1,
  },
  titleInput: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  cardsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  cardsTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
  },
  addButton: {
    borderWidth: 1,
    borderColor: "#bfdbfe",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#1d4ed8",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyText: {
    color: "#6b7280",
    fontSize: 14,
    marginTop: 4,
  },
  cardBlock: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    padding: 12,
    gap: 10,
  },
  cardBlockHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardNumber: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
  },
  cardInput: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#111827",
    fontSize: 15,
    backgroundColor: "#ffffff",
  },
  removeButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: {
    color: "#b91c1c",
    fontSize: 18,
    lineHeight: 18,
    fontWeight: "700",
  },
});
