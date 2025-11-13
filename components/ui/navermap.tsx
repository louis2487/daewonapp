import React from "react";
import { Pressable, Text, TextInput, TouchableOpacity, View, useColorScheme } from "react-native";
import { WebView } from "react-native-webview";

type Props = {
  title: string;               
  placeholder?: string;       
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  under?:number | null;
  onOpenModal: () => void;              
};

export default function AddressSection({
  title,
  placeholder = "주소",
  address,
  lat,
  lng,
  under,
  onOpenModal,
}: Props) {

  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const colors = {
    text: isDark ? "#EAEAEA" : "#000000",
    background: isDark ? "#1C1C1E" : "#FFFFFF",
    border: isDark ? "#333" : "#DDD",
    placeholder: isDark ? "#999" : "#888",
  };
  
  return (
    <View style={{ gap:2 }}>
      <Text style={{ fontSize: 16, fontWeight: "bold", marginBottom: under, color: colors.text}}>{title}</Text>
      <TouchableOpacity onPress={onOpenModal}>
        <TextInput
          placeholder={placeholder}
          value={address ?? ""}
          editable={false}
          pointerEvents="none"
          placeholderTextColor="#000000"
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            backgroundColor: "#fff",
            color: "#000000",
          }}
        />
      </TouchableOpacity>
      {lat && lng && (
        <Pressable onPress={onOpenModal} style={{ borderRadius: 12, overflow: "hidden" }}>
          <View style={{ height: 200, borderRadius: 12, overflow: "hidden" }}>
            <WebView
              style={{ width: "100%", height: "100%" }}
              originWhitelist={["*"]}
              source={{
                html: `
<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>html,body,#map{margin:0;height:100%}</style>
<script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=eifczgze0p&submodules=geocoder"></script>
</head><body><div id="map"></div>
<script>
  (function(){
    var center = new naver.maps.LatLng(${lat}, ${lng});
    var map = new naver.maps.Map('map', { 
      center:center, 
      zoom:16,
      draggable:false, pinchZoom:false, scrollWheel:false,
      keyboardShortcuts:false, disableKineticPan:true
    });
    new naver.maps.Marker({ position:center, map:map, clickable:false });
  })();
</script></body></html>
                `,
                baseUrl:"https://api.smartgauge.co.kr",
              }}
            />
          </View>
        </Pressable>
      )}
    </View>
  );
}
