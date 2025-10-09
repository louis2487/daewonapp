// HeartButton.tsx
import React, { useState } from "react";
import { Pressable, Text, ViewStyle } from "react-native";

const DEEP_RED = "#8B0000";

export default function HeartButton({
  style,
  size = 22,
  color = DEEP_RED,
}: {
  style?: ViewStyle;
  size?: number;
  color?: string;
}) {
  const [favorite, setFavorite] = useState(false);

  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();
        setFavorite((prev) => !prev);
      }}
      hitSlop={8}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={favorite ? "관심 해제" : "관심 등록"}
    >
      <Text style={{ fontSize: size, color }}>{favorite ? "❤️" : "🤍"}</Text>
    </Pressable>
  );
}
