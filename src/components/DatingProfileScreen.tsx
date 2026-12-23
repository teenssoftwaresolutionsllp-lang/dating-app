import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
  Alert,
  NativeSyntheticEvent,
  NativeScrollEvent,
  LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Circle, Text as SvgText } from 'react-native-svg';
import { CustomTabBar } from './CustomTabBar';
import { MatchFilterModal } from './MatchFilterModal';
import { useTranslation } from 'react-i18next';
import { formatApiImageUrl } from '@/services/api';
import { viewerService } from '@/services/viewerService';
import { socketService } from '@/services/socketService';
import { useTheme } from '@/hooks/use-theme';
import {
  getInterestLabel,
  getInterestEnglishLabel,
  getFoodPreferenceLabel,
  getDrinkingLabel,
  getSmokingLabel,
  getReligionLabel,
  getEducationLabel,
  getProfessionLabel,
  getRelationshipLabel,
  getLookingForLabel,
  getNatureLabel,
  getNatureTeluguAndEnglish,
  getLocalizedErrorMessage,
  getLocalizedErrorTitle,
} from '@/utils/localizationHelpers';
import {
  getDiscoveryFeed,
  resetDiscoveryFeed,
  swipeUser,
  blockUser,
  reportUser,
  startMatchChat,
  type DiscoveryCard,
} from '@/services/matchApi';

