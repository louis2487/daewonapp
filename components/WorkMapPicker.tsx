import { setWorkLocation } from "@/store/LocationSlice";
import React, { useEffect, useMemo } from "react";
import { Alert, BackHandler, Modal, Pressable, SafeAreaView, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../store";
import { LocationSel } from "../utils/type";
type Props = {
  visible: boolean;
  onClose: () => void;
  onPick?: (sel: LocationSel) => void;
  clientId: string;
  baseUrl?: string;
  allowedOrigins?: string[];
  initial?: { address?: string; lat?: number; lng?: number; zoom?: number };
  business?: { address?: string; lat?: number; lng?: number };
};

export default function WorkMapPicker({
  visible,
  onClose,
  onPick,
  clientId,
  baseUrl = "https://api.smartgauge.co.kr",
  allowedOrigins = [],
  initial,
  business,
}: Props) {
  const { work_lat, work_lng, work_address, work_zoom } = useSelector((state: RootState) => state.location);
  const dispatch = useDispatch();
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (visible) {
        onClose();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const html = useMemo(() => {
    const initLat = work_lat;
    const initLng = work_lng;
    const initZoom = work_zoom;
    const initAddr = work_address ?? "";


    return `<!doctype html><html><head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    html,body{margin:0;height:100%;font-family:sans-serif}
    #top{padding:12px;display:flex;gap:8px}
    #q{flex:1;padding:10px;border:1px solid #ddd;border-radius:8px}
    #btn{padding:10px 14px;border:0;border-radius:8px;background:#1ec800;color:#fff}
    #map{height:calc(100% - 60px)}
  </style>
  <script>
    function send(type,p){try{window.ReactNativeWebView.postMessage(JSON.stringify({type,...(p||{})}))}catch(e){}}
    window.onerror=function(msg){send('error',{message:String(msg)})}
  </script>
  <script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${clientId}&submodules=geocoder"
    onload="send('sdk',{status:'loaded'})"
    onerror="send('sdk',{status:'failed'})"></script>
  </head><body>
    <div id="top">
      <input id="q" placeholder="주소를 입력하세요" value="${initAddr.replace(/"/g, '&quot;')}" />
      <button id="btn">검색</button>
    </div>
    <div id="map"></div>
  <script>
  (function init(){
    if(!window.naver||!naver.maps){send('error',{message:'SDK 로드 실패'});return;}
  
    let center = new naver.maps.LatLng(${initLat}, ${initLng});
    const map = new naver.maps.Map('map',{ center, zoom:${initZoom} });
    let marker = new naver.maps.Marker({ position:center, map });
  
    function moveTo(lat, lng, zoom){
      const coord = new naver.maps.LatLng(lat, lng);
      marker.setPosition(coord);
      if (typeof zoom === 'number') map.setZoom(zoom);
      map.setCenter(coord);
    }
  
    function runSearch(){
      const query = (document.getElementById('q').value || '').trim();
      if(!query){ send('warn',{message:'주소를 입력하세요'}); return; }
      if(!naver.maps.Service){ send('error',{message:'geocoder 서브모듈 없음'}); return; }
  
      naver.maps.Service.geocode({ query }, function(status, res){
        if(status!==naver.maps.Service.Status.OK){
          send('error',{message:'지오코딩 실패: '+status}); return;
        }
        const list = (res && res.v2 && res.v2.addresses) ? res.v2.addresses : [];
        if(list.length===0){ send('warn',{message:'검색 결과 없음'}); return; }
  
        const a = list[0];
        const lng = parseFloat(a.x), lat = parseFloat(a.y);
        moveTo(lat, lng, 17); 
  
        const addr = a.roadAddress || a.jibunAddress || query;
        send('pick',{ address: addr, lat, lng });
      });
    }
  
    document.getElementById('btn').onclick = runSearch;
    document.getElementById('q').addEventListener('keydown', function(e){
      if(e.key==='Enter') runSearch();
    });
  })();
  </script>
  </body></html>`;
  }, [clientId, initial]);

  const handleMessage = (e: any) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === "pick") {
        const { address, lat, lng } = msg;
        dispatch(setWorkLocation({ work_lat: lat, work_lng: lng, work_address: address, work_zoom: 17 }));
        onPick?.({ lat, lng, address });
        onClose?.();
      }
    } catch { }
  };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600" }}>주소 검색 & 위치 선택</Text>
          <Pressable
            onPress={() => {
              if (!business?.lat || !business?.lng || !business?.address) {
                Alert.alert(
                  "사업지 주소 없음",
                  "사업지 주소를 먼저 입력해주세요."
                );
                return;
              }

              dispatch(setWorkLocation({
                work_lat: business.lat,
                work_lng: business.lng,
                work_address: business.address,
                work_zoom: 15,
              }));

              onPick?.({
                lat: business.lat,
                lng: business.lng,
                address: business.address,
              });

              onClose();
            }}
          >
            <Text style={{ color: "#007aff", fontWeight: "600" }}>
              사업지 주소와 동일
            </Text>
          </Pressable>
          <Pressable onPress={onClose}><Text style={{ color: "#007aff" }}>닫기</Text></Pressable>
        </View>
        <WebView
          originWhitelist={["*"]}
          source={{ html, baseUrl }}
          onMessage={handleMessage}
          javaScriptEnabled
          domStorageEnabled

          onShouldStartLoadWithRequest={(req) => {
            const url = req.url || "";
            const allow = (
              url.startsWith("about:blank") ||
              url.startsWith("data:text/html") ||
              (baseUrl && url.startsWith(baseUrl)) ||
              allowedOrigins.some((o) => url.startsWith(o))
            );
            return allow;
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

