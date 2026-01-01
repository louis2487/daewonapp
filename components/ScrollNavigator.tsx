import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";

type Props = {
    scrollY: Animated.Value;
    getMetrics: () => { contentHeight: number; layoutHeight: number };
    onTop: () => void;
    onBottom: () => void;

    topOffset?: number;
    bottomOffset?: number;
    rightOffset?: number;   // 우측 여백
    barWidth?: number;      // 스크롤 너비(얇게: 3~4 추천)
    trackOpacity?: number;  // 트랙 투명도(더 투명하게: 0.15~0.25)
    thumbOpacity?: number;  // thumb 투명도
    buttonOpacity?: number; // 버튼 투명도(더 투명하게: 0.25~0.4)
};

const clamp = (v: number, min: number, max: number) =>
    Math.max(min, Math.min(max, v));

export default function ScrollNavigator({
    scrollY,
    getMetrics,
    onTop,
    onBottom,

    topOffset = 0,
    bottomOffset = 0, // 기존 값 유지 (필요시 BottomBarHeight+여백으로 교체)
    rightOffset = 10,

    barWidth = 3,
    trackOpacity = 0.22,
    thumbOpacity = 0.65,
    buttonOpacity = 1,
}: Props) {
    const { contentHeight, layoutHeight } = getMetrics();

    const isScrollable = contentHeight > layoutHeight + 20;
    if (!isScrollable) return null;

    const safeContent = Math.max(contentHeight, 0);
    const safeLayout = Math.max(layoutHeight, 1);
    const maxScroll = Math.max(safeContent - safeLayout, 0);

    // ✅ 핵심: 트랙 높이는 ref가 아니라 state로(그래야 translateY가 제대로 계산됨)
    const [trackHeight, setTrackHeight] = useState(1);

    // 트랙 높이 기반으로 thumb 계산
    const thumbHeight = useMemo(() => {
        // 트랙이 아직 측정 전이면 대충
        if (trackHeight <= 1) return 40;
        const ratio = clamp(safeLayout / safeContent, 0, 1);
        const h = trackHeight * ratio;
        return clamp(h, 28, trackHeight);
    }, [trackHeight, safeLayout, safeContent]);

    const maxTranslateY = Math.max(trackHeight - thumbHeight, 0);

    const translateY = scrollY.interpolate({
        inputRange: [0, maxScroll],
        outputRange: [0, maxTranslateY + 3],
        extrapolate: "clamp",
    });

    return (
        <View
            pointerEvents="box-none"
            style={[
                styles.wrapper,
                {
                    top: topOffset,
                    bottom: bottomOffset,
                    right: rightOffset,
                },
            ]}
        >
            {/* ✅ 트랙: 상/하단 툴바 사이를 "꽉" 채움 */}
            <View
                pointerEvents="none"
                style={[
                    styles.track,
                    { width: barWidth, opacity: trackOpacity },
                ]}
                onLayout={(e) => setTrackHeight(e.nativeEvent.layout.height)}
            >
                <Animated.View
                    style={[
                        styles.thumb,
                        {
                            width: barWidth,
                            height: thumbHeight,
                            opacity: thumbOpacity,
                            transform: [{ translateY }],
                        },
                    ]}
                />
            </View>

            {/* ✅ 버튼: 우측하단에 모아서 배치 + 더 투명 */}
            <View style={styles.buttons} pointerEvents="box-none">
                <Pressable
                    onPress={onTop}
                    style={[styles.fab, { opacity: buttonOpacity }]}
                    hitSlop={10}
                >
                    <Ionicons name="chevron-up" size={20} color="#111" />
                </Pressable>

                <View style={{ height: 10 }} />

                <Pressable
                    onPress={onBottom}
                    style={[styles.fab, { opacity: buttonOpacity }]}
                    hitSlop={10}
                >
                    <Ionicons name="chevron-down" size={20} color="#111" />
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        right: 20,      // (2번에서 스크롤바 더 오른쪽으로 옮길 때 조정)
        top: 8,
        bottom: 72,
        width: 52,       // ✅ 34 -> 52 (공간 확보)
        alignItems: "flex-end", // ✅ center -> flex-end (트랙을 오른쪽 끝으로)
        justifyContent: "space-between",
        zIndex: 50,
    },
    arrow: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "black",
        alignItems: "center",
        justifyContent: "center",
        marginVertical: 0,

        marginRight: 20, // ✅ 버튼만 왼쪽으로 (값 커질수록 더 왼쪽)
    },
    track: {
        flex: 1,
        backgroundColor: "rgba(255,255,255,0.9)",
        overflow: "hidden",
    },
    thumb: {
        backgroundColor: "red", // thumb는 조금 더 진하게
    },
    buttons: {
        position: "absolute",
        right: 32,
        bottom: 0, // ✅ 우측하단 고정
        alignItems: "center",
    },
    fab: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(255,255,255,0.9)",
        borderWidth: 1,
        borderColor: "rgba(0,0,0,0.6)",
        alignItems: "center",
        justifyContent: "center",
    },
});