// Circular Trust Score Badge Component (Bottom Right of Photo Card matching reference images)
export function CircularTrustBadge({ percentage = 100 }: { percentage?: number }) {
  const size = 44;
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let bgFill = '#DBFDDE';
  let strokeColor = '#00FF19';
  let textColor = '#064E1D';

  if (percentage >= 100) {
    bgFill = '#DBFDDE';
    strokeColor = '#00FF19';
    textColor = '#064E1D';
  } else if (percentage >= 75) {
    bgFill = '#E1F5FC';
    strokeColor = '#21C4FF';
    textColor = '#024158';
  } else if (percentage >= 50) {
    bgFill = '#FFF8DA';
    strokeColor = '#FFD621';
    textColor = '#514303';
  } else {
    bgFill = '#FED8D8';
    strokeColor = '#FF1414';
    textColor = '#3A0203';
  }

  const validPct = Math.max(0, Math.min(100, percentage));
  const strokeLength = (validPct / 100) * circumference;
  const strokeOffset = validPct >= 100 ? 0 : strokeLength - circumference;

  return (
    <View style={badgeStyles.badgeContainer}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background Filled Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill={bgFill}
        />
        {/* Progress Arc Stroke */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${strokeLength} ${circumference}`}
          strokeDashoffset={strokeOffset}
        />
        {/* Centered Percentage Text */}
        <SvgText
          x={center}
          y={center + 4}
          textAnchor="middle"
          fill={textColor}
          fontSize={validPct >= 100 ? 11 : 12}
          fontWeight="800"
          fontFamily="DM_Sans_700Bold"
        >
          {`${Math.round(validPct)}%`}
        </SvgText>
      </Svg>
    </View>
  );
}

// Preserve RosetteBadge export for compatibility
export const RosetteBadge = CircularTrustBadge;

const badgeStyles = StyleSheet.create({
  badgeContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 4,
  },
});

// Custom Tab Bar SVG Icons Matching Image 1
function MatchesTabIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
      <Path
        d="M7.5 16.5l-0.7-.65C4.3 13.7 2.5 12.1 2.5 10.2c0-1.5 1.2-2.7 2.7-2.7.9 0 1.7.4 2.3 1 0.6-.6 1.4-1 2.3-1 1.5 0 2.7 1.2 2.7 2.7 0 1.9-1.8 3.5-4.3 5.65L7.5 16.5z"
        fill={color}
      />
    </Svg>
  );
}

function LikesTabIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 10a3 3 0 1 0-3-3H9a3 3 0 1 0-3 3v4a3 3 0 1 0 3 3h6a3 3 0 1 0 3-3v-4zM6 7a1 1 0 1 1 1 1H6V7zm11 0a1 1 0 1 1 1 1h-1V7zM7 17a1 1 0 1 1-1-1h1v1zm11 0a1 1 0 1 1-1 1v-1h1z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PeopleTabIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="3.2" fill={color} />
      <Path
        d="M6.5 19c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx="6" cy="9.5" r="2.2" fill={color} />
      <Path d="M2.5 18.5c0-2.2 1.8-4 4-4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx="18" cy="9.5" r="2.2" fill={color} />
      <Path d="M21.5 18.5c0-2.2-1.8-4-4-4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function ChatsTabIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 12c0-4.42-3.58-8-8-8S4 7.58 4 12c0 1.8.6 3.47 1.63 4.81L4.5 20.5l4.02-1.07C9.77 19.7 10.86 20 12 20c4.42 0 8-3.58 8-8z"
        fill={color}
      />
      <Path d="M8 10.5h8M8 13.5h5" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function ActionChatIcon({ color = "#FFFFFF", size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 12c0-4.42-3.58-8-8-8S4 7.58 4 12c0 1.8.6 3.47 1.63 4.81L4.5 20.5l4.02-1.07C9.77 19.7 10.86 20 12 20c4.42 0 8-3.58 8-8z"
        fill={color}
      />
      <Path d="M8.5 10.5h7M8.5 13.5h4" stroke="#14B9FF" strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function MeTabIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Circle cx="12" cy="9.5" r="3" fill={color} />
      <Path
        d="M6.8 17.2c1.2-2.2 3.2-3.2 5.2-3.2s4 1 5.2 3.2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const MATCH_VIBE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Caring: 'heart',
  'Fun & Funny': 'happy',
  Peaceful: 'leaf',
  'Deep Talks': 'chatbubbles',
  Romantic: 'rose',
  Adventurous: 'compass',
  Classy: 'sparkles',
  Chill: 'cafe',
  Positive: 'sunny',
  Creative: 'color-palette',
};

function getMatchVibeIcon(vibe: string): keyof typeof Ionicons.glyphMap {
  return MATCH_VIBE_ICONS[vibe] || 'sparkles';
}

type ProfileCard = {
  id: string;
  userId: string;
  alreadyLiked: boolean;
  theyLikedYou: boolean;
  isMatched: boolean;
  name: string | null;
  age: number | null;
  height: string | null;
  isOnline: boolean;
  location: string | null;
  about: string | null;
  interests: string[];
  education: string | null;
  profession: string | null;
  trustScore: DiscoveryCard['trustScore'];
  foodPreference: string | null;
  drinking: string | null;
  smoking: string | null;
  lookingFor: string | null;
  religion: string | null;
  relationshipStatus: string | null;
  nature: string[];
  images: { uri: string }[];
};

export default function DatingProfileScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = theme.isDark;
  const { t, i18n } = useTranslation();
  const isTelugu = i18n.language === 'te' || i18n.language?.startsWith('te');
  const [currentProfileIndex, setCurrentProfileIndex] = useState(0);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [showLikedToast, setShowLikedToast] = useState(false);
  const [cards, setCards] = useState<ProfileCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const feedPageRef = useRef(1);
  const hasMorePagesRef = useRef(false);
  const sessionSeenIdsRef = useRef<Set<string>>(new Set());
  const [matchModalData, setMatchModalData] = useState<{
    name: string | null;
    photo: any;
    matchId?: string | null;
    userId: string;
  } | null>(null);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [safetyActionStatus, setSafetyActionStatus] = useState<string | null>(null);
  const [viewersCount, setViewersCount] = useState(0);
  const cardsRef = useRef<ProfileCard[]>([]);

  React.useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  React.useEffect(() => {
    const unsubscribe = viewerService.subscribe((count) => {
      setViewersCount(count);
    });
    return unsubscribe;
  }, []);

  const mapFeedToCards = React.useCallback((feed: DiscoveryCard[]): ProfileCard[] => {
    return feed
      .filter((card) => card.photos.some((photo) => photo.url))
      .map((card) => ({
        id: card.userId,
        userId: card.userId,
        alreadyLiked: card.alreadyLiked,
        theyLikedYou: card.theyLikedYou,
        isMatched: card.isMatched,
        name: card.name,
        age: card.age,
        height: card.formattedHeight || card.heightFt,
        isOnline: card.isOnline,
        location: card.city ? `Lives in ${card.city}` : card.location,
        about: card.bio,
        interests: card.interests || [],
        education: card.education?.qualification || card.education?.educationLevel || null,
        profession: card.education?.profession || null,
        trustScore: card.trustScore,
        foodPreference: card.foodPreference || null,
        drinking: card.drinking || null,
        smoking: card.smoking || null,
        lookingFor: card.lookingFor?.[0] || null,
        religion: card.religion || null,
        relationshipStatus: card.relationshipStatus,
        nature: card.nature || [],
        images: card.photos
          .filter((photo) => Boolean(photo.url))
          .map((photo) => ({ uri: formatApiImageUrl(photo.url) })),
      }));
  }, []);

  const loadProfiles = React.useCallback((): Promise<ProfileCard[]> => {
    setIsLoading(true);
    setFeedError(null);
    feedPageRef.current = 1;
    sessionSeenIdsRef.current.clear();
    return getDiscoveryFeed(1, 20)
      .then((feed) => {
        hasMorePagesRef.current = feed.length >= 20;
        const mapped = mapFeedToCards(feed);
        cardsRef.current = mapped;
        setCards(mapped);
        setCurrentProfileIndex(0);
        setCurrentImageIndex(0);
        if (mapped.length > 0) {
          setResetNotice(null);
        }
        return mapped;
      })
      .catch((error: unknown) => {
        console.warn('Failed to load discovery feed:', error);
        setFeedError(
          error instanceof Error ? error.message : 'Please try again later.',
        );
        return [];
      })
      .finally(() => setIsLoading(false));
  }, [mapFeedToCards]);

  React.useEffect(() => {
    return socketService.onRelationshipChanged(({ otherUserId, action }) => {
      if (action === 'unblocked') {
        void loadProfiles();
        return;
      }

      const removedIndex = cardsRef.current.findIndex(
        (card) => card.userId === otherUserId || card.id === otherUserId,
      );
      if (removedIndex < 0) return;

      const nextCards = cardsRef.current.filter(
        (card) => card.userId !== otherUserId && card.id !== otherUserId,
      );
      cardsRef.current = nextCards;
      setCards(nextCards);
      setCurrentProfileIndex((index) =>
        Math.min(
          Math.max(0, index - (removedIndex < index ? 1 : 0)),
          Math.max(0, nextCards.length - 1),
        ),
      );
      setCurrentImageIndex(0);
    });
  }, [loadProfiles]);

  useFocusEffect(
    React.useCallback(() => {
      void viewerService.loadViewers();
      feedPageRef.current = 1;
      sessionSeenIdsRef.current.clear();
      getDiscoveryFeed(1, 20)
        .then((feed) => {
          hasMorePagesRef.current = feed.length >= 20;
          const mapped = mapFeedToCards(feed);
          cardsRef.current = mapped;
          setCards(mapped);
          setCurrentProfileIndex((prev) =>
            mapped.length > 0 && prev < mapped.length ? prev : 0,
          );
        })
        .catch(() => {
          // Keep existing cards on background focus sync error
        });
    }, [mapFeedToCards]),
  );

  const handleResetSwipes = async () => {
    setIsLoading(true);
    setResetNotice(null);
    try {
      await resetDiscoveryFeed();
    } catch (e) {
      console.warn('Reset swipes warning:', e);
    }
    const loaded = await loadProfiles();
    if (loaded.length === 0) {
      setResetNotice(
        'No eligible profiles available right now — try widening your vibe filters.',
      );
    }
  };

  React.useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const currentProfile = cards.length > 0
    ? cards[currentProfileIndex % cards.length]
    : undefined;

  // Record profile view when viewing a candidate profile (triggers real-time badge on their device)
  React.useEffect(() => {
    if (currentProfile?.userId) {
      void viewerService.recordProfileView(currentProfile.userId);
    }
  }, [currentProfile?.userId]);

  // Responsive container width calculation
  const [cardWidth, setCardWidth] = useState<number>(
    Math.min(Dimensions.get('window').width, 480) - 32
  );

  const scrollViewRef = useRef<ScrollView>(null);
  const [scrollXAnim] = useState(() => new Animated.Value(0));
  const [heartScaleAnim] = useState(() => new Animated.Value(1));

  // Slide animation for complete screen swipe effect
  const [isAnimating, setIsAnimating] = useState(false);
  const [cardSlideAnim] = useState(() => new Animated.Value(0));

  const cardRotateInterpolation = cardSlideAnim.interpolate({
    inputRange: [-cardWidth * 1.5, 0, cardWidth * 1.5],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    if (currentProfile && cardWidth > 0) {
      const index = Math.round(offsetX / cardWidth);
      if (index >= 0 && index < currentProfile.images.length && index !== currentImageIndex) {
        setCurrentImageIndex(index);
      }
    }
  };

  const scrollToImage = (index: number) => {
    if (currentProfile && index >= 0 && index < currentProfile.images.length && cardWidth > 0) {
      setCurrentImageIndex(index);
      scrollViewRef.current?.scrollTo({
        x: index * cardWidth,
        animated: true,
      });
    }
  };

  const handlePrevImage = () => {
    if (!currentProfile) return;
    const prevIndex = (currentImageIndex - 1 + currentProfile.images.length) % currentProfile.images.length;
    scrollToImage(prevIndex);
  };

  const handleNextImage = () => {
    if (!currentProfile) return;
    const nextIndex = (currentImageIndex + 1) % currentProfile.images.length;
    scrollToImage(nextIndex);
  };

  const advanceAfterCardRemoval = (removedUserId: string) => {
    if (removedUserId) {
      sessionSeenIdsRef.current.add(removedUserId);
    }
    const remainingCards = cardsRef.current.filter(
      (card) => card.userId !== removedUserId,
    );
    cardsRef.current = remainingCards;
    setCards(remainingCards);
    setCurrentImageIndex(0);
    setCurrentProfileIndex(0);
    scrollViewRef.current?.scrollTo({ x: 0, animated: false });

    if (remainingCards.length === 0 && hasMorePagesRef.current) {
      const nextPage = feedPageRef.current + 1;
      feedPageRef.current = nextPage;
      setIsLoading(true);
      getDiscoveryFeed(nextPage, 20)
        .then((feed) => {
          hasMorePagesRef.current = feed.length >= 20;
          const mapped = mapFeedToCards(feed).filter(
            (card) => !sessionSeenIdsRef.current.has(card.userId),
          );
          cardsRef.current = mapped;
          setCards(mapped);
        })
        .catch(() => {
          hasMorePagesRef.current = false;
        })
        .finally(() => setIsLoading(false));
    }
  };

  const animateOutAndAdvance = (
    direction: 'left' | 'right',
    removedUserId: string,
    onBeforeSlide?: () => void,
  ) => {
    const exitX = direction === 'left' ? -cardWidth * 1.25 : cardWidth * 1.25;
    const enterX = -exitX;

    Animated.timing(cardSlideAnim, {
      toValue: exitX,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      onBeforeSlide?.();
      cardSlideAnim.setValue(enterX);
      advanceAfterCardRemoval(removedUserId);

      Animated.spring(cardSlideAnim, {
        toValue: 0,
        friction: 8,
        tension: 45,
        useNativeDriver: true,
      }).start(() => {
        setIsAnimating(false);
      });
    });
  };

  // Reject (❌): slide card LEFT; skip without erasing Likes on already-liked/matched cards
  const handleReject = () => {
    if (isAnimating || !currentProfile) return;
    setIsAnimating(true);

    const targetId = currentProfile.userId || currentProfile.id;
    if (targetId && !currentProfile.alreadyLiked && !currentProfile.isMatched) {
      swipeUser(targetId, 'dislike').catch((e) => {
        console.warn('Backend sync warning on swipe dislike:', e);
      });
    }

    animateOutAndAdvance('left', targetId);
  };

  // Like (❤️): show "Liked" toast notification, slide card RIGHT and remove from active deck
  const handleToggleLike = () => {
    if (isAnimating || !currentProfile || currentProfile.alreadyLiked) return;
    setIsAnimating(true);
    setIsLiked(true);
    setShowLikedToast(true);

    const targetId = currentProfile.userId || currentProfile.id;
    if (targetId) {
      swipeUser(targetId, 'like')
        .then((res) => {
          if (res && res.isMatch) {
            setMatchModalData({
              name: currentProfile.name,
              photo: currentProfile.images[0],
              matchId: res.matchId,
              userId: targetId,
            });
          }
        })
        .catch((e) => {
          console.warn('Backend sync warning on swipe like:', e);
        });
    }

    Animated.sequence([
      Animated.timing(heartScaleAnim, {
        toValue: 1.35,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(heartScaleAnim, {
        toValue: 1,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();

    animateOutAndAdvance('right', targetId, () => {
      setShowLikedToast(false);
      setIsLiked(false);
    });
  };

  // Block user safety action
  const handleBlockUser = async () => {
    if (!currentProfile) return;
    const targetId = currentProfile.userId || currentProfile.id;
    if (targetId) {
      try {
        await blockUser(targetId);
        setSafetyActionStatus(t('matches.userBlocked'));
        setTimeout(() => {
          setShowSafetyModal(false);
          setSafetyActionStatus(null);
          advanceAfterCardRemoval(targetId);
        }, 1200);
      } catch (err) {
        console.warn('Error blocking user:', err);
      }
    }
  };

  // Report user safety action
  const handleReportUser = async (reason: string = 'fake_profile') => {
    if (!currentProfile) return;
    const targetId = currentProfile.userId || currentProfile.id;
    if (targetId) {
      try {
        await reportUser(targetId, reason, 'Reported from profile detail screen');
        setSafetyActionStatus(t('matches.reportSubmitted'));
        setTimeout(() => {
          setShowSafetyModal(false);
          setSafetyActionStatus(null);
          advanceAfterCardRemoval(targetId);
        }, 1200);
      } catch (err) {
        console.warn('Error reporting user:', err);
      }
    }
  };

  // Open a direct chat; the backend enforces the two-message pre-match limit.
  const handleOpenChat = () => {
    if (!currentProfile) return;
    const partnerId = currentProfile.userId || currentProfile.id;
    const photoSource = currentProfile.images[0];
    const partnerPhoto =
      typeof photoSource === 'object' &&
        photoSource !== null &&
        'uri' in photoSource &&
        typeof photoSource.uri === 'string'
        ? photoSource.uri
        : '';
    router.push({
      pathname: '/(tab)/chats',
      params: {
        partnerId,
        partnerName: currentProfile.name,
        partnerPhoto,
      },
    } as any);
  };

  const handleStartChatWithMatch = async () => {
    if (!matchModalData?.matchId) return;

    try {
      await startMatchChat(matchModalData.matchId);
      const partnerId = matchModalData.userId;
      const partnerPhoto =
        typeof matchModalData.photo === 'object' &&
          matchModalData.photo !== null &&
          'uri' in matchModalData.photo &&
          typeof matchModalData.photo.uri === 'string'
          ? matchModalData.photo.uri
          : '';
      setMatchModalData(null);
      router.push({
        pathname: '/(tab)/chats',
        params: {
          partnerId,
          partnerName: matchModalData.name,
          partnerPhoto,
        },
      } as any);
    } catch (error) {
      console.warn('Failed to start chat with match:', error);
      Alert.alert(
        getLocalizedErrorTitle('Unable to start chat', t),
        getLocalizedErrorMessage(error, t),
      );
    }
  };

  const onCardLayout = (e: LayoutChangeEvent) => {
    const { width } = e.nativeEvent.layout;
    if (width > 0 && Math.abs(width - cardWidth) > 1) {
      setCardWidth(width);
    }
  };

  return (
    <View style={[styles.outerContainer, { backgroundColor: theme.background }]}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={theme.background} />

        {/* MATCHES SCREEN (Main Dating Profile Screen with multi-image carousel) */}
        <View style={{ flex: 1 }}>
          {currentProfile ? (
            <>
              {/* Liked Toast Notification */}
              {showLikedToast && (
                <View style={styles.likedToast}>
                  <Ionicons name="heart" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.likedToastText}>
                    {currentProfile.name ? t('matches.likedToast', { name: currentProfile.name }) : t('matches.likedToastDefault')}
                  </Text>
                </View>
              )}

              {/* Top Header Bar with Quick Filters & Profile Viewers Icons */}
              <View style={[styles.topHeaderNav, isDark && { backgroundColor: theme.background, borderTopColor: '#1F2228', borderBottomColor: '#1F2228' }]}>
                <TouchableOpacity
                  style={[styles.viewersIconButton, isDark && { backgroundColor: '#1E2024' }]}
                  onPress={() => setShowFilterModal(true)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Open match preferences"
                >
                  <Ionicons name="options-outline" size={20} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.viewersIconButton, isDark && { backgroundColor: '#1E2024' }]}
                  onPress={() => router.push('/profile-viewers' as any)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`View Profile Viewers${viewersCount > 0 ? `, ${viewersCount} new` : ''}`}
                >
                  <Ionicons name="eye-outline" size={20} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                  {viewersCount > 0 && (
                    <View style={styles.viewersBadge}>
                      <Text style={styles.viewersBadgeText}>
                        {viewersCount > 99 ? '99+' : viewersCount}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* Main Scrollable Content with Animated Slide */}
              <ScrollView
                style={[styles.mainScrollView, { backgroundColor: theme.background }]}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Animated.View
                  style={{
                    width: '100%',
                    maxWidth: cardWidth,
                    transform: [
                      { translateX: cardSlideAnim },
                      { rotate: cardRotateInterpolation },
                    ],
                  }}
                >
                  {/* Photo Container Card with Side-by-Side Horizontal Image Carousel */}
                  <View style={styles.photoCardContainer} onLayout={onCardLayout}>
                    <ScrollView
                      ref={scrollViewRef}
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}
                      onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { x: scrollXAnim } } }],
                        { useNativeDriver: false, listener: handleScroll }
                      )}
                      scrollEventThrottle={16}
                      style={styles.horizontalImageScrollView}
                    >
                      {currentProfile.images.map((imgSrc: any, idx: number) => (
                        <View key={idx} style={[styles.imageSlide, { width: cardWidth }]}>
                          <Image source={imgSrc} style={[styles.profileImage, { width: cardWidth }]} resizeMode="cover" />
                          <View style={styles.imageOverlayBadge}>
                            <Text style={styles.imageOverlayBadgeText}>
                              {idx + 1}/{currentProfile.images.length}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </ScrollView>

                    {/* Left Chevron Arrow Button */}
                    <TouchableOpacity
                      style={[styles.carouselNavBtn, styles.carouselNavBtnLeft]}
                      onPress={handlePrevImage}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
                    </TouchableOpacity>

                    {/* Right Chevron Arrow Button */}
                    <TouchableOpacity
                      style={[styles.carouselNavBtn, styles.carouselNavBtnRight]}
                      onPress={handleNextImage}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
                    </TouchableOpacity>

                    {/* Smooth Dots Pagination Indicator */}
                    <View style={styles.paginationContainer}>
                      {currentProfile.images.map((_: any, idx: number) => (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => scrollToImage(idx)}
                          activeOpacity={0.8}
                        >
                          <View
                            style={[
                              styles.paginationDot,
                              currentImageIndex === idx && styles.paginationDotActive,
                            ]}
                          />
                        </TouchableOpacity>
                      ))}
                    </View>

                    {/* Circular Trust Score Badge (Bottom Right of Photo Card) */}
                    <View style={styles.hundredPercentBadgeOverlay}>
                      <CircularTrustBadge percentage={currentProfile.trustScore?.score ?? 100} />
                    </View>
                  </View>

                  {/* Profile Basic Details */}
                  <View style={styles.profileDetailsHeader}>
                    <View style={styles.nameRow}>
                      {(currentProfile.name || currentProfile.age != null || currentProfile.height) && (
                        <Text style={[styles.profileName, { color: theme.text }]}>
                          {currentProfile.name}
                          {currentProfile.age != null ? `, ${currentProfile.age}` : ''}
                          {currentProfile.height ? ` · ${currentProfile.height}` : ''}
                        </Text>
                      )}

                      {/* Online Status Badge */}
                      {currentProfile.isOnline && (
                        <View style={styles.onlineBadge}>
                          <View style={styles.onlineDot} />
                          <Text style={styles.onlineText}>{t('chats.online')}</Text>
                        </View>
                      )}
                    </View>

                    {/* Location Line */}
                    {currentProfile.location && (
                      <View style={styles.locationRow}>
                        <Ionicons name="location-sharp" size={16} color={isDark ? '#9CA3AF' : '#111827'} />
                        <Text style={[styles.locationText, { color: theme.subtext }]}>{currentProfile.location}</Text>
                      </View>
                    )}
                  </View>
                   

                  {/* About Me Section */}
                  {(currentProfile.about || currentProfile.interests.length > 0) && (
                    <View style={[styles.aboutMeCard, isDark && { backgroundColor: '#211A2C' }]}>
                      {currentProfile.about && (
                        <>
                          <Text style={[styles.aboutMeTitle, isDark && { color: '#F3F4F6' }]}>{t('matches.aboutMe')}</Text>
                          <Text style={[styles.aboutMeText, isDark && { color: '#E2E8F0' }]}>{currentProfile.about}</Text>
                        </>
                      )}

                      {currentProfile.interests.length > 0 && (
                        <View style={styles.interestChipsContainer}>
                          {currentProfile.interests.map((interest, idx) => {
                            if (isTelugu) {
                              const teluguText = getInterestLabel(interest, t) || interest;
                              const englishText = getInterestEnglishLabel(interest) || interest;
                              return (
                                <View key={idx} style={[styles.interestChipTelugu, isDark && { backgroundColor: '#1E2024' }]}>
                                  <Text style={[styles.interestChipTeluguText, isDark && { color: '#F3F4F6' }]}>{teluguText}</Text>
                                  {Boolean(englishText && englishText !== teluguText) && (
                                    <Text style={[styles.interestChipEnglishSubText, isDark && { color: '#9CA3AF' }]}>{englishText}</Text>
                                  )}
                                </View>
                              );
                            }

                            return (
                              <View key={idx} style={[styles.interestChip, isDark && { backgroundColor: '#1E2024' }]}>
                                <Text style={[styles.interestChipText, isDark && { color: '#F3F4F6' }]}>{getInterestLabel(interest, t) || interest}</Text>
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  )}

                  {/* Profession & Education */}
                  {(currentProfile.education || currentProfile.profession) && (
                    <View style={styles.professionContainer}>
                      {currentProfile.education && (
                        <View style={[styles.professionPill, isDark && { backgroundColor: '#133935' }]}>
                          <Ionicons name="school-outline" size={18} color={isDark ? '#2DD4BF' : '#0D9488'} />
                          <Text style={[styles.professionPillText, isDark && { color: '#2DD4BF' }]}>{getEducationLabel(currentProfile.education, t) || currentProfile.education}</Text>
                        </View>
                      )}
                      {currentProfile.profession && (
                        <View style={[styles.professionPill, isDark && { backgroundColor: '#133935' }]}>
                          <Ionicons name="briefcase-outline" size={18} color={isDark ? '#2DD4BF' : '#0D9488'} />
                          <Text style={[styles.professionPillText, isDark && { color: '#2DD4BF' }]}>{getProfessionLabel(currentProfile.profession, t) || currentProfile.profession}</Text>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Attributes Grid (Real Data: Food, Drink, Smoke, Looking For, Religion, Relationship Status) */}
                  {(currentProfile.foodPreference || currentProfile.drinking || currentProfile.smoking ||
                    currentProfile.lookingFor || currentProfile.religion || currentProfile.relationshipStatus) && (
                      <View style={styles.attributesGrid}>
                        {currentProfile.foodPreference && (
                          <View style={[styles.attributeBox, isDark && { backgroundColor: '#133935' }]}>
                            <View style={styles.attributeHeaderRow}>
                              <Ionicons name="restaurant-outline" size={15} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              <Text style={[styles.attributeTitle, isDark && { color: '#E2E8F0' }]}>{t('matches.foodPreferences')}</Text>
                            </View>
                            <Text style={[styles.attributeValue, isDark && { color: '#2DD4BF' }]}>{getFoodPreferenceLabel(currentProfile.foodPreference, t) || currentProfile.foodPreference}</Text>
                          </View>
                        )}

                        {currentProfile.drinking && (
                          <View style={[styles.attributeBox, isDark && { backgroundColor: '#133935' }]}>
                            <View style={styles.attributeHeaderRow}>
                              <Ionicons name="wine-outline" size={15} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              <Text style={[styles.attributeTitle, isDark && { color: '#E2E8F0' }]}>{t('matches.drink')}</Text>
                            </View>
                            <Text style={[styles.attributeValue, isDark && { color: '#2DD4BF' }]}>{getDrinkingLabel(currentProfile.drinking, t) || currentProfile.drinking}</Text>
                          </View>
                        )}

                        {currentProfile.smoking && (
                          <View style={[styles.attributeBox, isDark && { backgroundColor: '#133935' }]}>
                            <View style={styles.attributeHeaderRow}>
                              <Ionicons name="cloud-outline" size={15} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              <Text style={[styles.attributeTitle, isDark && { color: '#E2E8F0' }]}>{t('matches.smoke')}</Text>
                            </View>
                            <Text style={[styles.attributeValue, isDark && { color: '#2DD4BF' }]}>{getSmokingLabel(currentProfile.smoking, t) || currentProfile.smoking}</Text>
                          </View>
                        )}

                        {currentProfile.lookingFor && (
                          <View style={[styles.attributeBox, isDark && { backgroundColor: '#133935' }]}>
                            <View style={styles.attributeHeaderRow}>
                              <Ionicons name="heart-outline" size={15} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              <Text style={[styles.attributeTitle, isDark && { color: '#E2E8F0' }]}>{t('matches.lookingFor')}</Text>
                            </View>
                            <Text style={[styles.attributeValue, isDark && { color: '#2DD4BF' }]} numberOfLines={1}>
                              {getLookingForLabel(currentProfile.lookingFor, t) || currentProfile.lookingFor}
                            </Text>
                          </View>
                        )}

                        {currentProfile.religion && (
                          <View style={[styles.attributeBox, isDark && { backgroundColor: '#133935' }]}>
                            <View style={styles.attributeHeaderRow}>
                              <Ionicons name="flower-outline" size={15} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              <Text style={[styles.attributeTitle, isDark && { color: '#E2E8F0' }]}>{t('matches.religion')}</Text>
                            </View>
                            <Text style={[styles.attributeValue, isDark && { color: '#2DD4BF' }]}>{getReligionLabel(currentProfile.religion, t) || currentProfile.religion}</Text>
                          </View>
                        )}

                        {currentProfile.relationshipStatus && (
                          <View style={[styles.attributeBox, isDark && { backgroundColor: '#133935' }]}>
                            <View style={styles.attributeHeaderRow}>
                              <Ionicons name="person-outline" size={15} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              <Text style={[styles.attributeTitle, isDark && { color: '#E2E8F0' }]}>{t('matches.relationshipStatus')}</Text>
                            </View>
                            <Text style={[styles.attributeValue, isDark && { color: '#2DD4BF' }]}>{getRelationshipLabel(currentProfile.relationshipStatus, t) || currentProfile.relationshipStatus}</Text>
                          </View>
                        )}
                      </View>
                    )}

                  {/* Nature Section (Dynamically rendered from candidate's real nature traits) */}
                  {currentProfile.nature.length > 0 && (
                    <View style={styles.myVibesSection}>
                      <Text style={[styles.myVibesTitle, { color: theme.text }]}>{t('matches.nature')}</Text>
                      <View style={[styles.myVibesRow, { width: cardWidth }]}>
                        {currentProfile.nature.map((trait: string, idx: number) => {
                          const vibeItemWidth = Math.floor((cardWidth - 24) / 3);
                          if (isTelugu) {
                            const { telugu, english } = getNatureTeluguAndEnglish(trait, t);
                            return (
                              <View key={idx} style={[styles.vibeItem, { width: vibeItemWidth }]}>
                                <View style={[styles.vibeIconCircle, isDark && { backgroundColor: '#133935', borderColor: '#1F5148' }]}>
                                  <Ionicons name={getMatchVibeIcon(trait)} size={18} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                                </View>
                                <View style={styles.vibeLabelTeluguWrap}>
                                  <Text style={[styles.vibeLabelTeluguText, isDark && { color: '#E2E8F0' }]} numberOfLines={2}>{telugu}</Text>
                                  {Boolean(english && english !== telugu) && (
                                    <Text style={[styles.vibeLabelEnglishSubText, isDark && { color: '#9CA3AF' }]} numberOfLines={1}>{english}</Text>
                                  )}
                                </View>
                              </View>
                            );
                          }

                          return (
                            <View key={idx} style={[styles.vibeItem, { width: vibeItemWidth }]}>
                              <View style={[styles.vibeIconCircle, isDark && { backgroundColor: '#133935', borderColor: '#1F5148' }]}>
                                <Ionicons name={getMatchVibeIcon(trait)} size={18} color={isDark ? '#2DD4BF' : '#0D7A74'} />
                              </View>
                              <Text style={[styles.vibeLabel, isDark && { color: '#E2E8F0' }]} numberOfLines={1}>
                                {getNatureLabel(trait, t) || trait}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* Report & Block Profile Link */}
                  <TouchableOpacity
                    style={styles.reportButton}
                    activeOpacity={0.7}
                    onPress={() => setShowSafetyModal(true)}
                  >
                    <Ionicons name="alert-circle-outline" size={16} color="#FF4D4D" />
                    <Text style={styles.reportButtonText}>{t('matches.reportBlock')}</Text>
                  </TouchableOpacity>
                </Animated.View>

                {/* Spacing for floating action buttons */}
                <View style={{ height: 130 }} />
              </ScrollView>

              {/* Floating Action Buttons Overlay (Never reveal "They liked you" on Matches) */}
              {(currentProfile.isMatched || currentProfile.alreadyLiked) && (
                <View style={styles.alreadyLikedBadge}>
                  <Ionicons
                    name={currentProfile.isMatched ? 'heart' : 'checkmark-circle'}
                    size={16}
                    color="#168A62"
                  />
                  <Text style={styles.alreadyLikedLabel}>
                    {currentProfile.isMatched
                      ? t('matches.itIsAMatch')
                      : t('matches.alreadyLiked')}
                  </Text>
                </View>
              )}
              <View style={styles.floatingActionRow}>
                {/* Dislike / Red X Button (#FFC5C5 outer ring, #EB1B1B inner circle, white X) */}
                <View style={styles.actionBtnRedOuter}>
                  <TouchableOpacity
                    style={styles.actionBtnRedInner}
                    activeOpacity={0.85}
                    onPress={handleReject}
                  >
                    <Ionicons name="close" size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Chat Message / Blue Elevated Button (#C6EEFF outer ring, #14B9FF inner circle, white bubble with cyan lines) */}
                <View style={styles.actionBtnBlueOuter}>
                  <TouchableOpacity
                    style={styles.actionBtnBlueInner}
                    activeOpacity={0.85}
                    onPress={handleOpenChat}
                  >
                    <ActionChatIcon size={19} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Like Heart / Pink Button (#F4E7F1 outer ring, #F9C4EC middle ring, #FF1FC7 heart) */}
                <View style={styles.actionBtnPinkOutermost}>
                  <View style={styles.actionBtnPinkMiddle}>
                    <TouchableOpacity
                      style={[
                        styles.actionBtnPinkInner,
                        isLiked && styles.actionBtnPinkLiked,
                        (currentProfile.alreadyLiked || currentProfile.isMatched) &&
                        styles.actionBtnPinkDisabled,
                      ]}
                      activeOpacity={0.85}
                      disabled={currentProfile.alreadyLiked || currentProfile.isMatched}
                      accessibilityState={{
                        disabled: currentProfile.alreadyLiked || currentProfile.isMatched,
                      }}
                      onPress={handleToggleLike}
                    >
                      <Animated.View style={{ transform: [{ scale: heartScaleAnim }] }}>
                        <Ionicons
                          name="heart"
                          size={22}
                          color={
                            currentProfile.alreadyLiked || currentProfile.isMatched
                              ? '#9CA3AF'
                              : '#FF1FC7'
                          }
                        />
                      </Animated.View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Mutual Match Celebration Modal */}
              {matchModalData && (
                <View style={styles.matchModalOverlay}>
                  <View style={[styles.matchModalCard, isDark && { backgroundColor: '#18191D' }]}>
                    <Text style={[styles.matchModalTitle, { color: theme.text }]}>{t('matches.itsAMatch')}</Text>
                    <Text style={[styles.matchModalSubtitle, { color: theme.subtext }]}>
                      {matchModalData.name
                        ? t('matches.matchModalSub', { name: matchModalData.name })
                        : t('matches.matchModalSubDefault')}
                    </Text>
                    <Image source={matchModalData.photo} style={styles.matchModalAvatar} />

                    <TouchableOpacity
                      style={styles.matchModalPrimaryBtn}
                      onPress={handleStartChatWithMatch}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.matchModalPrimaryBtnText}>{t('matches.sendMessage')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.matchModalSecondaryBtn}
                      onPress={() => setMatchModalData(null)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.matchModalSecondaryBtnText, { color: theme.subtext }]}>{t('matches.keepSwiping')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Safety & Moderation Modal */}
              {showSafetyModal && (
                <View style={styles.matchModalOverlay}>
                  <View style={[styles.safetyModalCard, isDark && { backgroundColor: '#18191D' }]}>
                    <Text style={[styles.safetyModalTitle, { color: theme.text }]}>{t('matches.safetyTitle')}</Text>
                    {safetyActionStatus ? (
                      <Text style={styles.safetyActionFeedback}>{safetyActionStatus}</Text>
                    ) : (
                      <>
                        <Text style={[styles.safetyModalSubtitle, { color: theme.subtext }]}>
                          {currentProfile.name
                            ? t('matches.manageConnection', { name: currentProfile.name })
                            : t('matches.manageProfile')}
                        </Text>
                        <TouchableOpacity
                          style={[styles.safetyActionBtn, isDark && { backgroundColor: '#381616' }]}
                          onPress={() => handleReportUser('fake_profile')}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="flag-outline" size={18} color="#EF4444" />
                          <Text style={styles.safetyActionBtnText}>{t('matches.reportFake')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.safetyActionBtn, isDark && { backgroundColor: '#381616' }]}
                          onPress={handleBlockUser}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="ban-outline" size={18} color="#DC2626" />
                          <Text style={styles.safetyActionBtnText}>{t('matches.blockProfile')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.safetyCancelBtn}
                          onPress={() => setShowSafetyModal(false)}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.safetyCancelBtnText, { color: theme.subtext }]}>{t('common.cancel')}</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </View>
              )}
            </>
          ) : (
            <View style={styles.emptyFeedContainer}>
              <Ionicons name="sparkles-outline" size={44} color="#FF6584" style={{ marginBottom: 12 }} />
              <Text style={[styles.emptyFeedTitle, { color: theme.text }]}>
                {isLoading
                  ? 'Loading profiles…'
                  : feedError
                    ? 'Unable to load profiles'
                    : 'Good things take a moment ☕💘'}
              </Text>
              {!isLoading && !feedError && (
                <Text style={[styles.emptyFeedMessage, { color: theme.subtext }]}>
                  We’re lining up more matches for your vibe! Meanwhile, love loves a second glance—ready to see if someone catches your eye now?
                </Text>
              )}
              {!isLoading && feedError && (
                <Text style={[styles.emptyFeedMessage, { color: theme.subtext }]}>{feedError}</Text>
              )}
              {!isLoading && !feedError && resetNotice && (
                <Text style={styles.resetNoticeText}>{resetNotice}</Text>
              )}
              {!isLoading && (
                <>
                  <TouchableOpacity
                    style={styles.refreshProfilesBtn}
                    onPress={handleResetSwipes}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.refreshProfilesBtnText}>See Who’s Waiting</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.adjustFiltersBtn}
                    onPress={() => setShowFilterModal(true)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="options-outline" size={16} color="#0D7A74" style={{ marginRight: 6 }} />
                    <Text style={styles.adjustFiltersBtnText}>Fine-Tune Your Vibe ✨</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>

        <MatchFilterModal
          visible={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          onApplied={loadProfiles}
        />

        {/* Bottom Navigation Bar */}
        <CustomTabBar />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  emptyFeedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  emptyFeedTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyFeedMessage: {
    color: '#6B7280',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: 'center',
  },
  // CHAT SCREEN STYLES
  chatScreenContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  chatHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  chatHeaderBackBtn: {
    padding: 4,
  },
  chatHeaderAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  chatHeaderInfo: {
    flex: 1,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  chatHeaderStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  chatHeaderStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  chatHeaderStatusText: {
    fontSize: 11.5,
    color: '#10B981',
    fontWeight: '600',
  },
  chatMessagesArea: {
    flex: 1,
    paddingHorizontal: 16,
  },
  chatMessagesContent: {
    paddingVertical: 16,
    gap: 10,
  },
  chatTimestampHeader: {
    textAlign: 'center',
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '600',
    marginVertical: 6,
  },
  chatBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  chatBubbleProfile: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  chatBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#14B9FF',
    borderBottomRightRadius: 4,
  },
  chatBubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  chatBubbleTextProfile: {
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
  chatBubbleTimeProfile: {
    color: '#9CA3AF',
  },
  chatBubbleTimeUser: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  quickPromptsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quickPromptChip: {
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  quickPromptText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0284C7',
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
    backgroundColor: '#14B9FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // LIKES SCREEN STYLES
  likesScreenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  likesHeader: {
    paddingTop: 18,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  likesHeaderTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  likesSubTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  likesSubTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  likesSubTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  activeLikesSubTabText: {
    color: '#111827',
    fontWeight: '800',
  },
  activeUnderline: {
    position: 'absolute',
    bottom: -1,
    left: 20,
    right: 20,
    height: 3,
    backgroundColor: '#0F766E',
    borderRadius: 1.5,
  },
  likesGridContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  likesGridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  blurredCard: {
    flex: 1,
    height: 140,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#374151',
  },
  blurredCardImage: {
    width: '100%',
    height: '100%',
  },
  blurredCardOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  lockIconBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardNameText: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  // OTHER TAB PLACEHOLDER STYLES
  otherTabContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  otherTabTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 6,
  },
  otherTabSubText: {
    fontSize: 14,
    color: '#6B7280',
  },
  // MATCHES / PROFILE SCREEN STYLES
  topHeaderNav: {
    height: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  topHeaderSpacer: {
    width: 34,
  },
  viewersIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  viewersBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  viewersBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  likedToast: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    backgroundColor: '#FF1FC7',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 9999,
    shadowColor: '#FF1FC7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 10,
  },
  likedToastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  mainScrollView: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FFFFFF',
    // marginTop:5,
  },
  scrollContent: {
    width: '100%',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  photoCardContainer: {
    width: '100%',
    height: 380,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    position: 'relative',
    marginBottom: 16,
  },
  horizontalImageScrollView: {
    width: '100%',
    height: 380,
  },
  imageSlide: {
    height: 380,
    position: 'relative',
  },
  profileImage: {
    height: 380,
  },
  imageOverlayBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  imageOverlayBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  hundredPercentBadgeOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    zIndex: 25,
  },
  hundredPercentBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DBFDDE',
    borderWidth: 2.5,
    borderColor: '#00FF19',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 3.5,
    elevation: 4,
  },
  hundredPercentBadgeText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 12.5,
    fontWeight: '800',
    color: '#064E1D',
    textAlign: 'center',
  },
  rosetteBadgeOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    zIndex: 30,
  },
  carouselNavBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  carouselNavBtnLeft: {
    left: 10,
  },
  carouselNavBtnRight: {
    right: 10,
  },
  paginationContainer: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    zIndex: 15,
  },
  paginationDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  paginationDotActive: {
    width: 20,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
  },
  profileDetailsHeader: {
    marginBottom: 14,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1F2937',
  },
  heightSuffix: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#86EFAC',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
  },
  onlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  aboutMeCard: {
    backgroundColor: '#F4E8FC',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  aboutMeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
  },
  aboutMeText: {
    fontSize: 13.5,
    color: '#374151',
    lineHeight: 19,
    fontWeight: '400',
  },
  interestChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    rowGap: 8,
    marginTop: 12,
  },
  interestChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  interestChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  interestChipTelugu: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  interestChipTeluguText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    lineHeight: 16,
    includeFontPadding: false,
  },
  interestChipEnglishSubText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 14,
    marginTop: 0,
    includeFontPadding: false,
  },
  professionContainer: {
    gap: 10,
    marginTop: 16,
    marginBottom: 14,
  },
  professionPill: {
    backgroundColor: '#D1F5F5',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  professionPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F766E',
  },
  attributesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  attributeBox: {
    width: '48%',
    backgroundColor: '#D1F5F5',
    borderRadius: 14,
    padding: 12,
  },
  attributeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  attributeTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1F2937',
    flexShrink: 1,
  },
  attributeValue: {
    fontSize: 13,
    color: '#0F766E',
    fontWeight: '700',
    marginTop: 3,
  },
  myVibesSection: {
    width: '100%',
    marginBottom: 16,
    paddingVertical: 4,
  },
  myVibesTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  myVibesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 12,
    rowGap: 16,
  },
  vibeItem: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  vibeIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#D1F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  vibeLabel: {
    fontFamily: 'DM_Sans_500Medium',
    fontSize: 11,
    color: '#374151',
    fontWeight: '500',
    textAlign: 'center',
    width: '100%',
  },
  vibeLabelTeluguWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  vibeLabelTeluguText: {
    fontFamily: 'DM_Sans_500Medium',
    fontSize: 11,
    color: '#374151',
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 15,
    includeFontPadding: false,
    width: '100%',
  },
  vibeLabelEnglishSubText: {
    fontFamily: 'DM_Sans_500Medium',
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 13,
    marginTop: 0,
    includeFontPadding: false,
    width: '100%',
  },
  reportButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  reportButtonText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FF4D4D',
  },
  floatingActionRow: {
    position: 'absolute',
    bottom: 4,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    zIndex: 999,
  },
  alreadyLikedBadge: {
    position: 'absolute',
    bottom: 70,
    zIndex: 999,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#E8F7F0',
    borderWidth: 1,
    borderColor: '#B8E5D0',
  },
  alreadyLikedLabel: {
    color: '#137A57',
    fontSize: 13,
    fontWeight: '700',
  },
  actionBtnRedOuter: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFC5C5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnRedInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EB1B1B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnBlueOuter: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#C6EEFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  actionBtnBlueInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#14B9FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnPinkOutermost: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F4E7F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnPinkMiddle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F9C4EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnPinkInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F4E7F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnPinkLiked: {
    transform: [{ scale: 1.08 }],
  },
  actionBtnPinkDisabled: {
    backgroundColor: '#E5E7EB',
    opacity: 0.7,
  },
  bottomTabBar: {
    height: 64,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    paddingBottom: 4,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#78B0A8',
    marginTop: 6,
  },
  activeTabLabel: {
    color: '#0D7A74',
    fontWeight: '700',
  },
  matchModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    paddingHorizontal: 24,
  },
  matchModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  matchModalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  matchModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  matchModalAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 24,
    borderWidth: 3,
    borderColor: '#00F5D4',
  },
  matchModalPrimaryBtn: {
    width: '100%',
    height: 50,
    backgroundColor: '#00F5D4',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  matchModalPrimaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  matchModalSecondaryBtn: {
    paddingVertical: 10,
  },
  matchModalSecondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  safetyModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  safetyModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  safetyModalSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  safetyActionBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    marginBottom: 10,
  },
  safetyActionBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
    flex: 1,
  },
  safetyCancelBtn: {
    marginTop: 10,
    paddingVertical: 10,
  },
  safetyCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  safetyActionFeedback: {
    fontSize: 15,
    fontWeight: '700',
    color: '#059669',
    paddingVertical: 20,
    textAlign: 'center',
  },

  refreshProfilesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6584',
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 24,
    marginTop: 18,
    shadowColor: '#FF6584',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  refreshProfilesBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  adjustFiltersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  adjustFiltersBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0D7A74',
  },
  resetNoticeText: {
    color: '#0D7A74',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
});
