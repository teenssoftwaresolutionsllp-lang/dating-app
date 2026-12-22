import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function AskUsDashboardScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/settings");
            }
          }}
          style={styles.backButton}
          accessibilityLabel="Back to Settings"
        >
          <Ionicons name="arrow-back" size={24} color="#0D7A74" />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Help</Text>
          <Text style={styles.headerSubtitle}>
            24×7 support to help you every step of the way
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionLabel}>CUSTOMER SUPPORT</Text>

        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.78}
          onPress={() => router.push("/track-requests" as any)}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="clipboard-outline" size={24} color="#0D7A74" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Track Requests</Text>
            <Text style={styles.cardSubtitle}>
              View your active issues and previous requests
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#0D7A74" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.78}
          onPress={() => router.push("/customer-support" as any)}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="headset-outline" size={24} color="#0D7A74" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>24×7 Customer Support</Text>
            <Text style={styles.cardSubtitle}>
              Chat with our AI customer care assistant
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#0D7A74" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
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
  headerTextWrap: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#111827" },
  headerSubtitle: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  content: { padding: 16, gap: 14 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: "#6B7280",
    marginBottom: 2,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E6F4F1",
    justifyContent: "center",
    alignItems: "center",
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  cardSubtitle: { fontSize: 13, color: "#6B7280", marginTop: 2 },
});
