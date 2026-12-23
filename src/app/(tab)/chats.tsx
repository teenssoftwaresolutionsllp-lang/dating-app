import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ImageSourcePropType,
  Alert,
  Modal,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderStatusBar } from '@/components/HeaderStatusBar';
import { CustomTabBar } from '@/components/CustomTabBar';
import { badgeService } from '@/services/badgeService';
import { useTranslation } from 'react-i18next';
import { ASSET_IMAGES, CALL_LOGS, ChatMessage, CallLog } from '@/constants/datingData';
import { formatApiImageUrl } from '@/services/api';
import {
  getConversations,
  getConversation,
  likeConversation,
  markConversationAsRead,
  sendMessage,
} from '@/services/messageApi';
import { callApi, type IncomingCallData, type CallHistoryItem } from '@/services/callApi';
import { blockUser, reportUser, unmatchUser } from '@/services/matchApi';
import { authStorage } from '@/services/authStorage';
import { rtmChatService } from '@/services/rtmChatService';
import { socketService } from '@/services/socketService';
import { getLocalizedErrorMessage, getLocalizedErrorTitle } from '@/utils/localizationHelpers';
import { useTheme } from '@/hooks/use-theme';

interface ChatScreenProps {
  showTabBar?: boolean;
  showHeaderBar?: boolean;
}

interface SelectedConversation {
  partnerId: string;
  matchId?: string | null;
  name: string;
  avatar: ImageSourcePropType;
  isOnline: boolean;
  isMatched: boolean;
  messagesRemaining: number | null;
  isUnavailable?: boolean;
  unavailableReason?: string;
  messages: {
    id: string;
    sender: 'user' | 'contact';
    text: string;
    time: string;
    messageType?: 'text' | 'image' | 'audio' | 'system' | 'call';
    metadata?: {
      callId?: string;
      callType?: 'audio' | 'video';
      status?: 'initiated' | 'ringing' | 'accepted' | 'rejected' | 'missed' | 'ended';
      durationSeconds?: number;
      containsMaskedContact?: boolean;
      maskReason?: string;
    } | null;
  }[];
}

interface ChatListItem extends ChatMessage {
  partnerId: string;
  matchId?: string | null;
  isMatched: boolean;
  messagesRemaining: number | null;
  isUnavailable?: boolean;
  unavailableReason?: string;
}

