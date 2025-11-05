import React from "react";
import { Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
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
  return (
    <View style={{ gap:2 }}>
      <Text style={{ fontSize: 16, fontWeight: "bold", marginBottom: under }}>{title}</Text>
      <TouchableOpacity onPress={onOpenModal}>
        <TextInput
          placeholder={placeholder}
          value={address ?? ""}
          editable={false}
          pointerEvents="none"
          style={{
            borderWidth: 1,
            borderColor: "#ddd",
            color:"#000",
            borderRadius: 12,
            padding: 12,
            backgroundColor: "#fff",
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
