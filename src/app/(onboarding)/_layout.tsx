import { Stack, useFocusEffect, useNavigation, usePathname } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import {
  OnboardingExitProvider,
  useOnboardingExit,
} from '@/context/OnboardingExitContext';
import {
  extractOnboardingStepFromPathname,
  navigateToPreviousOnboardingStep,
} from '@/utils/onboardingRoute';
import { setLastActiveRoute } from '@/utils/routePersistence';

function OnboardingStackShell() {
  const theme = useTheme();
  const pathname = usePathname();
  const navigation = useNavigation();
  const currentStep = extractOnboardingStepFromPathname(pathname);
  const {
    isExitModalVisible,
    isLeaving,
    openExitModal,
    closeExitModal,
    allowExitRef,
  } = useOnboardingExit();

  // Persist current onboarding screen so closing and reopening the app resumes here
  useEffect(() => {
    if (!currentStep || allowExitRef.current) return;
    void setLastActiveRoute(`/(onboarding)/${currentStep}`);
  }, [allowExitRef, currentStep]);

  // Intercept mobile hardware back button across all onboarding screens
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (isLeaving) return true;
          if (isExitModalVisible) {
            closeExitModal();
            return true;
          }

          if (!currentStep || currentStep === 'set-profile') {
            openExitModal();
            return true;
          }

          navigateToPreviousOnboardingStep(currentStep);
          return true;
        },
      );

      return () => subscription.remove();
    }, [
      closeExitModal,
      currentStep,
      isExitModalVisible,
      isLeaving,
      openExitModal,
    ]),
  );

  // Intercept swipe-back gestures that attempt to pop out of the onboarding group
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (allowExitRef.current) return;

      const actionType = e?.data?.action?.type;
      if (
        actionType !== 'GO_BACK' &&
        actionType !== 'POP' &&
        actionType !== 'POP_TO_TOP'
      ) {
        return;
      }

      e.preventDefault();
      if (!currentStep || currentStep === 'set-profile') {
        openExitModal();
      } else {
        navigateToPreviousOnboardingStep(currentStep);
      }
    });

    return unsubscribe;
  }, [allowExitRef, currentStep, navigation, openExitModal]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <Stack.Screen name="set-profile" />
      <Stack.Screen name="birthday" />
      <Stack.Screen name="location" />
      <Stack.Screen name="relationship" />
      <Stack.Screen name="languages" />
      <Stack.Screen name="qualification" />
      <Stack.Screen name="study" />
      <Stack.Screen name="profession" />
      <Stack.Screen name="company" />
      <Stack.Screen name="income" />
      <Stack.Screen name="verification" />
      <Stack.Screen name="photos" />
      <Stack.Screen name="interests" />
      <Stack.Screen name="food-preference" />
      <Stack.Screen name="lifestyle" />
      <Stack.Screen name="nature" />
      <Stack.Screen name="religion" />
      <Stack.Screen name="looking-for" />
      <Stack.Screen name="ideal-match" />
      <Stack.Screen name="subscription" />
      <Stack.Screen name="ready" />
    </Stack>
  );
}

export default function OnboardingLayout() {
  return (
    <OnboardingExitProvider>
      <OnboardingStackShell />
    </OnboardingExitProvider>
  );
}
