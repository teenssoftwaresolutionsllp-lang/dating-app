import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';

interface DatePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  onNextField?: () => void;
  placeholder?: string;
  hasError?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Years range for birthdate (e.g., 100 years back from 18 years ago)
const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 90 }, (_, i) => currentYear - i);
export function DatePicker({
  value,
  onChange,
  onNextField,
  placeholder = 'DD/MM/YY',
  hasError = false,
}: DatePickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = theme.isDark;
  const months: string[] = (t('datePicker.months', { returnObjects: true }) as string[]) || MONTH_NAMES;
  const shortMonths: string[] = (t('datePicker.shortMonths', { returnObjects: true }) as string[]) || SHORT_MONTH_NAMES;
  const weekdays: string[] = (t('datePicker.weekdays', { returnObjects: true }) as string[]) || DAYS_OF_WEEK;

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(value || new Date(2000, 5, 15));
  const [viewDate, setViewDate] = useState<Date>(value || new Date(2000, 5, 15));
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);

  const formattedDateString = value
    ? `${value.getDate()} ${shortMonths[value.getMonth()] || SHORT_MONTH_NAMES[value.getMonth()]} ${value.getFullYear()}`
    : placeholder;

  const handleOpen = () => {
    const initial = value || new Date(2000, 5, 15);

    setSelectedDate(initial);
    setViewDate(initial);

    setShowYearDropdown(false);
    setShowMonthDropdown(false);

    setModalVisible(true);
  };

  const handleConfirm = () => {
    onChange(selectedDate);
    setModalVisible(false);
    if (onNextField) {
      setTimeout(() => {
        onNextField();
      }, 100);
    }
  };

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));

  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleSelectYear = (year: number) => {
    setViewDate((prev) => new Date(year, prev.getMonth(), 1));

    setSelectedDate((prev) => {
      const month = prev.getMonth();
      const day = prev.getDate();

      // Get the last valid day of the selected month in the new year
      const lastDay = new Date(year, month + 1, 0).getDate();

      return new Date(year, month, Math.min(day, lastDay));
    });

    setShowYearDropdown(false);
    setShowMonthDropdown(false);
  };

  const handleSelectMonth = (selectedMonth: number) => {
    const selectedYear = viewDate.getFullYear();

    setViewDate(new Date(selectedYear, selectedMonth, 1));

    setSelectedDate((prev) => {
      const day = prev.getDate();

      const lastDay = new Date(
        selectedYear,
        selectedMonth + 1,
        0
      ).getDate();

      return new Date(
        selectedYear,
        selectedMonth,
        Math.min(day, lastDay)
      );
    });

    setShowMonthDropdown(false);
    setShowYearDropdown(false);
  };

  // Calendar calculations
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarDays.push(d);
  }

  const isSelected = (day: number) => {
    return (
      selectedDate.getDate() === day &&
      selectedDate.getMonth() === month &&
      selectedDate.getFullYear() === year
    );
  };

  return (
    <View style={styles.container}>
      {/* Clickable Date Picker Input Field */}
      <TouchableOpacity
        style={[
          styles.triggerButton,
          { backgroundColor: isDark ? '#16191E' : '#FAFFFF', borderColor: isDark ? '#2DD4BF' : '#00E4E8' },
          hasError && styles.triggerButtonError,
        ]}
        onPress={handleOpen}
        activeOpacity={0.7}
      >
        <Ionicons
          name="calendar-outline"
          size={20}
          color={hasError ? '#9CA3AF' : (isDark ? '#2DD4BF' : '#00E4E8')}
          style={styles.inputIcon}
        />
        <Text
          style={[
            styles.triggerText,
            { color: theme.text },
            !value && styles.placeholderText,
            hasError && styles.triggerTextError,
          ]}
        >
          {formattedDateString}
        </Text>
        <Ionicons
          name="chevron-down"
          size={18}
          color={hasError ? '#9CA3AF' : '#9CA3AF'}
        />
      </TouchableOpacity>

      {/* Interactive Date Picker Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[styles.modalContent, { backgroundColor: isDark ? '#16191E' : '#FFFFFF' }]}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>{t('modals.selectDob')}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={isDark ? '#94A3B8' : '#6B7280'} />
              </TouchableOpacity>
            </View>

            {/* Selected Date Summary Banner */}
            <View style={[styles.selectedBanner, { backgroundColor: isDark ? '#112926' : '#E0FDFD', borderColor: isDark ? '#2DD4BF' : '#93EAE6' }]}>
              <Text style={[styles.selectedBannerYear, isDark && { color: '#2DD4BF' }]}>{selectedDate.getFullYear()}</Text>
              <Text style={[styles.selectedBannerDate, { color: theme.text }]}>
                {`${weekdays[selectedDate.getDay()] || DAYS_OF_WEEK[selectedDate.getDay()]}, ${shortMonths[selectedDate.getMonth()] || SHORT_MONTH_NAMES[selectedDate.getMonth()]} ${selectedDate.getDate()}`}
              </Text>
            </View>

            {/* Navigation Header (Month & Year selector) */}
            <View style={styles.navHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>

                {/* Month Selector */}
                <TouchableOpacity
                  style={[
                    styles.monthYearSelector,
                    { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' },
                  ]}
                  onPress={() => {
                    setShowMonthDropdown(!showMonthDropdown);
                    setShowYearDropdown(false);
                  }}
                >
                  <Text style={[styles.monthYearText, { color: theme.text }]}>
                    {months[month] || MONTH_NAMES[month]}
                  </Text>

                  <Ionicons
                    name={showMonthDropdown ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={theme.text}
                  />
                </TouchableOpacity>

                {/* Year Selector */}
                <TouchableOpacity
                  style={[
                    styles.monthYearSelector,
                    { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' },
                  ]}
                  onPress={() => {
                    setShowYearDropdown(!showYearDropdown);
                    setShowMonthDropdown(false);
                  }}
                >
                  <Text style={[styles.monthYearText, { color: theme.text }]}>
                    {year}
                  </Text>

                  <Ionicons
                    name={showYearDropdown ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={theme.text}
                  />
                </TouchableOpacity>

              </View>

              {/* Previous / Next Month */}
              <View style={styles.navArrows}>
                <TouchableOpacity
                  onPress={handlePrevMonth}
                  style={[
                    styles.arrowButton,
                    { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' },
                  ]}
                >
                  <Ionicons
                    name="chevron-back"
                    size={20}
                    color={isDark ? '#CBD5E1' : '#374151'}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNextMonth}
                  style={[
                    styles.arrowButton,
                    { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' },
                  ]}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={isDark ? '#CBD5E1' : '#374151'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Month Selector Dropdown */}
            {showMonthDropdown ? (
              <View style={styles.yearGrid}>
                {months.map((m, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.yearItem,
                      {
                        backgroundColor: isDark ? '#1E232B' : '#F9FAFB',
                        borderColor: isDark ? '#262A32' : '#E5E7EB',
                      },
                      index === month && styles.yearItemSelected,
                    ]}
                    onPress={() => handleSelectMonth(index)}
                  >
                    <Text
                      style={[
                        styles.yearItemText,
                        { color: isDark ? '#CBD5E1' : '#374151' },
                        index === month && styles.yearItemTextSelected,
                      ]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : showYearDropdown ? (
              <ScrollView
                style={styles.yearList}
                showsVerticalScrollIndicator
              >
                <View style={styles.yearGrid}>
                  {YEAR_OPTIONS.map((y) => (
                    <TouchableOpacity
                      key={y}
                      style={[
                        styles.yearItem,
                        {
                          backgroundColor: isDark ? '#1E232B' : '#F9FAFB',
                          borderColor: isDark ? '#262A32' : '#E5E7EB',
                        },
                        y === year && styles.yearItemSelected,
                      ]}
                      onPress={() => handleSelectYear(y)}
                    >
                      <Text
                        style={[
                          styles.yearItemText,
                          { color: isDark ? '#CBD5E1' : '#374151' },
                          y === year && styles.yearItemTextSelected,
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <View style={styles.calendarContainer}>
                <View style={styles.weekHeader}>
                  {weekdays.map((d, i) => (
                    <Text
                      key={i}
                      style={[
                        styles.weekDayText,
                        isDark && { color: '#64748B' },
                      ]}
                    >
                      {d}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {calendarDays.map((dayNum, idx) => {
                    if (dayNum === null) {
                      return (
                        <View
                          key={`empty-${idx}`}
                          style={styles.dayCell}
                        />
                      );
                    }

                    const active = isSelected(dayNum);

                    return (
                      <TouchableOpacity
                        key={`day-${dayNum}`}
                        style={[
                          styles.dayCell,
                          active && styles.dayCellSelected,
                        ]}
                        onPress={() =>
                          setSelectedDate(new Date(year, month, dayNum))
                        }
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            { color: active ? '#111827' : theme.text },
                            active && styles.dayTextSelected,
                          ]}
                        >
                          {dayNum}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Modal Actions Footer */}
            <View style={[styles.modalFooter, { borderTopColor: isDark ? '#262A32' : '#F3F4F6' }]}>
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.cancelButtonText, { color: isDark ? '#CBD5E1' : '#4B5563' }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
                <Text style={styles.confirmButtonText}>{t('common.confirm')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
  },
  triggerButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFFFF',
    borderWidth: 1.5,
    borderColor: '#00E4E8',
    borderRadius: 14,
    paddingHorizontal: 16,
    width: '100%',
    shadowColor: '#00E4E8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  triggerButtonError: {
    borderColor: '#FF3B30',
    shadowColor: '#FF3B30',
  },
  inputIcon: {
    marginRight: 12,
  },
  triggerText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  triggerTextError: {
    color: '#9CA3AF',
  },
  placeholderText: {
    color: '#9CA3AF',
    fontWeight: '400',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  selectedBanner: {
    backgroundColor: '#E0FDFD',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#93EAE6',
  },
  selectedBannerYear: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00E4E8',
    textTransform: 'uppercase',
  },
  selectedBannerDate: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  navHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  monthYearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  monthYearText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  navArrows: {
    flexDirection: 'row',
    gap: 4,
  },
  arrowButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  yearList: {
    maxHeight: 220,
    marginVertical: 8,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  yearItem: {
    width: '30%',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  yearItemSelected: {
    backgroundColor: '#00E4E8',
    borderColor: '#00E4E8',
  },
  yearItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  yearItemTextSelected: {
    color: '#111827',
    fontWeight: '700',
  },
  calendarContainer: {
    marginBottom: 8,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  weekDayText: {
    width: 40,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 2,
    borderRadius: 20,
  },
  dayCellSelected: {
    backgroundColor: '#00E4E8',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  dayTextSelected: {
    fontWeight: '700',
    color: '#111827',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#00E4E8',
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
});
