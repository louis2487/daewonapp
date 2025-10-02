import React, { useState } from "react";
import { Pressable, Text } from "react-native";

const DEEP_RED = "#8B0000";

export default function HeartButton() {
  const [favorite, setFavorite] = useState(false);

  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();         
        setFavorite((prev) => !prev);
      }}
      style={{ marginLeft: 2, marginTop:1 }}
    >
      <Text style={{ fontSize: 14, color: DEEP_RED }}>
        {favorite ? "❤️" : "🤍"}
      </Text>
    </Pressable>
  );
}
