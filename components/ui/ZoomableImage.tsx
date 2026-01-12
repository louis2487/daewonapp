import React, { useMemo } from "react";
import { StyleSheet } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type Props = {
  uri: string;
  /** 초기 스케일(기본 1) */
  initialScale?: number;
  /** 최대 확대 배율(기본 3) */
  maxScale?: number;
  /** 더블탭 시 리셋(기본 true) */
  enableDoubleTapReset?: boolean;
  /** 더블탭 리셋 외에 외부에서 닫기 등 필요하면 */
  onResetToDefault?: () => void;
};

export default function ZoomableImage({
  uri,
  initialScale = 1,
  maxScale = 3,
  enableDoubleTapReset = true,
  onResetToDefault,
}: Props) {
  const scale = useSharedValue(initialScale);
  const savedScale = useSharedValue(initialScale);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  const reset = () => {
    scale.value = withTiming(initialScale, { duration: 180 });
    savedScale.value = initialScale;
    translateX.value = withTiming(0, { duration: 180 });
    translateY.value = withTiming(0, { duration: 180 });
    savedX.value = 0;
    savedY.value = 0;
    if (onResetToDefault) runOnJS(onResetToDefault)();
  };

  const pinch = useMemo(() => {
    return Gesture.Pinch()
      .onStart(() => {
        savedScale.value = scale.value;
      })
      .onUpdate((e) => {
        const next = savedScale.value * e.scale;
        scale.value = clamp(next, 1, maxScale);
      })
      .onEnd(() => {
        // 너무 작게/너무 크게 끝나면 보정
        if (scale.value < 1) {
          reset();
        } else if (scale.value > maxScale) {
          scale.value = withTiming(maxScale, { duration: 160 });
          savedScale.value = maxScale;
        }
      });
  }, [maxScale]);

  const pan = useMemo(() => {
    return Gesture.Pan()
      .onStart(() => {
        savedX.value = translateX.value;
        savedY.value = translateY.value;
      })
      .onUpdate((e) => {
        // 확대 상태에서만 이동
        if (scale.value <= 1) return;
        translateX.value = savedX.value + e.translationX;
        translateY.value = savedY.value + e.translationY;
      })
      .onEnd(() => {
        if (scale.value <= 1) {
          translateX.value = 0;
          translateY.value = 0;
        }
      });
  }, []);

  const doubleTap = useMemo(() => {
    return Gesture.Tap()
      .numberOfTaps(2)
      .enabled(enableDoubleTapReset)
      .onEnd(() => {
        reset();
      });
  }, [enableDoubleTapReset]);

  const composed = useMemo(() => Gesture.Simultaneous(pinch, pan, doubleTap), [pinch, pan, doubleTap]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.Image
        source={{ uri }}
        style={[styles.img, animatedStyle]}
        resizeMode="contain"
      />
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  img: {
    width: "100%",
    height: "100%",
  },
});

