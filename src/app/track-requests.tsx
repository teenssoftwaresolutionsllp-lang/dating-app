import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { supportApi, type SupportTicket } from "@/services/supportApi";

export default function TrackRequestsScreen() {
  const router = useRouter();
  const [active, setActive] = useState<SupportTicket[]>([]);
  const [history, setHistory] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await supportApi.getTickets();
      setActive(data.active);
      setHistory(data.history);
    } catch (err: any) {
      setError(err?.message || "Could not load support requests.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      void loadTickets();
    }, []),
  );

  const renderTicket = (t: SupportTicket, isActive: boolean) => {
    const expanded = expandedId === t.id;
    return (
      <TouchableOpacity
        key={t.id}
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => setExpandedId(expanded ? null : t.id)}
      >
        <View style={styles.cardTop}>
          <View style={styles.flex}>
            <Text style={styles.subject}>{t.subject}</Text>
            <Text style={styles.meta}>
              {t.publicTicketId || t.id} · {new Date(t.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <View style={[styles.badge, isActive ? styles.badgeActive : styles.badgeDone]}>
            <Text style={[styles.badgeText, isActive ? styles.badgeTextActive : styles.badgeTextDone]}>
              {t.status.toUpperCase()}
            </Text>
          </View>
        </View>
        {expanded && (
          <View style={styles.details}>
            <Text style={styles.description}>{t.description}</Text>
            <Text style={styles.updated}>
              Last updated: {new Date(t.updatedAt).toLocaleString()}
            </Text>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={async () => {
                await supportApi.updateTicketStatus(
                  t.id,
                  isActive ? "resolved" : "in_progress",
                );
                await loadTickets();
              }}
            >
              <Text style={styles.actionText}>
                {isActive ? "Mark as Resolved" : "Reopen Request"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/help-center");
            }
          }}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#0D7A74" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Track Requests</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color="#0D7A74" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {error && <Text style={styles.errorText}>{error}</Text>}

          <Text style={styles.sectionTitle}>ACTIVE REQUESTS</Text>
          {active.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No active requests</Text>
            </View>
          ) : (
            active.map((t) => renderTicket(t, true))
          )}

          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
            PREVIOUS REQUESTS / HISTORY
          </Text>
          {history.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No previous requests</Text>
            </View>
          ) : (
            history.map((t) => renderTicket(t, false))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: { padding: 4, marginRight: 12 },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  content: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 11, fontWeight: "700", color: "#6B7280", letterSpacing: 0.8 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  subject: { fontSize: 15, fontWeight: "600", color: "#111827" },
  meta: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeActive: { backgroundColor: "#E6F4F1" },
  badgeDone: { backgroundColor: "#F3F4F6" },
  badgeText: { fontSize: 11, fontWeight: "700" },
  badgeTextActive: { color: "#0D7A74" },
  badgeTextDone: { color: "#6B7280" },
  details: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#F3F4F6", gap: 6 },
  description: { fontSize: 13, color: "#374151", lineHeight: 18 },
  updated: { fontSize: 11, color: "#9CA3AF" },
  actionBtn: { alignSelf: "flex-start", marginTop: 4 },
  actionText: { fontSize: 13, fontWeight: "600", color: "#0D7A74" },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
  },
  emptyText: { fontSize: 13, color: "#6B7280" },
  errorText: { fontSize: 13, color: "#B91C1C" },
});
