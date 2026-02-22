import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useMemo, useState } from "react";

import { CueCardItem } from "@/types/note";

type CueCardsStudyModalProps = {
  visible: boolean;
  title: string;
  cards: CueCardItem[];
  onClose: () => void;
  onEditDeck: () => void;
};

export function CueCardsStudyModal({
  visible,
  title,
  cards,
  onClose,
  onEditDeck,
}: CueCardsStudyModalProps) {
  const [index, setIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);

  const safeCards = useMemo(
    () =>
      cards.filter(
        (card) => card.front.trim().length > 0 || card.back.trim().length > 0,
      ),
    [cards],
  );

  const current = safeCards[index] || null;

  const close = () => {
    setIndex(0);
    setShowBack(false);
    onClose();
  };

  const next = () => {
    if (safeCards.length === 0) return;
    setIndex((currentIndex) => Math.min(safeCards.length - 1, currentIndex + 1));
    setShowBack(false);
  };

  const prev = () => {
    if (safeCards.length === 0) return;
    setIndex((currentIndex) => Math.max(0, currentIndex - 1));
    setShowBack(false);
  };

  const editDeck = () => {
    setIndex(0);
    setShowBack(false);
    onEditDeck();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={close}>
            <Text style={styles.headerButton}>Close</Text>
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title || "Cue Cards"}
          </Text>
          <Pressable onPress={editDeck}>
            <Text style={styles.headerButton}>Edit</Text>
          </Pressable>
        </View>

        {current ? (
          <>
            <Text style={styles.counter}>
              Card {index + 1} of {safeCards.length}
            </Text>

            <Pressable style={styles.card} onPress={() => setShowBack((currentShow) => !currentShow)}>
              <Text style={styles.cardFaceLabel}>{showBack ? "Back" : "Front"}</Text>
              <Text style={styles.cardText}>{showBack ? current.back || "(No back text)" : current.front || "(No front text)"}</Text>
              <Text style={styles.cardHint}>Tap card to flip</Text>
            </Pressable>

            <View style={styles.navRow}>
              <Pressable
                style={[styles.navButton, index === 0 ? styles.navButtonDisabled : null]}
                onPress={prev}
                disabled={index === 0}
              >
                <Text style={styles.navButtonText}>Previous</Text>
              </Pressable>
              <Pressable
                style={[styles.navButton, index === safeCards.length - 1 ? styles.navButtonDisabled : null]}
                onPress={next}
                disabled={index === safeCards.length - 1}
              >
                <Text style={styles.navButtonText}>Next</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No cue cards</Text>
            <Text style={styles.emptyText}>Add at least one cue card in Edit mode.</Text>
            <Pressable style={styles.editButton} onPress={editDeck}>
              <Text style={styles.editButtonText}>Edit Deck</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    padding: 16,
    paddingTop: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
    gap: 10,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  headerButton: {
    color: "#1d4ed8",
    fontSize: 15,
    fontWeight: "700",
  },
  counter: {
    textAlign: "center",
    color: "#475569",
    fontWeight: "600",
    marginBottom: 12,
  },
  card: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 18,
    justifyContent: "center",
    alignItems: "center",
    gap: 14,
  },
  cardFaceLabel: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "700",
    textTransform: "uppercase",
  },
  cardText: {
    fontSize: 24,
    color: "#0f172a",
    fontWeight: "700",
    textAlign: "center",
  },
  cardHint: {
    fontSize: 13,
    color: "#64748b",
  },
  navRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    marginBottom: 14,
  },
  navButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1d4ed8",
  },
  navButtonDisabled: {
    backgroundColor: "#94a3b8",
  },
  navButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  emptyText: {
    color: "#64748b",
    textAlign: "center",
  },
  editButton: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#1d4ed8",
  },
  editButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
});