export default function ChatScreen({
  showTabBar = true,
  showHeaderBar = true,
}: ChatScreenProps = {}) {
  const theme = useTheme();
  const isDark = theme.isDark;
  const { t } = useTranslation();
  const {
    partnerId: routePartnerId,
    partnerName: routePartnerName,
    partnerPhoto: routePartnerPhoto,
  } = useLocalSearchParams<{
    partnerId?: string | string[];
    partnerName?: string | string[];
    partnerPhoto?: string | string[];
  }>();
  const requestedPartnerId = Array.isArray(routePartnerId)
    ? routePartnerId[0]
    : routePartnerId;
  const requestedPartnerName = Array.isArray(routePartnerName)
    ? routePartnerName[0]
    : routePartnerName;
  const requestedPartnerPhoto = Array.isArray(routePartnerPhoto)
    ? routePartnerPhoto[0]
    : routePartnerPhoto;
  const [activeTab, setActiveTab] = useState<'messages' | 'calls'>('messages');
  const [searchQuery, setSearchQuery] = useState('');
  const [chats, setChats] = useState<ChatListItem[]>([]);
  const [calls, setCalls] = useState<CallHistoryItem[]>([]);
  const [isLoadingCalls, setIsLoadingCalls] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [chatsError, setChatsError] = useState<string | null>(null);
  const [selectedConversation, setSelectedConversation] =
    useState<SelectedConversation | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isLikingPartner, setIsLikingPartner] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [safetyNotice, setSafetyNotice] = useState<string | null>(null);
  const [selectedCall, setSelectedCall] = useState<CallHistoryItem | null>(null);
  const [inputText, setInputText] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [showSafetyMenu, setShowSafetyMenu] = useState(false);
  const [safetyModalView, setSafetyModalView] = useState<
    'menu' | 'report' | 'confirmUnmatch' | 'confirmBlock'
  >('menu');
  const [safetyFeedback, setSafetyFeedback] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<string>('harassment');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isSafetySubmitting, setIsSafetySubmitting] = useState(false);
  const [safetyError, setSafetyError] = useState<string | null>(null);
  const messagesScrollRef = useRef<ScrollView>(null);
  const lastOpenedPartnerId = useRef<string | null>(null);
  const activePartnerIdRef = useRef<string | null>(null);
  const seenRealtimeMsgIdsRef = useRef<Set<string>>(new Set());
  const isCallingRef = useRef(false);

  const handleStartCall = async (
    type: 'audio' | 'video',
    targetPartnerId?: string,
    targetPartnerName?: string,
    targetPartnerAvatar?: string | null
  ) => {
    const partnerId = targetPartnerId || selectedConversation?.partnerId;
    if (!partnerId || isCalling || isCallingRef.current) return;
    isCallingRef.current = true;
    try {
      setIsCalling(true);
      const res = await callApi.initiateCall(partnerId, type);

      // Broadcast instant RTM incoming call event (<100ms delivery to recipient)
      const myId = await authStorage.getUserId();
      void rtmChatService.publishRealtimeMessage(partnerId, {
        id: `call_${res.callId}`,
        senderId: myId || '',
        receiverId: partnerId,
        content: `Incoming ${type} call`,
        messageType: 'call',
        createdAt: new Date().toISOString(),
        metadata: {
          event: 'INCOMING_CALL',
          callId: res.callId,
          channelName: res.channelName,
          callType: type,
          callerName: res.callerName || 'Match',
          callerAvatar: res.callerAvatar || null,
        },
      });
      router.push({
        pathname: '/call/[callId]',
        params: {
          callId: res.callId,
          channelName: res.channelName,
          token: res.token,
          appId: res.appId,
          uid: String(res.uid),
          callType: type,
          partnerId,
          matchName:
            targetPartnerName ||
            selectedConversation?.name ||
            res.receiverName ||
            'Match',
          matchAvatar:
            targetPartnerAvatar ||
            (typeof selectedConversation?.avatar === 'object' &&
              selectedConversation.avatar &&
              'uri' in selectedConversation.avatar
              ? (selectedConversation.avatar as any).uri
              : typeof requestedPartnerPhoto === 'string'
                ? requestedPartnerPhoto
                : res.receiverAvatar ?? undefined),
          isCaller: 'true',
        },
      });
    } catch (err: any) {
      Alert.alert(
        getLocalizedErrorTitle('Call Failed', t),
        getLocalizedErrorMessage(err, t),
      );
    } finally {
      setIsCalling(false);
      setTimeout(() => {
        isCallingRef.current = false;
      }, 800);
    }
  };

  const loadChats = useCallback(async () => {
    const conversations = await getConversations();
    setChats(
      conversations.map((conversation) => ({
        id: conversation.conversationId,
        partnerId: conversation.partner.id,
        matchId: conversation.matchId ?? null,
        name: conversation.partner.name,
        avatar: conversation.partner.primaryPhoto
          ? { uri: formatApiImageUrl(conversation.partner.primaryPhoto) }
          : ASSET_IMAGES.userProfile,
        lastMessage: conversation.lastMessage?.content || 'Say hello',
        timestamp: conversation.lastMessage?.createdAt
          ? new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
          : '',
        unreadCount:
          conversation.unreadCount > 0 ? conversation.unreadCount : undefined,
        isOnline: conversation.isUnavailable ? false : conversation.partner.isOnline,
        isMatched: conversation.isMatched,
        messagesRemaining: conversation.messagesRemaining,
        isUnavailable: Boolean(conversation.isUnavailable || conversation.partner.isUnavailable),
        unavailableReason: conversation.unavailableReason,
      })),
    );
    setChatsError(null);
    conversations.forEach((conv) => {
      if (conv.conversationId) {
        void rtmChatService.subscribeToConversation(conv.conversationId);
      }
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!selectedConversation && !selectedCall) return;

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (selectedConversation) {
            activePartnerIdRef.current = null;
            badgeService.setActiveConversation(null, null);
            setSelectedConversation(null);
            setMessageError(null);
            void loadChats().finally(() => void badgeService.refresh());
            return true;
          }
          if (selectedCall) {
            setSelectedCall(null);
            return true;
          }
          return false;
        },
      );

      return () => subscription.remove();
    }, [selectedConversation, selectedCall, loadChats]),
  );

  const loadCalls = useCallback(async () => {
    try {
      setIsLoadingCalls(true);
      const items = await callApi.getCallHistory();
      setCalls(items);
    } catch (err) {
      console.warn('Failed to load call history:', err);
    } finally {
      setIsLoadingCalls(false);
    }
  }, []);

  useEffect(
    () =>
      socketService.onRelationshipChanged(({ otherUserId, action }) => {
        if (action === 'blocked') {
          setChats((current) =>
            current.filter((chat) => chat.partnerId !== otherUserId),
          );
          setCalls((current) =>
            current.filter((call) => call.partnerId !== otherUserId),
          );
          setSelectedConversation((current) =>
            current?.partnerId === otherUserId ? null : current,
          );
          setSelectedCall((current) =>
            current?.partnerId === otherUserId ? null : current,
          );
          if (activePartnerIdRef.current === otherUserId) {
            activePartnerIdRef.current = null;
            badgeService.setActiveConversation(null, null);
          }
        } else {
          void Promise.all([loadChats(), loadCalls()]);
        }
        void badgeService.refresh();
      }),
    [loadCalls, loadChats],
  );

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const refreshData = async () => {
        try {
          await Promise.all([loadChats(), loadCalls()]);
        } catch (error) {
          if (isActive) {
            setChatsError(
              error instanceof Error ? error.message : 'Unable to load chats.',
            );
            console.warn('Failed to load chats or calls:', error);
          }
        } finally {
          if (isActive) {
            setIsLoadingChats(false);
            setIsLoadingCalls(false);
          }
        }
      };

      void refreshData();
      const interval = setInterval(() => void refreshData(), 5000);
      return () => {
        isActive = false;
        clearInterval(interval);
      };
    }, [loadChats, loadCalls]),
  );

  const filteredChats = chats.filter(
    (chat) =>
      chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const filteredCalls = calls.filter(
    (call) =>
      call.partnerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.callType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.status.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const activePartnerId = selectedConversation?.partnerId;
  useEffect(() => {
    if (!activePartnerId) return;

    let isActive = true;
    const refreshMessages = async () => {
      try {
        const history = await getConversation(activePartnerId);
        if (!isActive) return;
        setSelectedConversation((current) =>
          current?.partnerId === activePartnerId
            ? {
              ...current,
              messages: history.items
                .slice()
                .sort(
                  (left, right) =>
                    new Date(left.createdAt).getTime() -
                    new Date(right.createdAt).getTime(),
                )
                .map((message) => ({
                  id: message.id,
                  sender: message.isOwn ? 'user' : 'contact',
                  text: message.content || '',
                  time: new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  messageType: message.messageType,
                  metadata: message.metadata,
                })),
              isMatched: history.isMatched,
              matchId: history.matchId ?? current.matchId ?? null,
              messagesRemaining: history.messagesRemaining,
              isUnavailable: Boolean(history.isUnavailable),
              unavailableReason: history.unavailableReason,
              ...(history.isUnavailable
                ? {
                  name: 'Account unavailable',
                  avatar: ASSET_IMAGES.userProfile,
                  isOnline: false,
                }
                : {}),
            }
            : current,
        );
        setMessageError(null);
        void badgeService.refresh();
      } catch (error) {
        if (isActive) {
          setMessageError(
            error instanceof Error
              ? error.message
              : 'Unable to load this conversation.',
          );
          console.warn('Failed to refresh conversation:', error);
        }
      } finally {
        if (isActive) setIsLoadingMessages(false);
      }
    };

    void refreshMessages();
    const interval = setInterval(() => void refreshMessages(), 3000);
    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [activePartnerId]);

  // Setup Agora RTM real-time instant chat listener
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let isMounted = true;

    const setupRtm = async () => {
      try {
        const myId = await authStorage.getUserId();
        if (!myId || !isMounted) return;
        await rtmChatService.init(myId);

        if (!isMounted) return;
        unsubscribe = rtmChatService.onMessage((incomingMsg) => {
          if (
            incomingMsg.messageType === 'call' &&
            incomingMsg.metadata?.event === 'INCOMING_CALL'
          ) {
            return;
          }
          if (incomingMsg.senderId === myId) {
            return;
          }
          if (incomingMsg.id) {
            if (seenRealtimeMsgIdsRef.current.has(incomingMsg.id)) {
              return;
            }
            seenRealtimeMsgIdsRef.current.add(incomingMsg.id);
            if (seenRealtimeMsgIdsRef.current.size > 500) {
              const oldest = seenRealtimeMsgIdsRef.current.values().next().value;
              if (oldest) seenRealtimeMsgIdsRef.current.delete(oldest);
            }
          }

          const isViewingSender =
            activePartnerIdRef.current === incomingMsg.senderId;

          // If the message is from the active partner, append and mark read immediately
          setSelectedConversation((current) => {
            if (!current || current.partnerId !== incomingMsg.senderId) return current;
            if (current.messages.some((m) => m.id === incomingMsg.id)) return current;
            return {
              ...current,
              messages: [
                ...current.messages,
                {
                  id: incomingMsg.id,
                  sender: 'contact',
                  text: incomingMsg.content || '',
                  time: new Date(incomingMsg.createdAt || Date.now()).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  messageType: (incomingMsg.messageType as any) || 'text',
                  metadata: incomingMsg.metadata,
                },
              ],
            };
          });

          if (isViewingSender) {
            void markConversationAsRead(incomingMsg.senderId).then(
              () => void badgeService.refresh(),
            );
          }

          // Update chat preview; never increment unread count for the currently open chat
          setChats((prevChats) =>
            prevChats.map((c) =>
              c.partnerId === incomingMsg.senderId
                ? {
                  ...c,
                  lastMessage: incomingMsg.content || 'New message',
                  timestamp: new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  unreadCount: isViewingSender ? undefined : (c.unreadCount || 0) + 1,
                }
                : c
            )
          );
        });
      } catch (err) {
        console.warn('[Chats] RTM setup error:', err);
      }
    };

    void setupRtm();

    const unsubscribeUpdates = rtmChatService.onMessagesUpdated((payload) => {
      const updates = payload?.updates || [];
      if (updates.length === 0) return;
      const updateMap = new Map(updates.map((item) => [item.id, item]));

      setSelectedConversation((current) => {
        if (!current) return current;
        let changed = false;
        const nextMessages = current.messages.map((msg) => {
          const update = updateMap.get(msg.id);
          if (!update) return msg;
          changed = true;
          return {
            ...msg,
            text: update.content,
            metadata: {
              ...(msg.metadata || {}),
              ...(update.metadata || {}),
            },
          };
        });
        return changed ? { ...current, messages: nextMessages } : current;
      });

      setChats((prevChats) =>
        prevChats.map((chat) => {
          if (payload.conversationId && chat.id !== payload.conversationId) {
            return chat;
          }
          const latestUpdate = updates[updates.length - 1];
          if (!latestUpdate) return chat;
          return {
            ...chat,
            lastMessage: latestUpdate.content || chat.lastMessage,
          };
        }),
      );
    });

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
      unsubscribeUpdates();
    };
  }, []);

  // Subscribe to WebSocket conversation room whenever active conversation changes
  useEffect(() => {
    if (!activePartnerId) return;
    const matchedChat = chats.find((c) => c.partnerId === activePartnerId);
    if (matchedChat?.id) {
      void rtmChatService.subscribeToConversation(matchedChat.id);
    }
  }, [activePartnerId, chats]);

  // Handle open individual chat detail screen
  const openChatDetail = useCallback((chat: ChatListItem) => {
    activePartnerIdRef.current = chat.partnerId;
    badgeService.setActiveConversation(chat.partnerId, chat.id);
    badgeService.decrementChats(chat.unreadCount || 0);
    setChats((prevChats) =>
      prevChats.map((c) =>
        c.partnerId === chat.partnerId ? { ...c, unreadCount: undefined } : c,
      ),
    );
    setSelectedConversation({
      partnerId: chat.partnerId,
      matchId: chat.matchId ?? null,
      name: chat.isUnavailable ? 'Account unavailable' : chat.name,
      avatar: chat.isUnavailable ? ASSET_IMAGES.userProfile : chat.avatar,
      isOnline: chat.isUnavailable ? false : Boolean(chat.isOnline),
      isMatched: chat.isMatched,
      messagesRemaining: chat.messagesRemaining,
      isUnavailable: Boolean(chat.isUnavailable),
      unavailableReason: chat.unavailableReason,
      messages: [],
    });
    setIsLoadingMessages(true);
    setMessageError(null);
    setSafetyNotice(null);
    void markConversationAsRead(chat.partnerId)
      .then(() => void badgeService.refresh())
      .catch(() => { });
  }, []);

  useEffect(() => {
    activePartnerIdRef.current = selectedConversation?.partnerId || null;
    const matchedChat = selectedConversation?.partnerId
      ? chats.find((c) => c.partnerId === selectedConversation.partnerId)
      : undefined;
    badgeService.setActiveConversation(
      selectedConversation?.partnerId || null,
      matchedChat?.id || null,
    );
  }, [selectedConversation?.partnerId, chats]);

  useEffect(() => {
    if (!requestedPartnerId) {
      lastOpenedPartnerId.current = null;
      return;
    }
    if (isLoadingChats || lastOpenedPartnerId.current === requestedPartnerId) {
      return;
    }

    const chat = chats.find((item) => item.partnerId === requestedPartnerId);
    const directChat: ChatListItem = chat ?? {
      id: requestedPartnerId,
      partnerId: requestedPartnerId,
      name: requestedPartnerName || 'New connection',
      avatar: requestedPartnerPhoto
        ? { uri: formatApiImageUrl(requestedPartnerPhoto) }
        : ASSET_IMAGES.userProfile,
      lastMessage: 'Say hello',
      timestamp: '',
      isOnline: false,
      isMatched: false,
      messagesRemaining: 2,
    };

    const frameId = requestAnimationFrame(() => {
      lastOpenedPartnerId.current = requestedPartnerId;
      openChatDetail(directChat);
      router.setParams({
        partnerId: undefined,
        partnerName: undefined,
        partnerPhoto: undefined,
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [
    requestedPartnerId,
    requestedPartnerName,
    requestedPartnerPhoto,
    isLoadingChats,
    chats,
    openChatDetail,
  ]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || !selectedConversation || isSendingMessage) return;

    setIsSendingMessage(true);
    setMessageError(null);
    try {
      const result = await sendMessage({
        receiverId: selectedConversation.partnerId,
        content: text.trim(),
      });
      const redactedMap = new Map(
        (result.redactedMessages || []).map((item) => [item.id, item]),
      );
      if (
        result.wasMasked ||
        (result.redactedMessages && result.redactedMessages.length > 0) ||
        result.message.metadata?.containsMaskedContact
      ) {
        setSafetyNotice('For your safety, phone numbers are hidden in chat.');
      }
      setSelectedConversation((current) =>
        current?.partnerId === selectedConversation.partnerId
          ? {
            ...current,
            isMatched: result.isMatched,
            messagesRemaining: result.messagesRemaining,
            messages: [
              ...current.messages.map((msg) => {
                const update = redactedMap.get(msg.id);
                if (!update) return msg;
                return {
                  ...msg,
                  text: update.content,
                  metadata: {
                    ...(msg.metadata || {}),
                    ...(update.metadata || {}),
                  },
                };
              }),
              {
                id: result.message.id,
                sender: 'user',
                text: result.message.content || '',
                time: new Date(result.message.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
                messageType: (result.message.messageType as any) || 'text',
                metadata: result.message.metadata,
              },
            ],
          }
          : current,
      );
      // Update the chat preview in the list view immediately
      setChats((prevChats) =>
        prevChats.map((c) =>
          c.partnerId === selectedConversation.partnerId
            ? {
              ...c,
              lastMessage: result.message.content || text.trim(),
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            }
            : c,
        ),
      );
      setInputText('');
    } catch (error) {
      setMessageError(
        error instanceof Error ? error.message : 'Message could not be sent.',
      );
      console.warn('Failed to send message:', error);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleLikePartner = async () => {
    if (!selectedConversation || isLikingPartner) return;
    setIsLikingPartner(true);
    setMessageError(null);
    try {
      await likeConversation(selectedConversation.partnerId);
      setSelectedConversation((current) =>
        current?.partnerId === selectedConversation.partnerId
          ? { ...current, isMatched: true, messagesRemaining: null }
          : current,
      );
      await loadChats();
    } catch (error) {
      setMessageError(
        error instanceof Error ? error.message : 'Unable to create the match.',
      );
      console.warn('Failed to like chat partner:', error);
    } finally {
      setIsLikingPartner(false);
    }
  };

  const hasIncomingMessage = Boolean(
    selectedConversation?.messages.some((message) => message.sender === 'contact'),
  );
  const preMatchLimitReached = Boolean(
    selectedConversation &&
    !selectedConversation.isMatched &&
    selectedConversation.messagesRemaining === 0,
  );

  const closeSafetyMenu = () => {
    setShowSafetyMenu(false);
    setSafetyModalView('menu');
    setSafetyError(null);
    setReportDetails('');
    setReportReason('harassment');
  };

  const leaveConversationAfterAction = () => {
    activePartnerIdRef.current = null;
    badgeService.setActiveConversation(null, null);
    setSelectedConversation(null);
    setMessageError(null);
    closeSafetyMenu();
    void loadChats().finally(() => void badgeService.refresh());
  };

  const performUnmatch = async () => {
    const matchId = selectedConversation?.matchId;
    if (!matchId || isSafetySubmitting) return;
    setIsSafetySubmitting(true);
    setSafetyError(null);
    const partnerName =
      selectedConversation?.name || t('chats.safetyMenu.thisUser');
    try {
      await unmatchUser(matchId);
      leaveConversationAfterAction();
      setSafetyFeedback({
        title: t('chats.safetyMenu.unmatchedTitle'),
        message: t('chats.safetyMenu.unmatchedMessage', { name: partnerName }),
      });
    } catch (error) {
      const localized = error
        ? getLocalizedErrorMessage(error, t)
        : t('chats.safetyMenu.unmatchFailed');
      setSafetyError(
        localized && localized !== t('errors.generalError')
          ? localized
          : t('chats.safetyMenu.unmatchFailed'),
      );
    } finally {
      setIsSafetySubmitting(false);
    }
  };

  const handleUnmatchFromChat = () => {
    if (!selectedConversation?.matchId || isSafetySubmitting) return;
    setSafetyError(null);
    setSafetyModalView('confirmUnmatch');
  };

  const performBlock = async () => {
    const partnerId = selectedConversation?.partnerId;
    if (!partnerId || isSafetySubmitting) return;
    setIsSafetySubmitting(true);
    setSafetyError(null);
    const partnerName =
      selectedConversation?.name || t('chats.safetyMenu.thisUser');
    try {
      await blockUser(partnerId);
      leaveConversationAfterAction();
      setSafetyFeedback({
        title: t('chats.safetyMenu.blockedTitle'),
        message: t('chats.safetyMenu.blockedMessage', { name: partnerName }),
      });
    } catch (error) {
      const localized = error
        ? getLocalizedErrorMessage(error, t)
        : t('chats.safetyMenu.blockFailed');
      setSafetyError(
        localized && localized !== t('errors.generalError')
          ? localized
          : t('chats.safetyMenu.blockFailed'),
      );
    } finally {
      setIsSafetySubmitting(false);
    }
  };

  const handleBlockFromChat = () => {
    if (!selectedConversation?.partnerId || isSafetySubmitting) return;
    setSafetyError(null);
    setSafetyModalView('confirmBlock');
  };

  const handleSubmitReportFromChat = async () => {
    const partnerId = selectedConversation?.partnerId;
    if (!partnerId || isSafetySubmitting) return;
    setIsSafetySubmitting(true);
    setSafetyError(null);
    try {
      await reportUser(
        partnerId,
        reportReason,
        reportDetails.trim() || 'Reported from chat conversation',
      );
      closeSafetyMenu();
      setSafetyFeedback({
        title: t('chats.safetyMenu.reportSubmittedTitle'),
        message: t('chats.safetyMenu.reportSubmittedMessage'),
      });
    } catch (error) {
      const localized = error
        ? getLocalizedErrorMessage(error, t)
        : t('chats.safetyMenu.reportFailed');
      setSafetyError(
        localized && localized !== t('errors.generalError')
          ? localized
          : t('chats.safetyMenu.reportFailed'),
      );
    } finally {
      setIsSafetySubmitting(false);
    }
  };

  const safetyFeedbackModal = (
    <Modal
      visible={Boolean(safetyFeedback)}
      transparent
      animationType="fade"
      onRequestClose={() => setSafetyFeedback(null)}
    >
      <View
        style={[
          styles.safetyModalOverlay,
          isDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
        ]}
      >
        <View
          style={[
            styles.safetyModalCard,
            isDark && {
              backgroundColor: theme.modalBackground,
              borderWidth: 1,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          <Text style={[styles.safetyModalTitle, isDark && { color: theme.text }]}>
            {safetyFeedback?.title}
          </Text>
          <Text
            style={[
              styles.safetyModalSubtitle,
              isDark && { color: theme.textSecondary },
            ]}
          >
            {safetyFeedback?.message}
          </Text>
          <TouchableOpacity
            style={[
              styles.safetyCancelBtn,
              { backgroundColor: theme.primaryButton },
            ]}
            onPress={() => setSafetyFeedback(null)}
            activeOpacity={0.8}
          >
            <Text style={[styles.safetyCancelText, { color: '#000000' }]}>
              {t('common.ok')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // RENDER DETAILED CHAT VIEW (WITH BACK NAVIGATION)
  if (selectedConversation) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={[styles.mainContainer, { backgroundColor: theme.background }]}>
          {/* Header with Back Button */}
          <View style={[styles.detailHeader, isDark && { backgroundColor: theme.background, borderBottomColor: '#1F2228' }]}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => {
                activePartnerIdRef.current = null;
                badgeService.setActiveConversation(null, null);
                setSelectedConversation(null);
                setMessageError(null);
                void loadChats().finally(() => void badgeService.refresh());
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back-outline" size={22} color={isDark ? '#2DD4BF' : '#111827'} />
            </TouchableOpacity>
            <Image source={selectedConversation.avatar} style={styles.detailAvatar} />
            <View style={styles.detailHeaderInfo}>
              <Text style={[styles.detailHeaderName, { color: theme.text }]}>{selectedConversation.name}</Text>
              <View style={styles.onlineStatusRow}>
                {selectedConversation.isOnline && !selectedConversation.isUnavailable && (
                  <View style={styles.greenDot} />
                )}
                <Text style={styles.onlineStatusText}>
                  {selectedConversation.isUnavailable
                    ? 'Unavailable'
                    : selectedConversation.isOnline
                      ? t('chats.activeNow')
                      : t('chats.offline')}
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              {!selectedConversation.isUnavailable ? (
                <>
                  <TouchableOpacity
                    style={[styles.headerActionBtn, isCalling && { opacity: 0.5 }]}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Audio Call"
                    onPress={() => void handleStartCall('audio')}
                    disabled={isCalling}
                  >
                    <Ionicons name="call-outline" size={22} color={isDark ? '#FFFFFF' : '#111827'} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.headerActionBtn, isCalling && { opacity: 0.5 }]}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Video Call"
                    onPress={() => void handleStartCall('video')}
                    disabled={isCalling}
                  >
                    <Ionicons name="videocam-outline" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
                  </TouchableOpacity>
                </>
              ) : null}
              <TouchableOpacity
                style={styles.headerActionBtn}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Chat safety options"
                onPress={() => {
                  setSafetyModalView('menu');
                  setSafetyError(null);
                  setShowSafetyMenu(true);
                }}
              >
                <Ionicons name="ellipsis-vertical" size={20}  color={isDark ? '#FFFFFF' : '#111827'} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Messages Area */}
          <ScrollView
            ref={messagesScrollRef}
            style={{ flex: 1, paddingHorizontal: 16 }}
            contentContainerStyle={{ paddingVertical: 16, gap: 10 }}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() =>
              messagesScrollRef.current?.scrollToEnd({ animated: true })
            }
          >
            {!selectedConversation.isMatched && hasIncomingMessage ? (
              <View style={[styles.likePrompt, isDark && { backgroundColor: '#133935' }]}>
                <Text style={[styles.likePromptTitle, { color: theme.text }]}>
                  {t('chats.likePromptTitle', { name: selectedConversation.name })}
                </Text>
                <Text style={[styles.likePromptBody, { color: theme.subtext }]}>
                  {t('chats.likePromptBody')}
                </Text>
                <TouchableOpacity
                  style={styles.likePromptButton}
                  onPress={() => void handleLikePartner()}
                  disabled={isLikingPartner}
                  activeOpacity={0.8}
                >
                  <Ionicons name="heart" size={16} color="#FFFFFF" />
                  <Text style={styles.likePromptButtonText}>{t('chats.likeAndMatch')}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {isLoadingMessages && selectedConversation.messages.length === 0 ? (
              <ActivityIndicator color="#0D7A74" />
            ) : selectedConversation.messages.length === 0 ? (
              <Text style={[styles.emptyConversationText, { color: theme.subtext }]}>
                {t('chats.connectedSayHello')}
              </Text>
            ) : null}
            {selectedConversation.messages.map((msg) => {
              if (msg.messageType === 'call') {
                const isVideo = msg.metadata?.callType === 'video';
                const status = msg.metadata?.status;
                const isMissed = status === 'missed' || status === 'rejected';
                const isOutgoing = msg.sender === 'user';

                let callTitle = isVideo ? t('chats.videoCall') : t('chats.voiceCall');
                if (status === 'missed') {
                  callTitle = isOutgoing
                    ? `${isVideo ? t('chats.videoCall') : t('chats.voiceCall')}`
                    : `${t('chats.missed')} ${isVideo ? t('chats.videoCall') : t('chats.voiceCall')}`;
                } else if (status === 'rejected') {
                  callTitle = isOutgoing
                    ? `${isVideo ? t('chats.videoCall') : t('chats.voiceCall')}`
                    : `${t('chats.missed')} ${isVideo ? t('chats.videoCall') : t('chats.voiceCall')}`;
                }

                const durationSec = msg.metadata?.durationSeconds || 0;
                let durationText = '';
                if (status === 'ended' && durationSec > 0) {
                  const mins = Math.floor(durationSec / 60);
                  const secs = durationSec % 60;
                  durationText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
                }

                return (
                  <TouchableOpacity
                    key={msg.id}
                    activeOpacity={0.8}
                    onPress={() => void handleStartCall(isVideo ? 'video' : 'audio')}
                    style={[
                      styles.callMessageBubble,
                      msg.sender === 'user'
                        ? styles.callMessageBubbleUser
                        : [styles.callMessageBubbleContact, isDark && { backgroundColor: '#1E2024', borderColor: '#2A2D32' }],
                    ]}
                  >
                    <View style={styles.callMessageContent}>
                      <View
                        style={[
                          styles.callMessageIconCircle,
                          isMissed
                            ? styles.callMessageIconCircleMissed
                            : styles.callMessageIconCircleSuccess,
                        ]}
                      >
                        <Ionicons
                          name={isVideo ? 'videocam' : 'call'}
                          size={18}
                          color="#FFFFFF"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.callMessageTitle,
                            isDark && { color: '#F3F4F6' },
                            isMissed && !isOutgoing && styles.callMessageTitleMissed,
                            msg.sender === 'user' && styles.callMessageTitleUser,
                          ]}
                          numberOfLines={1}
                        >
                          {callTitle}
                        </Text>
                        <View style={styles.callMessageSubRow}>
                          <Ionicons
                            name={
                              isMissed
                                ? 'arrow-down'
                                : isOutgoing
                                  ? 'arrow-up'
                                  : 'arrow-down'
                            }
                            size={12}
                            color={
                              isMissed
                                ? isOutgoing
                                  ? '#9CA3AF'
                                  : '#EF4444'
                                : msg.sender === 'user'
                                  ? '#FFFFFF'
                                  : '#10B981'
                            }
                            style={{ marginRight: 3 }}
                          />
                          <Text
                            style={[
                              styles.callMessageSubText,
                              isDark && { color: '#9CA3AF' },
                              msg.sender === 'user' && styles.callMessageSubTextUser,
                            ]}
                          >
                            {durationText ? `${durationText} • ` : ''}{t('chats.tapToCallBack')}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.callMessageTime,
                          msg.sender === 'user' && styles.callMessageTimeUser,
                        ]}
                      >
                        {msg.time}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }

              return (
                <View
                  key={msg.id}
                  style={[
                    styles.chatBubble,
                    msg.sender === 'user' ? styles.chatBubbleUser : [styles.chatBubbleContact, isDark && { backgroundColor: '#1E2024' }],
                  ]}
                >
                  <Text
                    style={[
                      styles.chatBubbleText,
                      msg.sender === 'user' ? styles.chatBubbleTextUser : [styles.chatBubbleTextContact, isDark && { color: '#E2E8F0' }],
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text
                    style={[
                      styles.chatBubbleTime,
                      msg.sender === 'user' ? styles.chatBubbleTimeUser : styles.chatBubbleTimeContact,
                    ]}
                  >
                    {msg.time}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          {/* Quick Reply Chips */}
          <View style={[styles.quickPromptsContainer, isDark && { backgroundColor: theme.background, borderTopColor: '#1F2228' }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <TouchableOpacity
                style={[styles.quickPromptChip, isDark && { backgroundColor: '#133935', borderColor: '#1F5148' }]}
                onPress={() => handleSendMessage(t('chats.quickHey'))}
              >
                <Text style={styles.quickPromptText}>{t('chats.quickHey')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickPromptChip, isDark && { backgroundColor: '#133935', borderColor: '#1F5148' }]}
                onPress={() => handleSendMessage(t('chats.quickCoffee'))}
              >
                <Text style={styles.quickPromptText}>{t('chats.quickCoffee')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickPromptChip, isDark && { backgroundColor: '#133935', borderColor: '#1F5148' }]}
                onPress={() => handleSendMessage(t('chats.quickCall'))}
              >
                <Text style={styles.quickPromptText}>{t('chats.quickCall')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {safetyNotice ? (
            <View
              style={[
                styles.safetyNoticeBanner,
                isDark && { backgroundColor: '#132A27', borderColor: '#1F5148' },
              ]}
            >
              <Ionicons name="shield-checkmark-outline" size={14} color="#00B49F" />
              <Text
                style={[
                  styles.safetyNoticeText,
                  isDark && { color: '#99F6E4' },
                ]}
              >
                {safetyNotice}
              </Text>
              <TouchableOpacity
                onPress={() => setSafetyNotice(null)}
                hitSlop={8}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={14} color={isDark ? '#99F6E4' : '#0F766E'} />
              </TouchableOpacity>
            </View>
          ) : null}

          {messageError ? (
            <Text style={styles.messageErrorText}>{messageError}</Text>
          ) : null}

          {/* Input Bar */}
          {selectedConversation.isUnavailable ? (
            <Text style={styles.messageLimitText}>
              {selectedConversation.unavailableReason || 'Account unavailable. You cannot message or call this user right now.'}
            </Text>
          ) : preMatchLimitReached ? (
            <Text style={styles.messageLimitText}>
              {t('chats.limitReached', { name: selectedConversation.name })}
            </Text>
          ) : (
            <>
              {!selectedConversation.isMatched ? (
                <Text style={[styles.messageLimitText, { color: theme.subtext }]}>
                  {selectedConversation.messagesRemaining === 1
                    ? t('chats.introMessagesLeft', { count: 1 })
                    : t('chats.introMessagesLeftPlural', { count: selectedConversation.messagesRemaining ?? 2 })}
                </Text>
              ) : null}
              <View style={[styles.chatInputBar, isDark && { backgroundColor: theme.background, borderTopColor: '#1F2228' }]}>
                <TextInput
                  style={[styles.chatTextInput, isDark && { backgroundColor: '#1E2024', color: '#FFFFFF' }]}
                  placeholder={t('chats.messagePlaceholder', { name: selectedConversation.name })}
                  placeholderTextColor="#9CA3AF"
                  value={inputText}
                  onChangeText={setInputText}
                  onSubmitEditing={() => void handleSendMessage()}
                  editable={!isSendingMessage}
                />
                <TouchableOpacity
                  style={styles.chatSendBtn}
                  onPress={() => void handleSendMessage()}
                  disabled={isSendingMessage}
                  activeOpacity={0.8}
                >
                  <Ionicons name="send" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Chat Safety Menu Modal (Unmatch / Block / Report) */}
          <Modal
            visible={showSafetyMenu}
            transparent
            animationType="fade"
            onRequestClose={closeSafetyMenu}
          >
            <View
              style={[
                styles.safetyModalOverlay,
                isDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
              ]}
            >
              <View
                style={[
                  styles.safetyModalCard,
                  isDark && {
                    backgroundColor: theme.modalBackground,
                    borderWidth: 1,
                    borderColor: theme.cardBorder,
                  },
                ]}
              >
                {safetyModalView === 'menu' ? (
                  <>
                    <Text
                      style={[
                        styles.safetyModalTitle,
                        isDark && { color: theme.text },
                      ]}
                    >
                      {t('chats.safetyMenu.title')}
                    </Text>
                    <Text
                      style={[
                        styles.safetyModalSubtitle,
                        isDark && { color: theme.textSecondary },
                      ]}
                    >
                      {t('chats.safetyMenu.subtitle', {
                        name: selectedConversation.name,
                      })}
                    </Text>

                    {safetyError ? (
                      <Text
                        style={[
                          styles.safetyErrorText,
                          isDark && { color: '#F87171' },
                        ]}
                      >
                        {safetyError}
                      </Text>
                    ) : null}

                    {selectedConversation.isMatched && selectedConversation.matchId ? (
                      <TouchableOpacity
                        style={[
                          styles.safetyMenuBtn,
                          isDark && {
                            backgroundColor: theme.cardSecondary,
                            borderColor: theme.cardBorder,
                          },
                        ]}
                        onPress={handleUnmatchFromChat}
                        disabled={isSafetySubmitting}
                        activeOpacity={0.75}
                      >
                        <Ionicons name="heart-dislike-outline" size={20} color="#F59E0B" />
                        <Text
                          style={[
                            styles.safetyMenuBtnText,
                            isDark && { color: theme.text },
                          ]}
                        >
                          {t('chats.safetyMenu.unmatch')}
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={[
                        styles.safetyMenuBtn,
                        isDark && {
                          backgroundColor: theme.cardSecondary,
                          borderColor: theme.cardBorder,
                        },
                      ]}
                      onPress={handleBlockFromChat}
                      disabled={isSafetySubmitting}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name="ban-outline"
                        size={20}
                        color={isDark ? '#F87171' : '#DC2626'}
                      />
                      <Text
                        style={[
                          styles.safetyMenuBtnText,
                          { color: isDark ? '#F87171' : '#DC2626' },
                        ]}
                      >
                        {t('chats.safetyMenu.blockUser')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.safetyMenuBtn,
                        isDark && {
                          backgroundColor: theme.cardSecondary,
                          borderColor: theme.cardBorder,
                        },
                      ]}
                      onPress={() => {
                        setSafetyError(null);
                        setSafetyModalView('report');
                      }}
                      disabled={isSafetySubmitting}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name="flag-outline"
                        size={20}
                        color={isDark ? '#F87171' : '#EF4444'}
                      />
                      <Text
                        style={[
                          styles.safetyMenuBtnText,
                          { color: isDark ? '#F87171' : '#EF4444' },
                        ]}
                      >
                        {t('chats.safetyMenu.reportUser')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.safetyCancelBtn,
                        isDark && {
                          backgroundColor: theme.cardSecondary,
                          borderWidth: 1,
                          borderColor: theme.cardBorder,
                        },
                      ]}
                      onPress={closeSafetyMenu}
                      disabled={isSafetySubmitting}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.safetyCancelText,
                          isDark && { color: theme.text },
                        ]}
                      >
                        {t('common.cancel')}
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : safetyModalView === 'confirmBlock' ||
                  safetyModalView === 'confirmUnmatch' ? (
                  <>
                    <Text
                      style={[
                        styles.safetyModalTitle,
                        isDark && { color: theme.text },
                      ]}
                    >
                      {safetyModalView === 'confirmBlock'
                        ? t('chats.safetyMenu.blockConfirmTitle')
                        : t('chats.safetyMenu.unmatchConfirmTitle')}
                    </Text>
                    <Text
                      style={[
                        styles.safetyModalSubtitle,
                        isDark && { color: theme.textSecondary },
                      ]}
                    >
                      {safetyModalView === 'confirmBlock'
                        ? t('chats.safetyMenu.blockConfirmMessage', {
                            name: selectedConversation.name,
                          })
                        : t('chats.safetyMenu.unmatchConfirmMessage', {
                            name: selectedConversation.name,
                          })}
                    </Text>

                    {safetyError ? (
                      <Text
                        style={[
                          styles.safetyErrorText,
                          isDark && { color: '#F87171' },
                        ]}
                      >
                        {safetyError}
                      </Text>
                    ) : null}

                    <View style={styles.reportActionsRow}>
                      <TouchableOpacity
                        style={[
                          styles.reportBackBtn,
                          isDark && {
                            backgroundColor: theme.cardSecondary,
                            borderWidth: 1,
                            borderColor: theme.cardBorder,
                          },
                        ]}
                        onPress={() => {
                          setSafetyError(null);
                          setSafetyModalView('menu');
                        }}
                        disabled={isSafetySubmitting}
                      >
                        <Text
                          style={[
                            styles.safetyCancelText,
                            isDark && { color: theme.text },
                          ]}
                        >
                          {t('common.cancel')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.reportSubmitBtn,
                          isSafetySubmitting && { opacity: 0.6 },
                        ]}
                        onPress={() =>
                          void (safetyModalView === 'confirmBlock'
                            ? performBlock()
                            : performUnmatch())
                        }
                        disabled={isSafetySubmitting}
                      >
                        <Text style={styles.reportSubmitText}>
                          {isSafetySubmitting
                            ? t('chats.safetyMenu.submitting')
                            : safetyModalView === 'confirmBlock'
                              ? t('chats.safetyMenu.blockAction')
                              : t('chats.safetyMenu.unmatch')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <>
                    <Text
                      style={[
                        styles.safetyModalTitle,
                        isDark && { color: theme.text },
                      ]}
                    >
                      {t('chats.safetyMenu.reportTitle', {
                        name: selectedConversation.name,
                      })}
                    </Text>
                    <Text
                      style={[
                        styles.safetyModalSubtitle,
                        isDark && { color: theme.textSecondary },
                      ]}
                    >
                      {t('chats.safetyMenu.reportSubtitle')}
                    </Text>

                    {[
                      {
                        value: 'harassment',
                        label: t('chats.safetyMenu.reasons.harassment'),
                      },
                      {
                        value: 'inappropriate_content',
                        label: t('chats.safetyMenu.reasons.inappropriateContent'),
                      },
                      {
                        value: 'fake_profile',
                        label: t('chats.safetyMenu.reasons.fakeProfile'),
                      },
                      {
                        value: 'spam',
                        label: t('chats.safetyMenu.reasons.spam'),
                      },
                    ].map((opt) => {
                      const active = reportReason === opt.value;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          style={[
                            styles.reportReasonOption,
                            isDark && {
                              backgroundColor: theme.cardSecondary,
                              borderColor: theme.cardBorder,
                            },
                            active && styles.reportReasonOptionActive,
                            active &&
                              isDark && {
                                backgroundColor: '#0F292B',
                                borderColor: '#2DD4BF',
                              },
                          ]}
                          onPress={() => setReportReason(opt.value)}
                          activeOpacity={0.75}
                        >
                          <Ionicons
                            name={active ? 'radio-button-on' : 'radio-button-off'}
                            size={18}
                            color={
                              active
                                ? isDark
                                  ? '#2DD4BF'
                                  : '#0D7A74'
                                : '#9CA3AF'
                            }
                          />
                          <Text
                            style={[
                              styles.reportReasonText,
                              isDark && { color: theme.textSecondary },
                              active && {
                                color: isDark ? '#FFFFFF' : '#0F172A',
                                fontWeight: '600',
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}

                    <TextInput
                      style={[
                        styles.reportDetailsInput,
                        isDark && {
                          backgroundColor: theme.inputBackground,
                          borderColor: theme.inputBorder,
                          color: theme.text,
                        },
                      ]}
                      placeholder={t('chats.safetyMenu.reportDetailsPlaceholder')}
                      placeholderTextColor="#9CA3AF"
                      value={reportDetails}
                      onChangeText={setReportDetails}
                      multiline
                      maxLength={500}
                    />

                    {safetyError ? (
                      <Text
                        style={[
                          styles.safetyErrorText,
                          isDark && { color: '#F87171' },
                        ]}
                      >
                        {safetyError}
                      </Text>
                    ) : null}

                    <View style={styles.reportActionsRow}>
                      <TouchableOpacity
                        style={[
                          styles.reportBackBtn,
                          isDark && {
                            backgroundColor: theme.cardSecondary,
                            borderWidth: 1,
                            borderColor: theme.cardBorder,
                          },
                        ]}
                        onPress={() => {
                          setSafetyError(null);
                          setSafetyModalView('menu');
                        }}
                        disabled={isSafetySubmitting}
                      >
                        <Text
                          style={[
                            styles.safetyCancelText,
                            isDark && { color: theme.text },
                          ]}
                        >
                          {t('common.back')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.reportSubmitBtn,
                          isSafetySubmitting && { opacity: 0.6 },
                        ]}
                        onPress={() => void handleSubmitReportFromChat()}
                        disabled={isSafetySubmitting}
                      >
                        <Text style={styles.reportSubmitText}>
                          {isSafetySubmitting
                            ? t('chats.safetyMenu.submitting')
                            : t('chats.safetyMenu.submitReport')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </View>
          </Modal>
          {safetyFeedbackModal}
        </View>
      </SafeAreaView>
    );
  }

  // RENDER DETAILED CALL LOG VIEW (WITH BACK NAVIGATION)
  if (selectedCall) {
    const isVideo = selectedCall.callType === 'video';
    const isMissed = selectedCall.status === 'missed' || selectedCall.status === 'rejected';
    const avatarSource = selectedCall.partnerAvatar
      ? { uri: formatApiImageUrl(selectedCall.partnerAvatar) }
      : ASSET_IMAGES.userProfile;

    const callDate = new Date(selectedCall.createdAt);
    const dateDisplay = `${callDate.toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })} at ${callDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const durationSec = selectedCall.durationSeconds || 0;
    let durationDisplay = isMissed ? 'Missed call' : '0 sec';
    if (!isMissed && durationSec > 0) {
      const mins = Math.floor(durationSec / 60);
      const secs = durationSec % 60;
      durationDisplay = mins > 0 ? `${mins} min ${secs} sec` : `${secs} sec`;
    }

    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={[styles.mainContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.detailHeader, { backgroundColor: theme.background, borderBottomColor: isDark ? '#1F2228' : '#F3F4F6' }]}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => setSelectedCall(null)}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back-outline" size={22} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.detailHeaderTitle, { color: theme.text }]}>{t('chats.callDetails')}</Text>
          </View>

          <View style={styles.callDetailCard}>
            <Image source={avatarSource} style={styles.callDetailAvatar} />
            <Text style={[styles.callDetailName, { color: theme.text }]}>{selectedCall.partnerName}</Text>
            <Text style={[styles.callDetailSub, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {isVideo ? t('chats.videoCall') : t('chats.audioCall')} • {durationDisplay}
            </Text>
            <Text style={[styles.callDetailTime, { color: isDark ? '#64748B' : '#9CA3AF' }]}>{dateDisplay}</Text>

            <View style={styles.callActionRow}>
              <TouchableOpacity
                style={styles.callActionCircleBtn}
                activeOpacity={0.8}
                onPress={() =>
                  void handleStartCall(
                    'audio',
                    selectedCall.partnerId,
                    selectedCall.partnerName,
                    selectedCall.partnerAvatar
                  )
                }
              >
                <Ionicons name="call" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.callActionCircleBtn, { backgroundColor: '#0EA5E9' }]}
                activeOpacity={0.8}
                onPress={() =>
                  void handleStartCall(
                    'video',
                    selectedCall.partnerId,
                    selectedCall.partnerName,
                    selectedCall.partnerAvatar
                  )
                }
              >
                <Ionicons name="videocam" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // MAIN CHAT LIST SCREEN (MESSAGES TAB & CALLS TAB)
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.mainContainer, { backgroundColor: theme.background }]}>
        {/* Header Title */}
        {showHeaderBar && <HeaderStatusBar title={t('chats.title')} />}

        {/* Sub-header Navigation Tabs (Messages | Calls) */}
        <View style={[styles.subTabBar, { borderBottomColor: isDark ? '#1F2228' : '#F1F5F9' }]}>
          <TouchableOpacity
            style={styles.subTabButton}
            activeOpacity={0.8}
            onPress={() => setActiveTab('messages')}
          >
            <Text
              style={[
                styles.subTabText,
                { color: isDark ? '#94A3B8' : '#374151' },
                activeTab === 'messages' && styles.activeSubTabText,
              ]}
            >
              {t('chats.messagesTab')}
            </Text>
            {activeTab === 'messages' && <View style={styles.activeIndicator} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.subTabButton}
            activeOpacity={0.8}
            onPress={() => setActiveTab('calls')}
          >
            <Text
              style={[
                styles.subTabText,
                { color: isDark ? '#94A3B8' : '#374151' },
                activeTab === 'calls' && styles.activeSubTabText,
              ]}
            >
              {t('chats.callsTab')}
            </Text>
            {activeTab === 'calls' && <View style={styles.activeIndicator} />}
          </TouchableOpacity>
        </View>

        {/* Search Bar & Filter Button */}
        <View style={styles.searchRow}>
          <View style={[styles.searchContainer, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#D1D5DB' }]}>
            <Ionicons name="search-outline" size={18} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder={t('chats.searchPlaceholder')}
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <TouchableOpacity style={styles.filterButton} activeOpacity={0.7}>
            <Ionicons name="options-outline" size={22} color={isDark ? '#E5E7EB' : '#374151'} />
          </TouchableOpacity>
        </View>

        {/* TAB 1: MESSAGES LIST VIEW (chatmessage 33) */}
        {activeTab === 'messages' ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Section Header: Recent */}
            <View style={styles.recentHeader}>
              <Text style={[styles.recentTitle, { color: theme.text }]}>{t('chats.recent')}</Text>
            </View>

            {/* Chat List Items */}
            {isLoadingChats && chats.length === 0 ? (
              <ActivityIndicator color="#0D7A74" style={styles.listStatus} />
            ) : chatsError && chats.length === 0 ? (
              <Text style={[styles.listStatusText, { color: isDark ? '#94A3B8' : '#6B7280' }]}>{chatsError}</Text>
            ) : filteredChats.length === 0 ? (
              <Text style={[styles.listStatusText, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
                {searchQuery
                  ? t('chats.noSearchResults')
                  : t('chats.noChats')}
              </Text>
            ) : filteredChats.map((chat) => (
              <TouchableOpacity
                key={chat.id}
                style={styles.chatRow}
                activeOpacity={0.7}
                onPress={() => openChatDetail(chat)}
              >
                {/* Avatar */}
                <View style={styles.avatarWrapper}>
                  <Image source={chat.avatar} style={styles.avatarImage} />
                  {chat.isOnline && <View style={[styles.onlineDot, { borderColor: isDark ? '#0F1115' : '#FFFFFF' }]} />}
                </View>

                {/* Content */}
                <View style={styles.chatContent}>
                  <Text style={[styles.nameText, { color: theme.text }]}>{chat.name}</Text>
                  <Text style={[styles.messageText, { color: isDark ? '#94A3B8' : '#6B7280' }]} numberOfLines={1}>
                    {chat.lastMessage}
                  </Text>
                </View>

                {/* Meta: Time & Status/Badge */}
                <View style={styles.metaContainer}>
                  <Text style={[styles.timeText, { color: isDark ? '#64748B' : '#9CA3AF' }]}>{chat.timestamp}</Text>
                  <View style={styles.statusBadgeWrapper}>
                    {chat.unreadCount ? (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeText}>{chat.unreadCount}</Text>
                      </View>
                    ) : chat.status === 'read' ? (
                      <Ionicons name="checkmark-done" size={18} color="#2CB67D" />
                    ) : chat.status === 'delivered' ? (
                      <Ionicons name="checkmark-done" size={18} color="#9CA3AF" />
                    ) : chat.status === 'sent' ? (
                      <Ionicons name="checkmark" size={18} color="#9CA3AF" />
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          /* TAB 2: CALLS LIST VIEW */
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Section Header: Recent */}
            <View style={styles.recentHeader}>
              <Text style={[styles.recentTitle, { color: theme.text }]}>{t('chats.recent')}</Text>
            </View>

            {isLoadingCalls && calls.length === 0 ? (
              <ActivityIndicator color="#0D7A74" style={{ marginTop: 24 }} />
            ) : filteredCalls.length === 0 ? (
              <View style={{ alignItems: 'center', marginTop: 40, paddingHorizontal: 20 }}>
                <Ionicons name="call-outline" size={48} color={isDark ? '#334155' : '#D1D5DB'} />
                <Text style={{ marginTop: 12, fontSize: 16, fontWeight: '600', color: isDark ? '#E2E8F0' : '#6B7280' }}>
                  {t('chats.noCalls')}
                </Text>
                <Text style={{ marginTop: 4, fontSize: 13, color: isDark ? '#94A3B8' : '#9CA3AF', textAlign: 'center' }}>
                  {t('chats.noCallsDesc')}
                </Text>
              </View>
            ) : (
              filteredCalls.map((call) => {
                const isVideo = call.callType === 'video';
                const isOutgoing = call.direction === 'outgoing';
                const isMissed = call.status === 'missed' || call.status === 'rejected';

                const callDate = new Date(call.createdAt);
                const now = new Date();
                const isToday = callDate.toDateString() === now.toDateString();
                const timeStr = callDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const dateDisplay = isToday
                  ? `${t('chats.today')}, ${timeStr}`
                  : `${callDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;

                const durationSec = call.durationSeconds || 0;
                let durationDisplay = isMissed ? t('chats.missed') : '';
                if (!isMissed && durationSec > 0) {
                  const mins = Math.floor(durationSec / 60);
                  const secs = durationSec % 60;
                  durationDisplay = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
                }

                const avatarSource = call.partnerAvatar
                  ? { uri: formatApiImageUrl(call.partnerAvatar) }
                  : ASSET_IMAGES.userProfile;

                return (
                  <TouchableOpacity
                    key={call.id}
                    style={styles.chatRow}
                    activeOpacity={0.7}
                    onPress={() => setSelectedCall(call)}
                  >
                    {/* Avatar */}
                    <View style={styles.avatarWrapper}>
                      <Image source={avatarSource} style={styles.avatarImage} />
                    </View>

                    {/* Call info */}
                    <View style={styles.chatContent}>
                      <Text style={[styles.nameText, { color: theme.text }]}>{call.partnerName}</Text>
                      <View style={styles.callTypeRow}>
                        <Ionicons
                          name={isOutgoing ? 'arrow-up' : 'arrow-down'}
                          size={13}
                          color={isMissed ? '#EF4444' : '#10B981'}
                          style={{ marginRight: 4 }}
                        />
                        <Ionicons
                          name={isVideo ? 'videocam-outline' : 'call-outline'}
                          size={14}
                          color={isDark ? '#94A3B8' : '#6B7280'}
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={[
                            styles.callTypeText,
                            { color: isDark ? '#94A3B8' : '#6B7280' },
                            isMissed && { color: '#EF4444' },
                          ]}
                        >
                          {isVideo ? 'Video' : 'Voice'} call
                        </Text>
                      </View>
                    </View>

                    {/* Right Meta: Timestamp & Duration */}
                    <View style={styles.metaContainer}>
                      <Text style={[styles.timeText, { color: isDark ? '#64748B' : '#9CA3AF' }]}>{dateDisplay}</Text>
                      {durationDisplay ? (
                        <Text
                          style={[
                            styles.durationText,
                            { color: isDark ? '#64748B' : '#9CA3AF' },
                            isMissed && { color: '#EF4444', fontWeight: '600' },
                          ]}
                        >
                          {durationDisplay}
                        </Text>
                      ) : null}
                    </View>

                    {/* Quick Call-back Action Button */}
                    <TouchableOpacity
                      style={{
                        marginLeft: 10,
                        padding: 8,
                        borderRadius: 20,
                        backgroundColor: isDark ? '#1F242D' : '#F3F4F6',
                      }}
                      activeOpacity={0.8}
                      onPress={() =>
                        void handleStartCall(
                          isVideo ? 'video' : 'audio',
                          call.partnerId,
                          call.partnerName,
                          call.partnerAvatar
                        )
                      }
                    >
                      <Ionicons
                        name={isVideo ? 'videocam' : 'call'}
                        size={18}
                        color={isDark ? '#2DD4BF' : '#0D7A74'}
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        )}

        {showTabBar && <CustomTabBar />}
        {safetyFeedbackModal}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    // paddingTop:10,
  },
  mainContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  /* Sub Tab Bar */
  subTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingHorizontal: 20,
    marginTop: 4,
  },
  subTabButton: {
    marginRight: 36,
    paddingVertical: 10,
    position: 'relative',
    alignItems: 'center',
  },
  subTabText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
  },
  activeSubTabText: {
    color: '#0CBEC6',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: '#0CBEC6',
    borderRadius: 2,
  },
  /* Search Bar */
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 24,
    paddingHorizontal: 14,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 13,
    color: '#111827',
    paddingVertical: 0,
  },
  filterButton: {
    marginLeft: 12,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  /* Recent Section Header */
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 14,
  },
  recentTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  /* List Rows */
  scrollContent: {
    paddingBottom: 20,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14,
  },
  avatarImage: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#F1F5F9',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0CBEC6',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
  },
  nameText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  messageText: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 13,
    color: '#6B7280',
  },
  callTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  callTypeText: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 13,
    color: '#6B7280',
  },
  metaContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  timeText: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 6,
  },
  durationText: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 11,
    color: '#9CA3AF',
  },
  statusBadgeWrapper: {
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0CBEC6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadBadgeText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  /* Detailed Views (Conversation & Calls) */
  detailHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  backBtn: {
    padding: 6,
  },
  detailAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  detailHeaderInfo: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActionBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailHeaderName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  detailHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  onlineStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0CBEC6',
  },
  onlineStatusText: {
    fontSize: 11.5,
    color: '#0CBEC6',
    fontWeight: '600',
  },
  emptyConversationText: {
    alignSelf: 'center',
    maxWidth: 280,
    marginTop: 24,
    color: '#6B7280',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  safetyNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  safetyNoticeText: {
    flex: 1,
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '500',
  },
  messageErrorText: {
    marginHorizontal: 16,
    marginBottom: 8,
    color: '#B91C1C',
    fontSize: 12,
  },
  messageLimitText: {
    marginHorizontal: 16,
    marginBottom: 8,
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },
  likePrompt: {
    alignSelf: 'center',
    width: '100%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#EAF7F5',
    marginBottom: 8,
  },
  likePromptTitle: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  likePromptBody: {
    marginTop: 4,
    color: '#4B5563',
    fontSize: 13,
    textAlign: 'center',
  },
  likePromptButton: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#0D7A74',
  },
  likePromptButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  listStatus: {
    marginTop: 32,
  },
  listStatusText: {
    marginHorizontal: 24,
    marginTop: 32,
    color: '#6B7280',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  chatBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  chatBubbleContact: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 4,
  },
  chatBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#0CBEC6',
    borderBottomRightRadius: 4,
  },
  chatBubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  chatBubbleTextContact: {
    color: '#1F2937',
  },
  chatBubbleTextUser: {
    color: '#FFFFFF',
  },
  chatBubbleTime: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatBubbleTimeContact: {
    color: '#9CA3AF',
  },
  chatBubbleTimeUser: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  /* Call Message Bubbles (WhatsApp style) */
  callMessageBubble: {
    maxWidth: '82%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  callMessageBubbleContact: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderBottomLeftRadius: 4,
  },
  callMessageBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#0CBEC6',
    borderBottomRightRadius: 4,
  },
  callMessageContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  callMessageIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callMessageIconCircleSuccess: {
    backgroundColor: '#10B981',
  },
  callMessageIconCircleMissed: {
    backgroundColor: '#EF4444',
  },
  callMessageTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  callMessageTitleUser: {
    color: '#FFFFFF',
  },
  callMessageTitleMissed: {
    color: '#DC2626',
  },
  callMessageSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  callMessageSubText: {
    fontSize: 11,
    color: '#6B7280',
  },
  callMessageSubTextUser: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  callMessageTime: {
    fontSize: 10,
    color: '#9CA3AF',
    alignSelf: 'flex-end',
    marginLeft: 6,
  },
  callMessageTimeUser: {
    color: 'rgba(255, 255, 255, 0.75)',
  },
  quickPromptsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quickPromptChip: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  quickPromptText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0CBEC6',
  },
  chatInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 10,
  },
  chatTextInput: {
    flex: 1,
    height: 42,
    backgroundColor: '#F3F4F6',
    borderRadius: 21,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#111827',
  },
  chatSendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#0CBEC6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  callDetailCard: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  callDetailAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
  },
  callDetailName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  callDetailSub: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  callDetailTime: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 32,
  },
  callActionRow: {
    flexDirection: 'row',
    gap: 24,
  },
  callActionCircleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0CBEC6',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  incomingModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  incomingModalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '85%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  incomingAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#EC4899',
    marginBottom: 16,
  },
  incomingCallerName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  incomingCallSubtitle: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 28,
  },
  incomingActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  incomingDeclineBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  incomingAcceptBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  safetyModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  safetyModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  safetyModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  safetyModalSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  safetyMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 10,
  },
  safetyMenuBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  safetyCancelBtn: {
    marginTop: 4,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  safetyCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  safetyErrorText: {
    fontSize: 12,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 10,
  },
  reportReasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  reportReasonOptionActive: {
    borderColor: '#0D7A74',
    backgroundColor: '#F0FDFA',
  },
  reportReasonText: {
    fontSize: 13.5,
    color: '#4B5563',
    flex: 1,
  },
  reportDetailsInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    minHeight: 76,
    textAlignVertical: 'top',
    fontSize: 13.5,
    color: '#111827',
    marginTop: 4,
    marginBottom: 14,
    backgroundColor: '#F9FAFB',
  },
  reportActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  reportBackBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  reportSubmitBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
  },
  reportSubmitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
