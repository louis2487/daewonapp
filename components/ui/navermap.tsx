import React from "react";
import { Pressable, Text, TextInput, TouchableOpacity, View, useColorScheme } from "react-native";
import { WebView } from "react-native-webview";
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";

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
<script>
  function send(type,p){try{window.ReactNativeWebView.postMessage(JSON.stringify({type,...(p||{})}))}catch(e){}}
  window.onerror=function(msg){send('error',{message:String(msg)})}
</script>
<script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_JS_KEY}&autoload=false"
  onload="send('sdk',{status:'loaded'})"
  onerror="send('sdk',{status:'failed'})"></script>
</head><body><div id="map"></div>
<script>
  (function(){
    function levelFromZoom(z){
      if(typeof z !== 'number' || !isFinite(z)) return 3;
      var lvl = Math.round(21 - z);
      if(lvl < 1) lvl = 1;
      if(lvl > 14) lvl = 14;
      return lvl;
    }

    if(!window.kakao || !kakao.maps || !kakao.maps.load){ send('error',{message:'Kakao SDK 로드 실패'}); return; }
    kakao.maps.load(function(){
      var center = new kakao.maps.LatLng(${lat}, ${lng});
      var map = new kakao.maps.Map(document.getElementById('map'), {
        center: center,
        level: levelFromZoom(16)
      });

      // 미니맵: 상호작용 최소화
      map.setDraggable(false);
      map.setZoomable(false);

      var marker = new kakao.maps.Marker({ position: center });
      marker.setMap(map);
    });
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
