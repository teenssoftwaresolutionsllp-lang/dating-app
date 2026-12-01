import { Stack } from 'expo-router';
import React from 'react';
import { useTheme } from '@/hooks/use-theme';

export default function OnboardingLayout() {
  const theme = useTheme();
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
      <Stack.Screen name="vibes" />
      <Stack.Screen name="religion" />
      <Stack.Screen name="looking-for" />
      <Stack.Screen name="ideal-match" />
      <Stack.Screen name="subscription" />
      <Stack.Screen name="ready" />
    </Stack>
  );
}
