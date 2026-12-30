import React, { memo, useEffect, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

const clampNumber = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

export interface SmoothSingleSliderProps {
  min: number;
  max: number;
  value: number;
  trackBgColor: string;
  trackFillColor: string;
  thumbColor: string;
  thumbBorderColor?: string;
  thumbSize?: number;
  thumbBorderWidth?: number;
  trackWrapperStyle?: StyleProp<ViewStyle>;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onLiveChange?: (value: number) => void;
  onChangeComplete: (value: number) => void;
  renderHeader?: (currentValue: number) => React.ReactNode;
  renderLeftLabel?: (currentValue: number) => React.ReactNode;
  renderRightLabel?: (currentValue: number) => React.ReactNode;
}

/**
 * Smooth Animated single-thumb slider using grantX + gestureState.dx to avoid
 * parent ScrollView re-renders and touch-move locationX jitter.
 */
export const SmoothSingleSlider = memo(function SmoothSingleSlider({
  min,
  max,
  value,
  trackBgColor,
  trackFillColor,
  thumbColor,
  thumbBorderColor,
  thumbSize = 22,
  thumbBorderWidth = 2.5,
  trackWrapperStyle,
  onDragStart,
  onDragEnd,
  onLiveChange,
  onChangeComplete,
  renderHeader,
  renderLeftLabel,
  renderRightLabel,
}: SmoothSingleSliderProps) {
  const span = Math.max(1, max - min);
  const clampedInitial = clampNumber(Math.round(value), min, max);
  const [displayValue, setDisplayValue] = useState(clampedInitial);

  const widthRef = useRef(240);
  const [trackWidth, setTrackWidth] = useState(240);
  const grantXRef = useRef(0);
  const isDraggingRef = useRef(false);
  const currentIntRef = useRef(clampedInitial);
  const ratioAnim = useRef(
    new Animated.Value((clampedInitial - min) / span),
  ).current;

  const latestRef = useRef({
    min,
    max,
    span,
    onDragStart,
    onDragEnd,
    onLiveChange,
    onChangeComplete,
  });
  latestRef.current = {
    min,
    max,
    span,
    onDragStart,
    onDragEnd,
    onLiveChange,
    onChangeComplete,
  };

  useEffect(() => {
    const nextVal = clampNumber(Math.round(value), min, max);
    if (!isDraggingRef.current && nextVal !== currentIntRef.current) {
      currentIntRef.current = nextVal;
      setDisplayValue(nextVal);
      ratioAnim.setValue((nextVal - min) / span);
    }
  }, [value, min, max, span, ratioAnim]);

  const applyTouchX = (rawTouchX: number) => {
    const width = widthRef.current;
    const radius = thumbSize / 2;
    const usableWidth = Math.max(1, width - thumbSize);

    if (width <= thumbSize) return;

    const {
      min: lo,
      max: hi,
      span: rangeSpan,
      onLiveChange: notifyLive,
    } = latestRef.current;

    const clampedX = clampNumber(
      rawTouchX - radius,
      0,
      usableWidth,
    );

    const ratio = clampedX / usableWidth;

    ratioAnim.setValue(ratio);

    const nextInt = clampNumber(
      Math.round(lo + ratio * rangeSpan),
      lo,
      hi,
    );

    if (nextInt !== currentIntRef.current) {
      currentIntRef.current = nextInt;
      setDisplayValue(nextInt);
      notifyLive?.(nextInt);
    }
  };

  const finishDrag = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const {
      min: lo,
      span: rangeSpan,
      onDragEnd: unlockScroll,
      onChangeComplete: commit,
    } = latestRef.current;
    const snappedRatio = (currentIntRef.current - lo) / rangeSpan;
    Animated.timing(ratioAnim, {
      toValue: snappedRatio,
      duration: 60,
      useNativeDriver: false,
    }).start();
    unlockScroll?.();
    commit(currentIntRef.current);
  };

  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        isDraggingRef.current = true;
        latestRef.current.onDragStart?.();
        const width = widthRef.current;
        const startX =
          typeof evt.nativeEvent.locationX === "number"
            ? clampNumber(evt.nativeEvent.locationX, 0, Math.max(1, width))
            : 0;
        grantXRef.current = startX;
        applyTouchX(startX);
      },
      onPanResponderMove: (_evt, gestureState) => {
        applyTouchX(grantXRef.current + gestureState.dx);
      },
      onPanResponderRelease: finishDrag,
      onPanResponderTerminate: finishDrag,
    }),
  );

  const percentRange = ratioAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      thumbSize / 2,
      Math.max(thumbSize / 2, trackWidth - thumbSize / 2),
    ],
  });

  const thumbRadius = thumbSize / 2;

  return (
    <>
      {renderHeader?.(displayValue)}
      <View style={styles.sliderRow}>
        {renderLeftLabel?.(displayValue)}
        <View
          style={[
            styles.trackWrapper,
            trackWrapperStyle,
            Platform.OS === "web" && ({ cursor: "pointer" } as any),
          ]}
          onLayout={(e) => {
            const width = e.nativeEvent.layout.width;
            widthRef.current = width;
            setTrackWidth(width);
          }}
          {...panResponder.panHandlers}
        >
          <View
            pointerEvents="none"
            style={[styles.trackBg, { backgroundColor: trackBgColor }]}
          >
            <Animated.View
              style={[
                styles.trackFill,
                {
                  width: percentRange,
                  backgroundColor: trackFillColor,
                },
              ]}
            />
          </View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumbBase,
              {
                width: thumbSize,
                height: thumbSize,
                borderRadius: thumbRadius,
                marginLeft: -thumbRadius,
                left: percentRange,
                backgroundColor: thumbColor,
                borderWidth: thumbBorderColor ? thumbBorderWidth : 0,
                borderColor: thumbBorderColor,
              },
            ]}
          />
        </View>
        {renderRightLabel?.(displayValue)}
      </View>
    </>
  );
});

