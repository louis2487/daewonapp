// components/MapMaker.tsx
import React, { useEffect, useMemo, useRef } from "react";
import { BackHandler, Modal, Pressable, SafeAreaView, Text, View } from "react-native";
import { WebView } from "react-native-webview";

type Marker = { id: string; lat: number; lng: number; title?: string; desc?: string };

type Props = {
  visible: boolean;
  onClose: () => void;
  clientId: string;
  markers: Marker[];
  onSelectMarker?: (id: string) => void;
  baseUrl?: string;
  allowedOrigins?: string[];
  initial?: { lat?: number; lng?: number; zoom?: number };
};

export default function MapMaker({
  visible,
  onClose,
  clientId,
  markers,
  onSelectMarker,
  baseUrl = "https://api.smartgauge.co.kr",
  allowedOrigins = [],
  initial,
}: Props) {
  const webRef = useRef<WebView>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (visible) { onClose(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const html = useMemo(() => {
    const initLat = initial?.lat ?? 36.5;
    const initLng = initial?.lng ?? 127.9;
    const initZoom = initial?.zoom ?? 7;

    return `<!doctype html><html><head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    html,body{margin:0;height:100%;font-family:system-ui, -apple-system, sans-serif}
    #map{height:100%}
    .iw{padding:6px 8px;font-size:13px;line-height:1.4}
    .iw b{display:block;margin-bottom:4px}
    #dbg{position:absolute;top:8px;left:8px;z-index:9999;background:rgba(0,0,0,.5);color:#fff;padding:4px 6px;border-radius:6px;font-size:12px}
  </style>
  <script>
    const RN = window.ReactNativeWebView;
    function send(obj){ try{ RN.postMessage(JSON.stringify(obj)) }catch(e){} }
    window.onerror = function(msg){ send({type:'error', message: String(msg)}) };

    // ✅ 환경별 호환: window + document 모두에 message 리스너 부착
    function attachMessageListener(handler){
      window.addEventListener('message', handler);
      document.addEventListener('message', handler);
    }
  </script>
  <script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${clientId}&autoload=false&libraries=services"></script>
  </head><body>
    <div id="map"></div>
    <div id="dbg">markers: 0</div>
    <script>
      (function(){
        function levelFromZoom(z){
          if(typeof z !== 'number' || !isFinite(z)) return 7;
          var lvl = Math.round(21 - z);
          if(lvl < 1) lvl = 1;
          if(lvl > 14) lvl = 14;
          return lvl;
        }

        if(!window.kakao || !kakao.maps || !kakao.maps.load){ send({type:'error', message:'Kakao SDK load failed'}); return; }

        kakao.maps.load(function(){
          const map = new kakao.maps.Map(document.getElementById('map'), {
            center: new kakao.maps.LatLng(${initLat}, ${initLng}),
            level: levelFromZoom(${initZoom})
          });

          let markers = [];      // kakao.maps.Marker[]
          let infoWins = [];     // kakao.maps.InfoWindow[]
        const dbg = document.getElementById('dbg');

        function clearAll(){
          markers.forEach(m => m.setMap(null));
          markers = [];
          infoWins.forEach(i => i.close());
          infoWins = [];
        }

        function escapeHtml(s){
          return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
        }

        function renderMarkers(list){
          clearAll();
          if(!Array.isArray(list)) list = [];

          // ✅ 좌표 형 변환(문자열 → 숫자) 및 유효성 필터
          list = list.map(m => ({
            ...m,
            lat: typeof m.lat === 'string' ? parseFloat(m.lat) : m.lat,
            lng: typeof m.lng === 'string' ? parseFloat(m.lng) : m.lng,
          })).filter(m => Number.isFinite(m.lat) && Number.isFinite(m.lng));

          dbg.textContent = 'markers: ' + list.length;

          if(list.length === 0) return;

          const bounds = new kakao.maps.LatLngBounds();
          list.forEach(m => {
            const pos = new kakao.maps.LatLng(m.lat, m.lng);
            const marker = new kakao.maps.Marker({ position: pos });
            marker.setMap(map);
            const info = new kakao.maps.InfoWindow({
              content: '<div class="iw">' +
                        (m.title ? ('<b>'+escapeHtml(m.title)+'</b>') : '') +
                        (m.desc ? ('<div>'+escapeHtml(m.desc)+'</div>') : '') +
                       '</div>'
            });
            kakao.maps.event.addListener(marker, 'click', () => {
              infoWins.forEach(i => i.close());
              info.open(map, marker);
              send({ type:'marker_click', id: m.id });
            });
            markers.push(marker);
            infoWins.push(info);
            bounds.extend(pos);
          });

          if(list.length===1){
            map.setCenter(new kakao.maps.LatLng(list[0].lat, list[0].lng));
            map.setLevel(4);
          } else {
            map.setBounds(bounds);
          }
        }

        // ✅ RN → WebView 메시지(이중 리스너)
        attachMessageListener((e) => {
          try {
            const msg = JSON.parse(e.data);
            if(msg.type === 'set_markers'){ renderMarkers(msg.payload || []); }
            if(msg.type === 'fit_bounds' && Array.isArray(msg.payload)){
              const b = new kakao.maps.LatLngBounds();
              msg.payload.forEach(([lat,lng]) => b.extend(new kakao.maps.LatLng(lat,lng)));
              map.setBounds(b);
            }
          } catch(_) {}
        });

        // 준비 완료 신호
        send({ type:'ready' });
        });
      })();
    </script>
  </body></html>`;
  }, [clientId, initial]);

  // WebView → RN 메시지
  const handleMessage = (e: any) => {
    try {
      const data = JSON.parse(e.nativeEvent.data);
      if (data.type === "ready") {
        // ✅ ready 시 마커 재전송
        webRef.current?.postMessage(JSON.stringify({ type: "set_markers", payload: markers }));
      } else if (data.type === "marker_click") {
        onSelectMarker?.(data.id);
      }
    } catch {}
  };

  // ✅ 모달 열릴 때도 안전하게 1회 전송 (ready 미수신 대비)
  useEffect(() => {
    if (visible) {
      webRef.current?.postMessage(JSON.stringify({ type: "set_markers", payload: markers }));
    }
  }, [visible, markers]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600" }}>지도검색</Text>
          <Pressable onPress={onClose}><Text style={{ color: "#007aff" }}>닫기</Text></Pressable>
        </View>
        <WebView
          ref={webRef}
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
              (allowedOrigins || []).some((o) => url.startsWith(o))
            );
            return allow;
          }}
          style={{ flex: 1 }}
        />
      </SafeAreaView>
    </Modal>
  );
}
