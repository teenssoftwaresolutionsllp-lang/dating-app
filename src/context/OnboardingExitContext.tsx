import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { OnboardingExitModal } from '@/components/OnboardingExitModal';
import { abandonIncompleteOnboarding } from '@/services/accountApi';
import { getLocalizedErrorMessage } from '@/utils/localizationHelpers';
import { completeSignOutAndResetToLogin } from '@/utils/sessionNavigation';

interface OnboardingExitContextValue {
  isExitModalVisible: boolean;
  isLeaving: boolean;
  openExitModal: () => void;
  closeExitModal: () => void;
  allowOnboardingNavigationExit: () => void;
  allowExitRef: React.MutableRefObject<boolean>;
}

const OnboardingExitContext = createContext<OnboardingExitContextValue | null>(
  null,
);

export function OnboardingExitProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const [isExitModalVisible, setIsExitModalVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const allowExitRef = useRef(false);

  const openExitModal = useCallback(() => {
    allowExitRef.current = false;
    setLeaveError(null);
    setIsExitModalVisible(true);
  }, []);

  const closeExitModal = useCallback(() => {
    if (isLeaving) return;
    setLeaveError(null);
    setIsExitModalVisible(false);
  }, [isLeaving]);

  const allowOnboardingNavigationExit = useCallback(() => {
    allowExitRef.current = true;
  }, []);

  const handleConfirmLeave = useCallback(async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    setLeaveError(null);

    try {
      await abandonIncompleteOnboarding();
      allowExitRef.current = true;
      setIsExitModalVisible(false);
      await completeSignOutAndResetToLogin();
    } catch (error) {
      allowExitRef.current = false;
      const localized = error
        ? getLocalizedErrorMessage(error, t)
        : t('onboarding.exitModal.leaveFailed');
      setLeaveError(
        localized && localized !== t('errors.generalError')
          ? localized
          : t('onboarding.exitModal.leaveFailed'),
      );
    } finally {
      setIsLeaving(false);
    }
  }, [isLeaving, t]);

  const value = useMemo<OnboardingExitContextValue>(
    () => ({
      isExitModalVisible,
      isLeaving,
      openExitModal,
      closeExitModal,
      allowOnboardingNavigationExit,
      allowExitRef,
    }),
    [
      allowOnboardingNavigationExit,
      closeExitModal,
      isExitModalVisible,
      isLeaving,
      openExitModal,
    ],
  );

  return (
    <OnboardingExitContext.Provider value={value}>
      {children}
      <OnboardingExitModal
        visible={isExitModalVisible}
        isLeaving={isLeaving}
        errorMessage={leaveError}
        onStay={closeExitModal}
        onLeave={handleConfirmLeave}
      />
    </OnboardingExitContext.Provider>
  );
}

export function useOnboardingExit(): OnboardingExitContextValue {
  const ctx = useContext(OnboardingExitContext);
  if (!ctx) {
    throw new Error(
      'useOnboardingExit must be used inside OnboardingExitProvider',
    );
  }
  return ctx;
}

export function useOptionalOnboardingExit(): OnboardingExitContextValue | null {
  return useContext(OnboardingExitContext);
}
