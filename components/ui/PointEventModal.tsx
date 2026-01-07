import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, Text, useColorScheme, View } from "react-native";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";

type Props = {
  visible: boolean;
  onClose: () => void;
  onDontShowToday: () => void;
};

export default function PointEventModal({ visible, onClose, onDontShowToday }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const [dontShowToday, setDontShowToday] = useState(false);

  useModalBackHandler(visible, onClose);

  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    subText: isDark ? "#aaa" : "#666",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
  };

  const handleClose = () => {
    if (dontShowToday) {
      onDontShowToday();
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "center",
          alignItems: "center",
        }}
        onPress={handleClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            width: "85%",
            maxWidth: 400,
            backgroundColor: colors.card,
            borderRadius: 16,
            padding: 20,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* 제목 */}
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                color: colors.text,
                marginBottom: 20,
                textAlign: "center",
              }}
            >
              추천코드 포인트 지급 이벤트
            </Text>

            {/* 구분선 */}
            <View
              style={{
                height: 1,
                backgroundColor: colors.border,
                marginBottom: 16,
              }}
            />

            {/* 등급 정보 */}
            <View style={{ marginBottom: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#FFD700",
                    marginRight: 8,
                  }}
                >
                  ■ 로얄 ■
                </Text>
                <Text style={{ fontSize: 14, color: colors.text }}>
                  (추천 100명)
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.text,
                  marginLeft: 20,
                  marginBottom: 4,
                }}
              >
                100,000점 + 매달 10,000점
              </Text>
            </View>

            <View style={{ marginBottom: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#C0C0C0",
                    marginRight: 8,
                  }}
                >
                  ■ 디럭스 ■
                </Text>
                <Text style={{ fontSize: 14, color: colors.text }}>
                  (추천 60명)
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.text,
                  marginLeft: 20,
                  marginBottom: 4,
                }}
              >
                60,000점 + 매달 6,000점
              </Text>
            </View>

            <View style={{ marginBottom: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#CD7F32",
                    marginRight: 8,
                  }}
                >
                  ■ 슈페리어 ■
                </Text>
                <Text style={{ fontSize: 14, color: colors.text }}>
                  (추천 30명)
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.text,
                  marginLeft: 20,
                  marginBottom: 4,
                }}
              >
                30,000점 + 매달 3,000점
              </Text>
            </View>

            <View style={{ marginBottom: 12 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#C0C0C0",
                    marginRight: 8,
                  }}
                >
                  ■ 디럭스 ■
                </Text>
                <Text style={{ fontSize: 14, color: colors.text }}>
                  (추천 10명)
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.text,
                  marginLeft: 20,
                  marginBottom: 4,
                }}
              >
                10,000점 + 매달 1,000점
              </Text>
            </View>

            <View style={{ marginBottom: 16 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: colors.text,
                    marginRight: 8,
                  }}
                >
                  ■ 스탠다드 ■
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: colors.text,
                  marginLeft: 20,
                  marginBottom: 4,
                }}
              >
                매달 100점
              </Text>
            </View>

            {/* 안내 문구 */}
            <Text
              style={{
                fontSize: 12,
                color: colors.subText,
                marginTop: 8,
                marginBottom: 16,
                textAlign: "center",
              }}
            >
              포인트는 유료전환시 사용됩니다.
            </Text>

            {/* 체크박스 */}
            <Pressable
              onPress={() => setDontShowToday(!dontShowToday)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderWidth: 2,
                  borderColor: colors.border,
                  borderRadius: 4,
                  marginRight: 8,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: dontShowToday ? colors.primary : "transparent",
                }}
              >
                {dontShowToday && (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                )}
              </View>
              <Text style={{ fontSize: 14, color: colors.text }}>
                오늘 다시 보이지 않기
              </Text>
            </Pressable>

            {/* 닫기 버튼 */}
            <Pressable
              onPress={handleClose}
              style={{
                backgroundColor: colors.primary,
                borderRadius: 8,
                paddingVertical: 12,
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "bold",
                  color: "#fff",
                }}
              >
                확인
              </Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