export interface SmoothDualRangeSliderProps {
  min: number;
  max: number;
  minValue: number;
  maxValue: number;
  trackBgColor: string;
  trackFillColor: string;
  thumbColor: string;
  thumbBorderColor: string;
  thumbSize?: number;
  thumbBorderWidth?: number;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onLiveChange?: (minValue: number, maxValue: number) => void;
  onChangeComplete: (minValue: number, maxValue: number) => void;
  renderLeftLabel: (minValue: number) => React.ReactNode;
  renderRightLabel: (maxValue: number) => React.ReactNode;
}

/**
 * Smooth Animated dual-handle range slider where each handle moves independently
 * without re-rendering the parent screen during drags.
 */
export const SmoothDualRangeSlider = memo(function SmoothDualRangeSlider({
  min,
  max,
  minValue,
  maxValue,
  trackBgColor,
  trackFillColor,
  thumbColor,
  thumbBorderColor,
  thumbSize = 22,
  thumbBorderWidth = 2.5,
  onDragStart,
  onDragEnd,
  onLiveChange,
  onChangeComplete,
  renderLeftLabel,
  renderRightLabel,
}: SmoothDualRangeSliderProps) {
  const span = Math.max(1, max - min);
  const initMin = clampNumber(Math.round(minValue), min, max);
  const initMax = clampNumber(Math.round(maxValue), initMin, max);

  const [displayRange, setDisplayRange] = useState({
    min: initMin,
    max: initMax,
  });

  const widthRef = useRef(240);
  const grantXRef = useRef(0);
  const isDraggingRef = useRef(false);
  const activeThumbRef = useRef<"min" | "max" | null>(null);
  const minIntRef = useRef(initMin);
  const maxIntRef = useRef(initMax);
  const minRatioAnim = useRef(
    new Animated.Value((initMin - min) / span),
  ).current;
  const maxRatioAnim = useRef(
    new Animated.Value((initMax - min) / span),
  ).current;

  const latestRef = useRef({
    min,
    max,
    span,
    onDragStart,
    onDragEnd,
    onLiveChange,
    onChangeComplete,
  });
  latestRef.current = {
    min,
    max,
    span,
    onDragStart,
    onDragEnd,
    onLiveChange,
    onChangeComplete,
  };

  useEffect(() => {
    const nextMin = clampNumber(Math.round(minValue), min, max);
    const nextMax = clampNumber(Math.round(maxValue), nextMin, max);
    if (
      !isDraggingRef.current &&
      (nextMin !== minIntRef.current || nextMax !== maxIntRef.current)
    ) {
      minIntRef.current = nextMin;
      maxIntRef.current = nextMax;
      setDisplayRange({ min: nextMin, max: nextMax });
      minRatioAnim.setValue((nextMin - min) / span);
      maxRatioAnim.setValue((nextMax - min) / span);
    }
  }, [minValue, maxValue, min, max, span, minRatioAnim, maxRatioAnim]);

  const applyHandleRatio = (handle: "min" | "max", rawRatio: number) => {
    const {
      min: lo,
      max: hi,
      span: rangeSpan,
      onLiveChange: notifyLive,
    } = latestRef.current;

    if (handle === "min") {
      const upperRatio = (maxIntRef.current - lo) / rangeSpan;
      const clampedRatio = clampNumber(rawRatio, 0, upperRatio);
      minRatioAnim.setValue(clampedRatio);

      const nextMin = clampNumber(
        Math.round(lo + clampedRatio * rangeSpan),
        lo,
        maxIntRef.current,
      );
      if (nextMin !== minIntRef.current) {
        minIntRef.current = nextMin;
        setDisplayRange({ min: nextMin, max: maxIntRef.current });
        notifyLive?.(nextMin, maxIntRef.current);
      }
    } else {
      const lowerRatio = (minIntRef.current - lo) / rangeSpan;
      const clampedRatio = clampNumber(rawRatio, lowerRatio, 1);
      maxRatioAnim.setValue(clampedRatio);

      const nextMax = clampNumber(
        Math.round(lo + clampedRatio * rangeSpan),
        minIntRef.current,
        hi,
      );
      if (nextMax !== maxIntRef.current) {
        maxIntRef.current = nextMax;
        setDisplayRange({ min: minIntRef.current, max: nextMax });
        notifyLive?.(minIntRef.current, nextMax);
      }
    }
  };

  const finishDrag = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const {
      min: lo,
      span: rangeSpan,
      onDragEnd: unlockScroll,
      onChangeComplete: commit,
    } = latestRef.current;

    const snappedMinRatio = (minIntRef.current - lo) / rangeSpan;
    const snappedMaxRatio = (maxIntRef.current - lo) / rangeSpan;
    Animated.parallel([
      Animated.timing(minRatioAnim, {
        toValue: snappedMinRatio,
        duration: 60,
        useNativeDriver: false,
      }),
      Animated.timing(maxRatioAnim, {
        toValue: snappedMaxRatio,
        duration: 60,
        useNativeDriver: false,
      }),
    ]).start();

    activeThumbRef.current = null;
    unlockScroll?.();
    commit(minIntRef.current, maxIntRef.current);
  };

  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        isDraggingRef.current = true;
        latestRef.current.onDragStart?.();
        const width = widthRef.current;
        if (width <= 0) return;

        const startX =
          typeof evt.nativeEvent.locationX === "number"
            ? clampNumber(evt.nativeEvent.locationX, 0, width)
            : 0;
        grantXRef.current = startX;
        const ratio = startX / width;
        const { min: lo, span: rangeSpan } = latestRef.current;
        const exactVal = lo + ratio * rangeSpan;

        const curMin = minIntRef.current;
        const curMax = maxIntRef.current;
        if (curMin === curMax && Math.abs(exactVal - curMin) < 1) {
          activeThumbRef.current = null;
          return;
        }
        const chosen =
          Math.abs(exactVal - curMin) <= Math.abs(exactVal - curMax)
            ? "min"
            : "max";
        activeThumbRef.current = chosen;
        applyHandleRatio(chosen, ratio);
      },
      onPanResponderMove: (_evt, gestureState) => {
        const width = widthRef.current;
        if (width <= 0) return;
        const touchX = clampNumber(grantXRef.current + gestureState.dx, 0, width);
        const ratio = touchX / width;

        let handle = activeThumbRef.current;
        if (!handle) {
          const { min: lo, span: rangeSpan } = latestRef.current;
          const exactVal = lo + ratio * rangeSpan;
          if (Math.abs(exactVal - minIntRef.current) < 0.35) return;
          handle = exactVal < minIntRef.current ? "min" : "max";
          activeThumbRef.current = handle;
        }
        applyHandleRatio(handle, ratio);
      },
      onPanResponderRelease: finishDrag,
      onPanResponderTerminate: finishDrag,
    }),
  );

  const minLeftPercent = minRatioAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });
  const maxRightPercent = maxRatioAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["100%", "0%"],
  });
  const maxLeftPercent = maxRatioAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const thumbRadius = thumbSize / 2;

  return (
    <View style={styles.sliderRow}>
      {renderLeftLabel(displayRange.min)}
      <View
        style={[
          styles.trackWrapper,
          Platform.OS === "web" && ({ cursor: "pointer" } as any),
        ]}
        onLayout={(e) => {
          widthRef.current = e.nativeEvent.layout.width;
        }}
        {...panResponder.panHandlers}
      >
        <View
          pointerEvents="none"
          style={[styles.trackBg, { backgroundColor: trackBgColor }]}
        >
          <Animated.View
            style={[
              styles.trackFill,
              {
                left: minLeftPercent,
                right: maxRightPercent,
                backgroundColor: trackFillColor,
              },
            ]}
          />
        </View>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumbBase,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbRadius,
              marginLeft: -thumbRadius,
              left: minLeftPercent,
              backgroundColor: thumbColor,
              borderWidth: thumbBorderWidth,
              borderColor: thumbBorderColor,
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumbBase,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbRadius,
              marginLeft: -thumbRadius,
              left: maxLeftPercent,
              backgroundColor: thumbColor,
              borderWidth: thumbBorderWidth,
              borderColor: thumbBorderColor,
            },
          ]}
        />
      </View>
      {renderRightLabel(displayRange.max)}
    </View>
  );
});

const styles = StyleSheet.create({
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  trackWrapper: {
    flex: 1,
    height: 36,
    justifyContent: "center",
    position: "relative",
  },
  trackBg: {
    height: 6,
    borderRadius: 3,
    position: "absolute",
    left: 9,
    right: 9,
    overflow: "hidden",
  },
  trackFill: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    borderRadius: 3,
  },
  thumbBase: {
    position: "absolute",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
});
