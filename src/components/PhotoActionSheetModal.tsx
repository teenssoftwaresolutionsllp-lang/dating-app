import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/hooks/use-theme';

export interface SelectedPhotoMeta {
  fileSize?: number | null;
  mimeType?: string | null;
  fileName?: string | null;
}

interface PhotoActionSheetModalProps {
  visible: boolean;
  onClose: () => void;
  onPhotoSelected: (uri: string, meta?: SelectedPhotoMeta) => void;
  title?: string;
  subtitle?: string;
  aspect?: [number, number];
}

export function PhotoActionSheetModal({
  visible,
  onClose,
  onPhotoSelected,
  title = 'Change Profile Photo',
  subtitle = 'Choose an option to update your profile photo',
  aspect = [1, 1],
}: PhotoActionSheetModalProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = theme.isDark;
  const brandIconColor = isDark ? '#2DD4BF' : '#0D7A74';
  const handleUseCamera = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            t('modals.permissionDenied'),
            t('modals.cameraPermissionRequired')
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        exif: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        onPhotoSelected(asset.uri, {
          fileSize: asset.fileSize,
          mimeType: asset.mimeType,
          fileName: asset.fileName,
        });
        onClose();
      }
    } catch (error) {
      console.warn('Camera picker error:', error);
      Alert.alert(t('modals.cameraError'), t('modals.cameraError'));
    }
  };

  const handleUploadFromGallery = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            t('modals.permissionDenied'),
            t('modals.photoPermissionRequired')
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        exif: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        onPhotoSelected(asset.uri, {
          fileSize: asset.fileSize,
          mimeType: asset.mimeType,
          fileName: asset.fileName,
        });
        onClose();
      }
    } catch (error) {
      console.warn('Gallery picker error:', error);
      Alert.alert(t('modals.uploadError'), t('modals.uploadError'));
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlayBackdrop}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheetContainer, { backgroundColor: isDark ? '#16191E' : '#FFFFFF' }]}>
              {/* Top Handle Indicator */}
              <View style={[styles.dragHandle, { backgroundColor: isDark ? '#262A32' : '#E2E8F0' }]} />

              <Text style={[styles.sheetTitle, { color: theme.text }]}>{t('modals.changeProfilePhoto')}</Text>
              <Text style={[styles.sheetSubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                {t('modals.choosePhotoOption')}
              </Text>

              {/* Action Buttons */}
              <View style={styles.optionsWrapper}>
                {/* Option 1: Use Camera */}
                <TouchableOpacity
                  style={[styles.optionButton, { backgroundColor: isDark ? '#1E232B' : '#F8FAFC', borderColor: isDark ? '#262A32' : '#F1F5F9' }]}
                  onPress={handleUseCamera}
                  activeOpacity={0.75}
                >
                  <View style={[styles.iconCircle, { backgroundColor: isDark ? '#112926' : '#E6FFFA' }]}>
                    <Ionicons name="camera" size={22} color={brandIconColor} />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { color: theme.text }]}>{t('modals.useCamera')}</Text>
                    <Text style={[styles.optionDescription, { color: isDark ? '#94A3B8' : '#64748B' }]}>{t('modals.takeNewPhoto')}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </TouchableOpacity>

                {/* Option 2: Upload */}
                <TouchableOpacity
                  style={[styles.optionButton, { backgroundColor: isDark ? '#1E232B' : '#F8FAFC', borderColor: isDark ? '#262A32' : '#F1F5F9' }]}
                  onPress={handleUploadFromGallery}
                  activeOpacity={0.75}
                >
                  <View style={[styles.iconCircle, { backgroundColor: isDark ? '#172554' : '#EFF6FF' }]}>
                    <Ionicons name="images" size={22} color="#3B82F6" />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { color: theme.text }]}>{t('modals.upload')}</Text>
                    <Text style={[styles.optionDescription, { color: isDark ? '#94A3B8' : '#64748B' }]}>{t('modals.chooseFromGallery')}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>

              {/* Cancel Button */}
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: isDark ? '#1E232B' : '#F1F5F9' }]}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={[styles.cancelButtonText, { color: isDark ? '#CBD5E1' : '#475569' }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
  },
  sheetSubtitle: {
    fontSize: 13,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 20,
  },
  optionsWrapper: {
    gap: 12,
    marginBottom: 16,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 12.5,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
  },
  cancelButton: {
    marginTop: 4,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#475569',
  },
});
