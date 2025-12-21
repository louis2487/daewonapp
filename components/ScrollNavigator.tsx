import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useRef } from "react";
import { Animated, StyleSheet, TouchableOpacity, View } from "react-native";

type Props = {
    scrollY: Animated.Value;
    getMetrics: () => {
        contentHeight: number;
        layoutHeight: number;
    };
    onTop: () => void;
    onBottom: () => void;
};

export default function ScrollNavigator({
    scrollY,
    getMetrics,
    onTop,
    onBottom,
}: Props) {
    const { contentHeight, layoutHeight } = getMetrics();

    const isScrollable = contentHeight > layoutHeight + 20;
    if (!isScrollable) return null;

    const safeContent = Math.max(contentHeight, 1);
    const safeLayout = Math.max(layoutHeight, 1);

    const trackHeightRef = useRef(1);

    const indicatorHeight = useMemo(() => {
        return Math.max((safeLayout / safeContent) * safeLayout, 40);
    }, [safeLayout, safeContent]);

    const maxScroll = Math.max(safeContent - safeLayout, 1);

    const maxTranslateY = Math.max(
        trackHeightRef.current - indicatorHeight,
        0
    );

    const translateY = scrollY.interpolate({
        inputRange: [0, maxScroll],
        outputRange: [0, maxTranslateY],
        extrapolate: "clamp",
    });

    return (
        <View style={styles.wrapper} pointerEvents="box-none">
            <TouchableOpacity onPress={onTop} style={styles.arrow}>
                <Ionicons name="chevron-up" size={22} color="white" />
            </TouchableOpacity>

            <View
                style={styles.track}
                onLayout={(e) => {
                    trackHeightRef.current = e.nativeEvent.layout.height;
                }}
            >
                <Animated.View
                    style={[
                        styles.indicator,
                        {
                            height: indicatorHeight,
                            transform: [{ translateY }],
                        },
                    ]}
                />
            </View>

            <TouchableOpacity onPress={onBottom} style={styles.arrow}>
                <Ionicons name="chevron-down" size={22} color="white" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        right: -12,
        top: 8,
        bottom: 72,
        width: 34,
        alignItems: "center",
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
        marginVertical: 4,
    },
    track: {
        flex: 1,
        width: 6,
        backgroundColor: "#ddd",
        borderRadius: 3,
        marginVertical: 6,
        overflow: "hidden",
    },
    indicator: {
        width: 6,
        backgroundColor: "black",
        borderRadius: 3,
    },
});
