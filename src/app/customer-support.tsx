import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { supportApi, type SupportHistoryMessage } from "@/services/supportApi";

interface ChatMessage extends SupportHistoryMessage {
  id: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: "Hello👋! How can I help you today?",
};

export default function CustomerSupportScreen() {
  const router = useRouter();
  const listRef = useRef<ScrollView>(null);
  const isNearBottomRef = useRef(true);
  const [showScrollToLatest, setShowScrollToLatest] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedMessage, setFailedMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await supportApi.getHistory();
        if (mounted && Array.isArray(data.history) && data.history.length > 0) {
          setMessages([
            WELCOME_MESSAGE,
            ...data.history.map((m, i) => ({ ...m, id: `hist-${i}` })),
          ]);
        }
      } catch {
        // Keep welcome message if history is unavailable
      } finally {
        if (mounted) setLoadingHistory(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      if (isNearBottomRef.current) {
        listRef.current?.scrollToEnd({ animated: false });
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (isNearBottomRef.current) {
      const t = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: false });
      }, 30);
      return () => clearTimeout(t);
    }
  }, [messages.length]);

  const sendText = async (trimmed: string, appendUserBubble: boolean) => {
    if (!trimmed || sending) return;
    setError(null);
    setFailedMessage(null);
    isNearBottomRef.current = true;
    setShowScrollToLatest(false);
    if (appendUserBubble) {
      setInput("");
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}-${Math.random()}`, role: "user", content: trimmed },
      ]);
    }
    setSending(true);

    try {
      const res = await supportApi.sendMessage(trimmed);
      if (!res?.reply) {
        throw new Error("Empty response from customer support.");
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}-${Math.random()}`, role: "assistant", content: res.reply },
      ]);
    } catch (err: any) {
      setFailedMessage(trimmed);
      setError(err?.message || "Unable to reach customer support. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleSend = () => sendText(input.trim(), true);
  const handleRetry = () => {
    if (failedMessage) {
      void sendText(failedMessage, false);
    }
  };

  const handleEndChat = async () => {
    if (ending) return;
    setEnding(true);
    setError(null);
    try {
      await supportApi.endChat();
      setMessages([WELCOME_MESSAGE]);
    } catch (err: any) {
      setError(err?.message || "Could not end chat session.");
    } finally {
      setEnding(false);
    }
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
          accessibilityLabel="Back to Ask Us"
        >
          <Ionicons name="arrow-back" size={24} color="#0D7A74" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>24×7 Customer Support</Text>
          <Text style={styles.headerSubtitle}>AI Customer Care</Text>
        </View>
        <TouchableOpacity
          onPress={handleEndChat}
          disabled={ending}
          style={styles.endChatButton}
        >
          <Text style={styles.endChatText}>{ending ? "Ending..." : "End Chat"}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {loadingHistory ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color="#0D7A74" />
          </View>
        ) : (
          <ScrollView
            ref={listRef}
            style={styles.flex}
            contentContainerStyle={styles.listContent}
            scrollEventThrottle={16}
            onScroll={(e) => {
              const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
              const nearBottom =
                layoutMeasurement.height + contentOffset.y >= contentSize.height - 60;
              isNearBottomRef.current = nearBottom;
              setShowScrollToLatest(!nearBottom);
            }}
            onContentSizeChange={() => {
              if (isNearBottomRef.current) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
          >
            {messages.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.bubble,
                  item.role === "user" ? styles.userBubble : styles.botBubble,
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    item.role === "user" ? styles.userText : styles.botText,
                  ]}
                >
                  {item.content}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}

        {showScrollToLatest && (
          <TouchableOpacity
            style={styles.scrollToLatestBtn}
            onPress={() => {
              isNearBottomRef.current = true;
              setShowScrollToLatest(false);
              listRef.current?.scrollToEnd({ animated: false });
            }}
          >
            <Ionicons name="arrow-down" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            {failedMessage && (
              <TouchableOpacity onPress={handleRetry} disabled={sending}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask a question..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={2000}
            editable={!sending}
            returnKeyType="send"
            blurOnSubmit={false}
            onSubmitEditing={handleSend}
            onKeyPress={(e: any) => {
              if (e?.nativeEvent?.key === "Enter" && !e?.nativeEvent?.shiftKey) {
                e.preventDefault?.();
                handleSend();
              }
            }}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!input.trim() || sending) && styles.sendDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: { padding: 4, marginRight: 10 },
  headerTitleWrap: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#111827" },
  headerSubtitle: { fontSize: 12, color: "#6B7280" },
  endChatButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  endChatText: { fontSize: 12, fontWeight: "600", color: "#EF4444" },
  listContent: { padding: 16, gap: 10 },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#0D7A74" },
  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  userText: { color: "#FFFFFF" },
  botText: { color: "#111827" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorText: { flex: 1, fontSize: 12, color: "#B91C1C" },
  retryText: { fontSize: 12, fontWeight: "700", color: "#0D7A74", marginLeft: 12 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    color: "#111827",
    fontSize: 14,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0D7A74",
    justifyContent: "center",
    alignItems: "center",
  },
  sendDisabled: { opacity: 0.5 },
  scrollToLatestBtn: {
    position: "absolute",
    right: 16,
    bottom: 76,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#0D7A74",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
});
